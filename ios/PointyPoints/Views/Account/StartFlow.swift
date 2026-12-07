import AuthenticationServices
import SwiftUI

/// Signed out: the welcome screen, and from it sign up, sign in, or "this is
/// my kid's device" (web: /start, /account/*, /kid/join).
struct StartFlow: View {
    enum Route: Hashable { case signUp, signIn, join }
    @State private var path: [Route] = []

    var body: some View {
        NavigationStack(path: $path) {
            StartView(path: $path)
                .navigationDestination(for: Route.self) { route in
                    switch route {
                    case .signUp: SignUpView(path: $path)
                    case .signIn: SignInView(path: $path)
                    case .join: KidJoinView(showsBack: true)
                    }
                }
        }
    }
}

struct StartView: View {
    @Binding var path: [StartFlow.Route]

    var body: some View {
        VStack(alignment: .leading, spacing: DS.Space.s6) {
            Placeholder(label: "Illustration", height: 208)
            VStack(alignment: .leading, spacing: DS.Space.s3) {
                Text("Pointy Points").font(.ds(DS.FontSize.xxxl, .bold))
                Text.muted("Chores, points and rewards for the whole family. Kids tick things off; you approve; points add up to goals.",
                           size: DS.FontSize.lg)
            }
            Spacer(minLength: 0)
            VStack(spacing: DS.Space.s3) {
                Button("Create a family account") { path.append(.signUp) }.buttonStyle(.ds(full: true))
                Button("I have an account — sign in") { path.append(.signIn) }.buttonStyle(.ds(.secondary, full: true))
                Button("This is my kid's device") { path.append(.join) }.buttonStyle(.ds(.quiet, full: true))
            }
        }
        .padding(.horizontal, DS.Space.s6)
        .padding(.top, DS.Space.s10)
        .padding(.bottom, DS.Space.s10)
        .frame(maxWidth: DS.Size.form)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(DS.Color.page)
        .toolbar(.hidden, for: .navigationBar)
    }
}

struct SignInView: View {
    @Binding var path: [StartFlow.Route]
    @Environment(AppState.self) private var state
    @State private var email = ""
    @State private var password = ""

    var body: some View {
        Screen(title: "Sign in") {
            FormColumn {
                SocialSignIn()
                Field(label: "Email", text: $email, keyboard: .emailAddress, content: .emailAddress, capitalization: .never)
                Field(label: "Password", text: $password, secure: true, content: .password)
                ActionButton(title: "Sign in", busy: "Signing in…", full: true) {
                    try await state.signIn(email: email, password: password)
                }
                Button("New here? Create a family account") { path = [.signUp] }
                    .buttonStyle(.ds(.quiet))
                    .frame(maxWidth: .infinity)
            }
        }
    }
}

struct SignUpView: View {
    @Binding var path: [StartFlow.Route]
    @Environment(AppState.self) private var state
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var consent = false
    @State private var sentTo: String?

    var body: some View {
        Screen(title: "Create your account") {
            FormColumn {
                if let sentTo {
                    Notice("Check \(sentTo) for a link to confirm your address. Then come back here and sign in to set up your family.", tone: .success)
                    Button("Sign in") { path = [.signIn] }.buttonStyle(.ds(full: true))
                } else {
                    Text.muted("For parents and guardians. Kids never make an account.")
                    SocialSignIn()
                    Field(label: "Your name", text: $name, content: .givenName, capitalization: .words)
                    Field(label: "Email", text: $email, keyboard: .emailAddress, content: .emailAddress, capitalization: .never)
                    Field(label: "Password", text: $password, hint: "At least 8 characters", secure: true, content: .newPassword)
                    CheckboxRow(
                        label: "I'm the parent or guardian of the kids I'll add, I'm 18 or over, and I agree to the Terms and Privacy Policy — including that we keep only a kid's first name and avatar.",
                        isOn: $consent
                    )
                    .padding(DS.Space.s4)
                    .background(DS.Color.surfaceMuted, in: RoundedRectangle(cornerRadius: DS.Radius.md))
                    ActionButton(title: "Create account", busy: "Creating your account…", full: true) {
                        sentTo = try await state.signUp(name: name, email: email, password: password, consent: consent)
                    }
                }
            }
        }
    }
}

/// "Continue with Apple / Google" — on sign-in and sign-up, like the web.
/// Apple's own button and sheet on iOS (Apple's design rules); Google opens
/// in Apple's secure web sign-in sheet.
struct SocialSignIn: View {
    @Environment(AppState.self) private var state
    @Environment(\.webAuthenticationSession) private var webAuth
    @State private var nonce = ""
    @State private var error: String?

    var body: some View {
        VStack(spacing: DS.Space.s3) {
            SignInWithAppleButton(.continue) { request in
                nonce = AuthClient.randomString(32)
                request.requestedScopes = [.fullName, .email]
                request.nonce = AuthClient.sha256(nonce)
            } onCompletion: { result in
                Task {
                    error = nil
                    do { try await state.signInWithApple(result, nonce: nonce) } catch { self.error = error.localizedDescription }
                }
            }
            .signInWithAppleButtonStyle(.black)
            .frame(height: DS.Size.tap)
            .clipShape(RoundedRectangle(cornerRadius: DS.Radius.md))
            ActionButton(title: "Continue with Google", busy: "Opening Google…", variant: .secondary, full: true) {
                try await state.signInWithGoogle(using: webAuth)
            }
            if let error { Notice(error, tone: .danger) }
            HStack(spacing: DS.Space.s3) {
                Rectangle().fill(DS.Color.line).frame(height: 1)
                Text.muted("or with email", size: DS.FontSize.xs).fixedSize()
                Rectangle().fill(DS.Color.line).frame(height: 1)
            }
        }
    }
}
