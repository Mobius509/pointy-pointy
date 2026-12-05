import SwiftUI

/// The parent app: the web's sections (Review, Tasks, Goal, Activity,
/// Settings) as a native tab bar — the agreed iOS deviation from the web's
/// floating top bar (GROUND_RULES.md).
struct ParentTabs: View {
    let household: API.Household
    @Environment(AppState.self) private var state

    var body: some View {
        @Bindable var state = state
        TabView {
            NavigationStack { ReviewView(household: household) }
                .tabItem { Label("Review", systemImage: "checkmark.circle") }
            NavigationStack { TasksView(household: household) }
                .tabItem { Label("Tasks", systemImage: "list.bullet") }
            NavigationStack { GoalView(household: household) }
                .tabItem { Label("Goal", systemImage: "flag") }
            NavigationStack { ActivityView(household: household) }
                .tabItem { Label("Activity", systemImage: "clock") }
            NavigationStack { SettingsView(household: household) }
                .tabItem { Label("Settings", systemImage: "gearshape") }
        }
        // After setting up the family: pair the kid's device next (web: redirect to /parent/pair).
        .sheet(isPresented: $state.showPairing) {
            NavigationStack { PairView(onDone: { state.showPairing = false }) }
        }
    }
}

/// A screen that loads its data, with pull-to-refresh and an error + retry
/// (the web's server components, re-run after each action).
struct LoadedScreen<Value, Content: View>: View {
    let title: String
    let load: () async throws -> Value
    @ViewBuilder let content: (Value, _ reload: @escaping () async -> Void) -> Content

    @State private var value: Value?
    @State private var error: String?

    var body: some View {
        Screen(title: title) {
            if let value {
                content(value, reload)
            } else if let error {
                Notice(error, tone: .danger)
                ActionButton(title: "Try again", busy: "Loading…") { await reload() }
            } else {
                ProgressView().frame(maxWidth: .infinity).padding(.top, DS.Space.s10)
            }
        }
        .task { await reload() }
        .refreshable { await reload() }
    }

    private func reload() async {
        do {
            value = try await load()
            error = nil
        } catch is CancellationError {
        } catch {
            if value == nil { self.error = error.localizedDescription }
        }
    }
}
