import SwiftUI

/// Tasks: the family's tasks, adding one, and streaks (web: /parent/tasks).
struct TasksView: View {
    let household: API.Household
    @Environment(AppState.self) private var state

    struct Data {
        let tasks: [API.Task]
        let streaks: [API.Streak]
        let detail: API.HouseholdDetail
    }

    var body: some View {
        LoadedScreen(title: "Tasks", load: load) { data, reload in
            Columns(ratio: 0.58) {
                list(data, reload: reload)
            } trailing: {
                AddTaskCard(household: household, kids: data.detail.kids, reload: reload)
            }
        }
    }

    private func load() async throws -> Data {
        guard let api = state.api else { throw APIError.unreachable }
        async let tasks = api.listTasks(householdId: household.id)
        async let streaks = api.listStreaks(householdId: household.id)
        async let detail = api.getHousehold(householdId: household.id)
        return try await Data(tasks: tasks, streaks: streaks, detail: detail)
    }

    @ViewBuilder
    private func list(_ data: Data, reload: @escaping () async -> Void) -> some View {
        let kidName = Dictionary(uniqueKeysWithValues: data.detail.kids.map { ($0.id, $0.name) })
        let taskName = Dictionary(uniqueKeysWithValues: data.tasks.map { ($0.id, $0.name) })
        if data.tasks.isEmpty {
            Text.muted("No tasks yet — add the first one.")
        }
        ForEach(data.tasks) { t in
            Card {
                HStack(alignment: .top, spacing: DS.Space.s3) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(t.name).font(.ds(DS.FontSize.md, .bold))
                        if let d = t.description, !d.isEmpty { Text.muted(d) }
                        HStack(spacing: 6) {
                            Chip(t.frequency.label)
                            Chip("+\(t.points)")
                            Chip(t.kidIds.isEmpty ? "Everyone" : t.kidIds.map { kidName[$0] ?? "?" }.joined(separator: ", "))
                        }
                        .padding(.top, DS.Space.s2)
                    }
                    Spacer(minLength: 0)
                    ActionButton(title: "Remove", variant: .quiet, size: .sm) {
                        _ = try await state.api?.removeTask(taskId: t.id)
                        await reload()
                    }
                }
            }
        }

        Text("Streaks").font(.ds(DS.FontSize.xl, .bold)).padding(.top, DS.Space.s6)
        if data.streaks.isEmpty {
            Text.muted("No streaks yet. (Adding streaks comes next.)")
        }
        ForEach(data.streaks) { s in
            Card {
                Text(s.name).font(.ds(DS.FontSize.md, .bold))
                Text.muted(s.taskIds.map { taskName[$0] ?? "?" }.joined(separator: ", "))
                HStack(spacing: 6) {
                    Chip("Every \(s.daysRequired) days: +\(s.bonusPoints)")
                    if s.fourInARowPoints > 0 { Chip("4 in a row: +\(s.fourInARowPoints)") }
                    if s.skipWeekends { Chip("Skips weekends") }
                }
                .padding(.top, DS.Space.s2)
            }
        }
        if !data.detail.plan.features.streakRewards {
            Card(muted: true) {
                Text("Streak rewards are part of Plus").font(.ds(DS.FontSize.md, .bold))
                Text.muted("On Free, kids still see their streak. Bonus points and arcade tickets switch on with Plus.")
            }
        }
    }
}

private struct AddTaskCard: View {
    let household: API.Household
    let kids: [API.HouseholdDetail.Kid]
    let reload: () async -> Void
    @Environment(AppState.self) private var state
    @State private var name = ""
    @State private var description = ""
    @State private var points = "10"
    @State private var frequency: API.AddTaskBody.Frequency = .daily
    @State private var forKids: Set<String> = []

    // The web's "How often" options.
    static let frequencies: [(API.AddTaskBody.Frequency, String)] = [
        (.daily, "Every day"), (.weekly, "Every week"), (.biweekly, "Every two weeks"), (.monthly, "Every month"), (.yearly, "Every year"),
    ]

    var body: some View {
        Card {
            CardTitle("Add a task")
            VStack(alignment: .leading, spacing: DS.Space.s3) {
                Field(label: "Name", text: $name, prompt: "Empty the dishwasher")
                Field(label: "What to do (optional)", text: $description, prompt: "Plates and cups away")
                HStack(alignment: .bottom, spacing: DS.Space.s3) {
                    Field(label: "Points", text: $points, keyboard: .numberPad).frame(width: 96)
                    VStack(alignment: .leading, spacing: 6) {
                        Text("How often").font(.ds(DS.FontSize.sm, .medium))
                        Menu {
                            Picker("How often", selection: $frequency) {
                                ForEach(Self.frequencies, id: \.0) { f, label in Text(label).tag(f) }
                            }
                        } label: {
                            HStack {
                                Text(Self.frequencies.first { $0.0 == frequency }?.1 ?? "").font(.ds(DS.FontSize.md))
                                Spacer()
                                Image(systemName: "chevron.up.chevron.down").font(.system(size: 13, weight: .semibold))
                            }
                            .foregroundStyle(DS.Color.text)
                            .padding(.horizontal, DS.Space.s4)
                            .frame(maxWidth: .infinity, minHeight: DS.Size.tap)
                        }
                        .background(DS.Color.surface, in: RoundedRectangle(cornerRadius: DS.Radius.md))
                        .overlay(RoundedRectangle(cornerRadius: DS.Radius.md).strokeBorder(DS.Color.line, lineWidth: 1.5))
                    }
                }
                if kids.count > 1 {
                    VStack(alignment: .leading, spacing: DS.Space.s2) {
                        Text("For (none ticked: everyone)").font(.ds(DS.FontSize.sm, .medium))
                        ForEach(kids) { k in
                            CheckboxRow(label: k.name, isOn: Binding(
                                get: { forKids.contains(k.id) },
                                set: { on in if on { forKids.insert(k.id) } else { forKids.remove(k.id) } }
                            ))
                        }
                    }
                }
                ActionButton(title: "Add task", busy: "Adding…", full: true) {
                    guard let api = state.api else { return }
                    let desc = description.trimmingCharacters(in: .whitespaces)
                    _ = try await api.addTask(householdId: household.id, .init(
                        name: name.trimmingCharacters(in: .whitespaces),
                        description: desc.isEmpty ? nil : desc,
                        points: Int(points) ?? 0,
                        frequency: frequency,
                        kidIds: kids.filter { forKids.contains($0.id) }.map(\.id)
                    ))
                    name = ""
                    description = ""
                    forKids = []
                    await reload()
                }
            }
        }
    }
}
