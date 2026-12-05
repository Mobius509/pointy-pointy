import SwiftUI

@main
struct PointyPointsApp: App {
    @State private var state = AppState()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(state)
                .tint(DS.Color.primary)
                .font(.ds(DS.FontSize.md))
                .foregroundStyle(DS.Color.text)
        }
    }
}

/// Where the app opens — the web's routing: /start, /parent/setup, /parent,
/// /kid/join, /kid.
struct RootView: View {
    @Environment(AppState.self) private var state

    var body: some View {
        Group {
            switch state.phase {
            case .missingConfig:
                MissingConfigView()
            case .loading:
                ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity).background(DS.Color.page)
            case .signedOut:
                StartFlow()
            case .parentSetup:
                NavigationStack { SetupView() }
            case .parent(_, let household):
                ParentTabs(household: household)
            case .devicePairing:
                NavigationStack { KidJoinView(showsBack: false) }
            case .device(let household):
                KidRoot(household: household)
            case .failed(let message):
                FailedView(message: message)
            }
        }
        .task { await state.load() }
    }
}

private struct MissingConfigView: View {
    var body: some View {
        VStack(spacing: DS.Space.s3) {
            Text("Not set up yet").font(.ds(DS.FontSize.xl, .bold))
            Text.muted("Run `npm run ios:env` in the repo to write Env.plist, then build again.")
                .multilineTextAlignment(.center)
        }
        .padding(DS.Space.s6)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(DS.Color.page)
    }
}

private struct FailedView: View {
    let message: String
    @Environment(AppState.self) private var state

    var body: some View {
        VStack(spacing: DS.Space.s4) {
            Notice(message, tone: .danger)
            ActionButton(title: "Try again", busy: "Loading…") { await state.load() }
            Button("Sign out") { Task { await state.signOut() } }.buttonStyle(.ds(.quiet))
        }
        .padding(DS.Space.s6)
        .frame(maxWidth: DS.Size.form)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(DS.Color.page)
    }
}
