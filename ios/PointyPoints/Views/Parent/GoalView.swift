import SwiftUI

/// Goal: each kid's goal — progress, milestones (paused without Plus),
/// handing it over, starting one, past goals (web: /parent/goal).
struct GoalView: View {
    let household: API.Household
    @Environment(AppState.self) private var state

    struct Data {
        let detail: API.HouseholdDetail
        let goals: [[API.Goal]]
    }

    var body: some View {
        LoadedScreen(title: "Goal", load: load) { data, reload in
            if data.detail.kids.isEmpty {
                NavigationLink("Add a kid") { SetupView(household: household) }.buttonStyle(.ds())
            }
            ForEach(Array(data.detail.kids.enumerated()), id: \.element.id) { i, kid in
                KidGoals(kid: kid, goals: data.goals[i], features: data.detail.plan.features,
                         showName: data.detail.kids.count > 1, reload: reload)
            }
        }
    }

    private func load() async throws -> Data {
        guard let api = state.api else { throw APIError.unreachable }
        let detail = try await api.getHousehold(householdId: household.id)
        var goals: [[API.Goal]] = []
        for kid in detail.kids {
            goals.append(try await api.listGoals(kidId: kid.id, status: .all))
        }
        return Data(detail: detail, goals: goals)
    }
}

private struct KidGoals: View {
    let kid: API.HouseholdDetail.Kid
    let goals: [API.Goal]
    let features: API.Plan.Features
    let showName: Bool
    let reload: () async -> Void
    @Environment(AppState.self) private var state
    @State private var name = ""
    @State private var target = "500"

    var body: some View {
        let active = goals.filter { $0.status == .active }
        let past = goals.filter { $0.status != .active }
        if showName {
            Text(kid.name).font(.ds(DS.FontSize.xl, .bold))
        }
        Columns(ratio: 0.5) {
            ForEach(active) { g in goalCard(g) }
        } trailing: {
            if active.count < features.maxActiveGoalsPerKid {
                Card {
                    CardTitle(active.isEmpty ? "Start a goal for \(kid.name)" : "Start another goal")
                    HStack(alignment: .bottom, spacing: DS.Space.s3) {
                        Field(label: "What for?", text: $name, prompt: "New bike")
                        Field(label: "Points", text: $target, keyboard: .numberPad).frame(width: 100)
                    }
                    ActionButton(title: "Start", busy: "Starting…") {
                        _ = try await state.api?.addGoal(kidId: kid.id, .init(name: name.trimmingCharacters(in: .whitespaces),
                                                                             targetPoints: Int(target) ?? 0))
                        name = ""
                        await reload()
                    }
                    .padding(.top, DS.Space.s3)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                }
            } else {
                Notice("Your plan includes \(features.maxActiveGoalsPerKid == 1 ? "one goal" : "\(features.maxActiveGoalsPerKid) goals") at a time.")
            }
            if !past.isEmpty {
                Card {
                    CardTitle("Past goals")
                    ForEach(past) { g in
                        HStack {
                            Text(g.name).font(.ds(DS.FontSize.sm))
                            Spacer()
                            Text.muted(g.status == .redeemed ? "Reached" : "Cancelled")
                        }
                        .padding(.vertical, DS.Space.s2)
                        Divider().overlay(DS.Color.line)
                    }
                }
            }
        }
    }

    private func goalCard(_ g: API.Goal) -> some View {
        Card {
            VStack(alignment: .leading, spacing: DS.Space.s3) {
                Text(g.name).font(.ds(DS.FontSize.lg, .bold))
                ProgressBar(value: g.points, max: g.targetPoints, label: "\(g.name): \(g.percent)%")
                Text.muted("\(g.points) of \(g.targetPoints) points")
                if !g.milestones.isEmpty {
                    VStack(alignment: .leading, spacing: 0) {
                        HStack {
                            Text("Milestones").font(.ds(DS.FontSize.md, .bold))
                            Spacer()
                            if !g.milestonesActive { Chip("Paused") }
                        }
                        .padding(.bottom, DS.Space.s2)
                        ForEach(g.milestones) { m in
                            HStack {
                                Text(m.name).font(.ds(DS.FontSize.sm))
                                Spacer()
                                Text.muted("\(m.points)")
                            }
                            .padding(.vertical, DS.Space.s2)
                            Divider().overlay(DS.Color.line)
                        }
                        .opacity(g.milestonesActive ? 1 : 0.6)
                        if !g.milestonesActive {
                            Text("Milestones are part of Plus. They're paused, not deleted — \(kid.name) doesn't see them for now. Keep your Plus subscription to bring them back.")
                                .font(.ds(DS.FontSize.sm))
                                .padding(.top, DS.Space.s3)
                        }
                    }
                    .padding(g.milestonesActive ? 0 : DS.Space.s3)
                    .background(g.milestonesActive ? Color.clear : DS.Color.surfaceMuted, in: RoundedRectangle(cornerRadius: DS.Radius.md))
                }
                if g.points >= g.targetPoints {
                    ActionButton(title: "Reached — hand it over", size: .sm) {
                        _ = try await state.api?.redeemGoal(goalId: g.id)
                        await reload()
                    }
                } else {
                    Text.muted("\(g.targetPoints - g.points) points to go.")
                }
            }
        }
    }
}
