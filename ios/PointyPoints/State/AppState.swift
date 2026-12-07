import AuthenticationServices
import Foundation
import Observation
import SwiftUI // WebAuthenticationSession (Google sign-in)

/// Who's using the app, and where they are: the same routing as the web
/// (`/start`, `/parent/setup`, `/parent`, `/kid/join`, `/kid`).
@MainActor
@Observable
final class AppState {
    enum Phase: Equatable {
        /// Env.plist is missing — run `npm run ios:env`.
        case missingConfig
        case loading
        case signedOut
        /// A parent with no family yet (web: /parent/setup).
        case parentSetup(API.Me)
        case parent(API.Me, API.Household)
        /// A kid's device that isn't paired yet (web: /kid/join).
        case devicePairing
        case device(API.Household)
        /// Couldn't load — offer a retry.
        case failed(String)
    }

    private(set) var phase: Phase = .loading
    /// The kid using this device (web: the `pp_kid` cookie). nil: "Who's playing?".
    private(set) var currentKidId: String?
    /// Show "Pair a kid's device" next (after setting up the family).
    var showPairing = false

    let config: AppConfig?
    let auth: AuthClient?
    let api: APIClient?

    private static let kidKey = "pp_kid"

    init(config: AppConfig? = .current) {
        self.config = config
        if let config {
            let auth = AuthClient(config: config)
            self.auth = auth
            api = APIClient(origin: config.apiOrigin, token: { try await auth.accessToken() })
        } else {
            auth = nil
            api = nil
            phase = .missingConfig
        }
        currentKidId = UserDefaults.standard.string(forKey: Self.kidKey)
    }

    /// Work out where to go from the saved session.
    func load() async {
        guard let auth, let api else { return }
        guard let session = await auth.session else {
            phase = .signedOut
            return
        }
        do {
            let me = try await api.getMe()
            if session.isAnonymous || me.kind == .device {
                if let h = me.households.first {
                    phase = .device(API.Household(id: h.id, slug: h.slug, name: h.name, timezone: h.timezone))
                } else {
                    phase = .devicePairing
                }
            } else if let h = me.households.first {
                phase = .parent(me, API.Household(id: h.id, slug: h.slug, name: h.name, timezone: h.timezone))
            } else {
                phase = .parentSetup(me)
            }
        } catch let error as APIError where error.code == .unauthenticated {
            await auth.signOut()
            phase = .signedOut
        } catch is AuthError {
            phase = .signedOut
        } catch {
            phase = .failed(error.localizedDescription)
        }
    }

    // MARK: - Parents

    func signIn(email: String, password: String) async throws {
        guard let auth else { return }
        try await auth.signIn(email: email.trimmingCharacters(in: .whitespaces), password: password)
        await load()
    }

    /// Returns the address to check when the email needs confirming first.
    func signUp(name: String, email: String, password: String, consent: Bool) async throws -> String? {
        guard let auth, let config else { return nil }
        let name = name.trimmingCharacters(in: .whitespaces)
        let email = email.trimmingCharacters(in: .whitespaces)
        if name.isEmpty || email.isEmpty { throw AuthError(message: "Add your name and email.") }
        if password.count < 8 { throw AuthError(message: "Use a password of at least 8 characters.") }
        if !consent { throw AuthError(message: "Please confirm you're the parent or guardian and agree to the terms.") }
        let redirect = config.apiOrigin.appending(path: "account/callback").appending(queryItems: [URLQueryItem(name: "next", value: "/parent/setup")])
        let signedIn = try await auth.signUp(email: email, password: password, name: name, redirectTo: redirect)
        if signedIn {
            await load()
            return nil
        }
        return email
    }

    /// "Continue with Google": Supabase's hosted sign-in in Apple's secure web
    /// sheet, then back into the app with a code (PKCE). A first sign-in makes
    /// the account; setup then asks for the terms consent.
    func signInWithGoogle(using session: WebAuthenticationSession) async throws {
        guard let auth else { return }
        let (url, verifier) = await auth.authorizeURL(provider: "google")
        let callback: URL
        do {
            callback = try await session.authenticate(using: url, callbackURLScheme: AuthClient.callbackScheme)
        } catch let error as ASWebAuthenticationSessionError where error.code == .canceledLogin {
            return
        } catch {
            throw AuthError(message: "Sign-in was cancelled or didn't finish — try again.")
        }
        let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems ?? []
        guard let code = items.first(where: { $0.name == "code" })?.value else {
            throw AuthError(message: "Sign-in was cancelled or didn't finish — try again.")
        }
        try await auth.exchange(code: code, verifier: verifier)
        await load()
    }

    /// Sign in with Apple's sheet: its identity token, checked against our nonce.
    func signInWithApple(_ result: Result<ASAuthorization, Error>, nonce: String) async throws {
        guard let auth else { return }
        switch result {
        case .failure(let error as ASAuthorizationError) where error.code == .canceled:
            return
        case .failure:
            throw AuthError(message: "Sign in with Apple didn't finish — try again.")
        case .success(let authorization):
            guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
                  let data = credential.identityToken, let token = String(data: data, encoding: .utf8)
            else { throw AuthError(message: "Sign in with Apple didn't finish — try again.") }
            try await auth.signInWithApple(idToken: token, nonce: nonce)
            await load()
        }
    }

    func signOut() async {
        await auth?.signOut()
        setCurrentKid(nil)
        phase = .signedOut
    }

    // MARK: - Kids' devices

    /// Join a family with the parent's code: sign in anonymously (no account,
    /// no email), then pair — the web's `join`.
    func join(code raw: String) async throws {
        guard let auth, let api else { return }
        let code = raw.filter { $0.isLetter || $0.isNumber }
        if code.count < 6 { throw AuthError(message: "Type the whole code from the grown-up's phone.") }
        if let session = await auth.session, !session.isAnonymous {
            throw AuthError(message: "A parent is signed in on this device. Sign out first, or use the kid's own device.")
        }
        if await auth.session == nil {
            do {
                try await auth.signInAnonymously()
            } catch {
                throw AuthError(message: "Couldn't start — try again in a moment.")
            }
        }
        do {
            _ = try await api.pairDevice(.init(code: code, platform: .ios))
        } catch let error as APIError where error.code == .notFound {
            throw AuthError(message: "That code didn't work — check it, or ask for a new one.")
        }
        await load()
    }

    /// "Who's playing?" — pick a kid, checking their PIN if they have one.
    func pickKid(_ kid: API.HouseholdDetail.Kid, pin: String) async throws {
        guard let api else { return }
        if kid.hasPin {
            do {
                let result = try await api.verifyPin(kidId: kid.id, .init(pin: pin.trimmingCharacters(in: .whitespaces)))
                if !result.ok { throw AuthError(message: "That PIN isn't right.") }
            } catch let error as APIError where error.code == .rateLimited {
                throw AuthError(message: "Too many tries — wait 5 minutes.")
            }
        }
        setCurrentKid(kid.id)
    }

    func setCurrentKid(_ id: String?) {
        currentKidId = id
        UserDefaults.standard.set(id, forKey: Self.kidKey)
    }

    /// Back to "Who's playing?" (web: "Not Sam?").
    func switchKid() {
        setCurrentKid(nil)
    }
}
