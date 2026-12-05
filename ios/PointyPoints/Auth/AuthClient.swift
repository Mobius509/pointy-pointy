import Foundation

/// A signed-in Supabase session: a parent (email + password) or a kid's
/// device (anonymous — no account, no email).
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
/// web): sign up, sign in, anonymous sign-in, refresh, sign out. The session
/// is kept in the Keychain.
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
        let body: [String: Any] = ["email": email, "password": password, "data": ["display_name": name]]
        let json = try await post(components.url!, body: body)
        if let s = Self.session(from: json) {
            store(s)
            return true
        }
        return false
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
