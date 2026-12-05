import SwiftUI

/// Settings: kids, kids' devices, plan, account (web: /parent/settings).
struct SettingsView: View {
    let household: API.Household
    @Environment(AppState.self) private var state
    @State private var addingKid = false
    @State private var pairing = false

    struct Data {
        let detail: API.HouseholdDetail
        let devices: [API.Device]
    }

    private var displayName: String {
        if case .parent(let me, _) = state.phase { return me.displayName ?? "you" }
        return "you"
    }

    var body: some View {
        LoadedScreen(title: "Settings", load: load) { data, reload in
            let plan = data.detail.plan
            let devices = data.devices.filter { !$0.revoked }
            CardGrid {
                Card {
                    CardTitle("Kids") {
                        if data.detail.kids.count < plan.features.maxKids {
                            NavigationLink("Add a kid") {
                                SetupView(household: household, onAdded: { Task { await reload() } })
                            }
                            .buttonStyle(.ds(.secondary, size: .sm))
                        }
                    }
                    ForEach(data.detail.kids) { k in
                        HStack {
                            Text(k.name).font(.ds(DS.FontSize.sm, .medium))
                            Spacer()
                            Text.muted(k.hasPin ? "PIN set" : "No PIN")
                        }
                        .padding(.vertical, DS.Space.s2)
                        Divider().overlay(DS.Color.line)
                    }
                    if data.detail.kids.count >= plan.features.maxKids && plan.plan == .free {
                        Text.muted("Free includes one kid. Plus: up to 8.", size: DS.FontSize.xs).padding(.top, DS.Space.s2)
                    }
                }
                Card {
                    CardTitle("Kids' devices") {
                        Button("Pair a device") { pairing = true }.buttonStyle(.ds(.secondary, size: .sm))
                    }
                    if devices.isEmpty {
                        Text.muted("No devices yet.")
                    }
                    ForEach(devices) { d in
                        HStack {
                            Text(d.name ?? (d.platform == .ios ? "iPhone or iPad" : "Web browser")).font(.ds(DS.FontSize.sm))
                            Spacer()
                            Text.muted("Paired \(When.day(d.createdAt))")
                        }
                        .padding(.vertical, DS.Space.s2)
                        Divider().overlay(DS.Color.line)
                    }
                }
                Card(muted: true) {
                    Text("Still to come here").font(.ds(DS.FontSize.md, .bold))
                    Text.muted("Notifications, reminders, celebrations & games, co-parents, family details.")
                }
                Card {
                    CardTitle("Plan")
                    Text(plan.plan == .plus ? "Plus" : "Free").font(.ds(DS.FontSize.sm))
                }
                Card {
                    CardTitle("Account")
                    Text.muted("Signed in as \(displayName)").padding(.bottom, DS.Space.s3)
                    ActionButton(title: "Sign out", busy: "Signing out…", variant: .secondary) { await state.signOut() }
                }
            }
            .sheet(isPresented: $pairing, onDismiss: { Task { await reload() } }) {
                NavigationStack { PairView(onDone: { pairing = false }) }
            }
        }
    }

    private func load() async throws -> Data {
        guard let api = state.api else { throw APIError.unreachable }
        async let detail = api.getHousehold(householdId: household.id)
        async let devices = api.listDevices(householdId: household.id)
        return try await Data(detail: detail, devices: devices)
    }
}

/// "See what Sam sees" — the kid's screens, look-don't-touch. Built after the
/// kid app's screens settle (web: /parent/kid-view).
struct KidPreviewView: View {
    let kid: API.HouseholdDetail.Kid

    var body: some View {
        Screen(title: "Kid view") {
            FormColumn {
                Card(muted: true) {
                    Text.muted("Coming next: the kid's Stats, Tasks and Arcade, with the buttons switched off.")
                }
            }
        }
        .navigationBarTitleDisplayMode(.inline)
    }
}
