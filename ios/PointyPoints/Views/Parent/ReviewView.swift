import SwiftUI

/// Review: each kid — points and goal, what's waiting on you, and what was
/// approved lately, with Undo (web: /parent).
struct ReviewView: View {
    let household: API.Household
    @Environment(AppState.self) private var state

    struct KidData {
        let kid: API.HouseholdDetail.Kid
        let pending: [API.Completion]
        let goal: API.Goal?
        let points: API.PointsPage
        /// Entries that have been undone (a reversal points at them).
        var undone: Set<String> { Set(points.entries.compactMap(\.reversesId)) }
    }

    var body: some View {
        LoadedScreen(title: "Review", load: load) { kids, reload in
            if kids.isEmpty {
                Card {
                    VStack(alignment: .leading, spacing: DS.Space.s3) {
                        Text("Add your first kid to get started.")
                        NavigationLink("Add a kid") { SetupView(household: household) }.buttonStyle(.ds())
                    }
                }
            }
            ForEach(kids, id: \.kid.id) { data in
                KidReview(data: data, reload: reload)
            }
        }
    }

    private func load() async throws -> [KidData] {
        guard let api = state.api else { return [] }
        let detail = try await api.getHousehold(householdId: household.id)
        return try await withThrowingTaskGroup(of: (Int, KidData).self) { group in
            for (i, kid) in detail.kids.enumerated() {
                group.addTask {
                    async let pending = api.listCompletions(householdId: household.id, status: .pending, kidId: kid.id)
                    async let goals = api.listGoals(kidId: kid.id)
                    async let points = api.listPoints(kidId: kid.id, limit: 5)
                    return (i, try await KidData(kid: kid, pending: pending, goal: goals.first, points: points))
                }
            }
            var out: [(Int, KidData)] = []
            for try await r in group { out.append(r) }
            return out.sorted { $0.0 < $1.0 }.map(\.1)
        }
    }
}

private struct KidReview: View {
    let data: ReviewView.KidData
    let reload: () async -> Void
    @Environment(AppState.self) private var state
    @State private var bonusOpen = false
    @State private var bonusPoints = "5"
    @State private var bonusLabel = ""

    private var kid: API.HouseholdDetail.Kid { data.kid }

    var body: some View {
        Columns {
            summary
        } trailing: {
            approvals
            if !data.points.entries.isEmpty { recent }
        }
    }

    private var summary: some View {
        Card {
            VStack(alignment: .leading, spacing: DS.Space.s4) {
                HStack(spacing: DS.Space.s4) {
                    Avatar(name: kid.name, size: 56)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(kid.name).font(.ds(DS.FontSize.xl, .bold))
                        NavigationLink {
                            KidPreviewView(kid: kid)
                        } label: {
                            Text("See what \(kid.name) sees").font(.ds(DS.FontSize.sm)).underline().foregroundStyle(DS.Color.textMuted)
                        }
                    }
                    Spacer(minLength: 0)
                    VStack(alignment: .trailing, spacing: 0) {
                        Text(data.points.balance.formatted()).font(.ds(DS.FontSize.xxxl, .bold).monospacedDigit())
                        Text.muted("points", size: DS.FontSize.xs)
                    }
                }
                if let goal = data.goal {
                    VStack(alignment: .leading, spacing: DS.Space.s2) {
                        HStack {
                            Text(goal.name).font(.ds(DS.FontSize.sm, .bold))
                            Spacer()
                            Text.muted("\(goal.points) / \(goal.targetPoints)").monospacedDigit()
                        }
                        ProgressBar(value: goal.points, max: goal.targetPoints, label: "\(goal.name): \(goal.percent)%",
                                    markers: goal.milestonesActive ? goal.milestones.map(\.points) : [])
                        if let next = goal.next {
                            Text.muted("Next: \(next.milestone.name) in \(next.pointsToGo)", size: DS.FontSize.xs)
                        }
                    }
                }
                DisclosureGroup(isExpanded: $bonusOpen) {
                    HStack(alignment: .bottom, spacing: DS.Space.s2) {
                        Field(label: "Points", text: $bonusPoints, keyboard: .numberPad).frame(width: 90)
                        Field(label: "What for?", text: $bonusLabel, prompt: "Helping out")
                    }
                    .padding(.top, DS.Space.s3)
                    ActionButton(title: "Give", busy: "Giving…", size: .sm) {
                        guard let api = state.api else { return }
                        let label = bonusLabel.trimmingCharacters(in: .whitespaces)
                        _ = try await api.awardBonus(kidId: kid.id, .init(points: Int(bonusPoints) ?? 0, label: label.isEmpty ? "Bonus" : label))
                        bonusLabel = ""
                        await reload()
                    }
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .padding(.top, DS.Space.s2)
                } label: {
                    Text("Give \(kid.name) a bonus").font(.ds(DS.FontSize.sm, .bold)).foregroundStyle(DS.Color.text)
                }
                .padding(DS.Space.s3)
                .background(DS.Color.surfaceMuted, in: RoundedRectangle(cornerRadius: DS.Radius.md))
            }
        }
    }

    private var approvals: some View {
        Card {
            CardTitle("To approve") {
                HStack(spacing: DS.Space.s2) {
                    if !data.pending.isEmpty { Chip("\(data.pending.count)") }
                    Spacer(minLength: 0)
                    if data.pending.count > 1 {
                        ActionButton(title: "Approve all", busy: "Approving…", size: .sm) {
                            _ = try await state.api?.approveAll(kidId: kid.id)
                            await reload()
                        }
                    }
                }
            }
            if data.pending.isEmpty {
                Text.muted("Nothing waiting on you.")
            } else {
                VStack(spacing: DS.Space.s2) {
                    ForEach(data.pending) { c in
                        PendingRow(completion: c, reload: reload)
                    }
                }
            }
        }
    }

    private var recent: some View {
        Card {
            // Undo makes a reversal entry; the original stays in the list, marked undone.
            CardTitle("Recently")
            VStack(spacing: 0) {
                ForEach(Array(data.points.entries.enumerated()), id: \.element.id) { i, e in
                    if i > 0 { Divider().overlay(DS.Color.line) }
                    HStack(spacing: DS.Space.s3) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(e.label).lineLimit(1)
                            Text.muted(When.day(e.createdAt), size: DS.FontSize.xs)
                        }
                        Spacer(minLength: 0)
                        Chip(e.amount.signed, tone: e.amount < 0 ? .danger : .neutral)
                        if data.undone.contains(e.id) {
                            Text.muted("Undone", size: DS.FontSize.xs)
                        } else if e.kind != .reversal {
                            ActionButton(title: "Undo", variant: .quiet, size: .sm) {
                                _ = try await state.api?.undoPoints(entryId: e.id)
                                await reload()
                            }
                        }
                    }
                    .padding(.vertical, 10)
                }
            }
        }
    }
}

private struct PendingRow: View {
    let completion: API.Completion
    let reload: () async -> Void
    @Environment(AppState.self) private var state
    @State private var points = "5"

    var body: some View {
        VStack(alignment: .leading, spacing: DS.Space.s3) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(completion.name).font(.ds(DS.FontSize.md, .bold))
                    Text.muted("\(completion.kind == .proposal ? "Suggested" : "Done") \(completion.completedOn)", size: DS.FontSize.xs)
                }
                Spacer()
                if completion.kind == .task, let p = completion.points {
                    Chip("+\(p)").background(DS.Color.surface, in: Capsule())
                }
            }
            HStack(alignment: .bottom, spacing: DS.Space.s2) {
                Spacer(minLength: 0)
                ActionButton(title: "Deny", variant: .secondary, size: .sm) {
                    _ = try await state.api?.deny(completionId: completion.id)
                    await reload()
                }
                if completion.kind == .proposal {
                    Field(label: "Points", text: $points, keyboard: .numberPad).frame(width: 80)
                }
                ActionButton(title: "Approve", size: .sm) {
                    let body = completion.kind == .proposal ? API.ApproveBody(points: Int(points) ?? 0) : API.ApproveBody()
                    _ = try await state.api?.approve(completionId: completion.id, body)
                    await reload()
                }
            }
        }
        .padding(DS.Space.s3)
        .background(DS.Color.surfaceMuted, in: RoundedRectangle(cornerRadius: DS.Radius.md))
    }
}
