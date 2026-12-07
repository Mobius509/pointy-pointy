import CryptoKit
import Foundation

/// A signed-in Supabase session: a parent (email + password, Google or
/// Apple) or a kid's device (anonymous — no account, no email).
struct AuthSession: Codable, Sendable {
    var accessToken: String
    var refreshToken: String
    var expiresAt: Date
    var userId: String
    var isAnonymous: Bool
}

struct AuthError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}

/// Supabase Auth over its REST API (the same calls supabase-js makes on the
/// web): sign up, sign in (password, Google, Apple), anonymous sign-in,
/// refresh, sign out. The session is kept in the Keychain.
actor AuthClient {
    private let config: AppConfig
    private(set) var session: AuthSession?
    private var refreshing: Task<AuthSession, Error>?

    private static let keychainAccount = "auth-session"

    init(config: AppConfig) {
        self.config = config
        if let json = KeychainStore.string(for: Self.keychainAccount),
           let saved = try? JSONDecoder().decode(AuthSession.self, from: Data(json.utf8)) {
            session = saved
        }
    }

    // MARK: - Sign in and out

    /// "Sign in": the web's wording for a wrong password, too.
    func signIn(email: String, password: String) async throws {
        do {
            let s = try await tokenRequest(grant: "password", body: ["email": email, "password": password])
            store(s)
        } catch let error as AuthError where error.message == "Invalid login credentials" {
            throw AuthError(message: "That email and password don't match.")
        }
    }

    /// Returns false when Supabase wants the email confirmed first (no session yet).
    func signUp(email: String, password: String, name: String, redirectTo: URL) async throws -> Bool {
        var components = URLComponents(url: config.supabaseURL.appending(path: "auth/v1/signup"), resolvingAgainstBaseURL: false)!
        components.queryItems = [URLQueryItem(name: "redirect_to", value: redirectTo.absoluteString)]
        let body: [String: Any] = ["email": email, "password": password, "data": ["display_name": name, "terms_accepted": true]]
        let json = try await post(components.url!, body: body)
        if let s = Self.session(from: json) {
            store(s)
            return true
        }
        return false
    }

    // MARK: - Google and Apple

    /// The app's callback for Supabase's hosted sign-in (Google). Supabase's
    /// redirect allow-list needs `pointypoints://auth-callback`.
    static let callbackScheme = "pointypoints"
    static let callbackURL = URL(string: "\(callbackScheme)://auth-callback")!

    /// Supabase's hosted sign-in page for a provider, with a PKCE challenge.
    /// Open it in a web authentication session; pass the code that comes back
    /// to `exchange(code:verifier:)`.
    func authorizeURL(provider: String) -> (url: URL, verifier: String) {
        let verifier = Self.randomString(64)
        let challenge = Data(SHA256.hash(data: Data(verifier.utf8))).base64URL
        var components = URLComponents(url: config.supabaseURL.appending(path: "auth/v1/authorize"), resolvingAgainstBaseURL: false)!
        components.queryItems = [
            URLQueryItem(name: "provider", value: provider),
            URLQueryItem(name: "redirect_to", value: Self.callbackURL.absoluteString),
            URLQueryItem(name: "code_challenge", value: challenge),
            URLQueryItem(name: "code_challenge_method", value: "s256"),
        ]
        return (components.url!, verifier)
    }

    func exchange(code: String, verifier: String) async throws {
        store(try await tokenRequest(grant: "pkce", body: ["auth_code": code, "code_verifier": verifier]))
    }

    /// Sign in with Apple, natively: the identity token from Apple's sheet,
    /// and the raw nonce whose SHA-256 went into the request.
    func signInWithApple(idToken: String, nonce: String) async throws {
        store(try await tokenRequest(grant: "id_token", body: ["provider": "apple", "id_token": idToken, "nonce": nonce]))
    }

    static func randomString(_ length: Int) -> String {
        let chars = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
        var rng = SystemRandomNumberGenerator()
        return String((0..<length).map { _ in chars.randomElement(using: &rng)! })
    }

    static func sha256(_ s: String) -> String {
        SHA256.hash(data: Data(s.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    /// A kid's device: an anonymous user, which pairing then links to the family.
    func signInAnonymously() async throws {
        let json = try await post(config.supabaseURL.appending(path: "auth/v1/signup"), body: ["data": [String: String]()])
        guard let s = Self.session(from: json) else { throw AuthError(message: "Couldn't start — try again in a moment.") }
        store(s)
    }

    func signOut() async {
        if let token = session?.accessToken {
            var request = URLRequest(url: config.supabaseURL.appending(path: "auth/v1/logout"))
            request.httpMethod = "POST"
            request.setValue(config.supabaseAnonKey, forHTTPHeaderField: "apikey")
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            _ = try? await URLSession.shared.data(for: request)
        }
        store(nil)
    }

    // MARK: - Tokens

    /// A fresh access token (refreshed when it's about to run out), or nil when signed out.
    func accessToken() async throws -> String? {
        guard let current = session else { return nil }
        if current.expiresAt.timeIntervalSinceNow > 60 { return current.accessToken }
        if let refreshing { return try await refreshing.value.accessToken }
        let task = Task { try await self.tokenRequest(grant: "refresh_token", body: ["refresh_token": current.refreshToken]) }
        refreshing = task
        defer { refreshing = nil }
        do {
            let s = try await task.value
            store(s)
            return s.accessToken
        } catch let error as AuthError {
            // The refresh token was rejected: signed out.
            store(nil)
            throw error
        }
    }

    // MARK: - Plumbing

    private func store(_ s: AuthSession?) {
        session = s
        let json = s.flatMap { try? JSONEncoder().encode($0) }.flatMap { String(data: $0, encoding: .utf8) }
        KeychainStore.set(json, for: Self.keychainAccount)
    }

    private func tokenRequest(grant: String, body: [String: String]) async throws -> AuthSession {
        var components = URLComponents(url: config.supabaseURL.appending(path: "auth/v1/token"), resolvingAgainstBaseURL: false)!
        components.queryItems = [URLQueryItem(name: "grant_type", value: grant)]
        let json = try await post(components.url!, body: body)
        guard let s = Self.session(from: json) else { throw AuthError(message: "Something went wrong signing in.") }
        return s
    }

    private func post(_ url: URL, body: [String: Any]) async throws -> [String: Any] {
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue(config.supabaseAnonKey, forHTTPHeaderField: "apikey")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await URLSession.shared.data(for: request)
        } catch {
            throw AuthError(message: "Couldn't reach Pointy Points. Check your connection and try again.")
        }
        let json = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            let message = (json["msg"] ?? json["error_description"] ?? json["message"] ?? json["error"]) as? String
            throw AuthError(message: message ?? "Something went wrong (\(status)).")
        }
        return json
    }

    private static func session(from json: [String: Any]) -> AuthSession? {
        guard let access = json["access_token"] as? String,
              let refresh = json["refresh_token"] as? String,
              let user = json["user"] as? [String: Any],
              let id = user["id"] as? String
        else { return nil }
        let expiresAt: Date = if let at = json["expires_at"] as? Double {
            Date(timeIntervalSince1970: at)
        } else {
            Date().addingTimeInterval((json["expires_in"] as? Double) ?? 3600)
        }
        return AuthSession(accessToken: access, refreshToken: refresh, expiresAt: expiresAt, userId: id,
                           isAnonymous: user["is_anonymous"] as? Bool ?? false)
    }
}

private extension Data {
    var base64URL: String {
        base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
}
