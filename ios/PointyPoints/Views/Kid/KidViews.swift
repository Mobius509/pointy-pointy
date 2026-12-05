import SwiftUI

/// Join a family with the parent's code (web: /kid/join).
struct KidJoinView: View {
    var showsBack: Bool
    @Environment(AppState.self) private var state
    @State private var code = ""

    var body: some View {
        Screen(title: "Join your family") {
            FormColumn {
                Placeholder(label: "Friendly illustration", height: 160)
                Text.muted("Ask a grown-up for the code on their phone.", size: DS.FontSize.lg)
                Field(label: "Code", text: $code, prompt: "K7MX 42QP", capitalization: .characters, big: true)
                ActionButton(title: "Join", busy: "Joining…", full: true) {
                    try await state.join(code: code)
                }
            }
        }
        .navigationBarBackButtonHidden(!showsBack)
    }
}

/// A paired kid's device: "Who's playing?", then that kid's app (web: /kid).
struct KidRoot: View {
    let household: API.Household
    @Environment(AppState.self) private var state

    var body: some View {
        LoadedKid(household: household) { detail, kid, reload in
            if let kid {
                KidTabs(detail: detail, kid: kid, reload: reload)
            } else {
                NavigationStack {
                    Screen(title: "Who's playing?") {
                        FormColumn {
                            WhoIsPlaying(kids: detail.kids)
                        }
                    }
                }
            }
        }
    }
}

/// Loads the family for the device and picks out the current kid.
private struct LoadedKid<Content: View>: View {
    let household: API.Household
    @ViewBuilder let content: (API.HouseholdDetail, API.HouseholdDetail.Kid?, @escaping () async -> Void) -> Content
    @Environment(AppState.self) private var state
    @State private var detail: API.HouseholdDetail?
    @State private var error: String?

    var body: some View {
        Group {
            if let detail {
                content(detail, detail.kids.first { $0.id == state.currentKidId }, reload)
            } else if let error {
                VStack(spacing: DS.Space.s4) {
                    Notice(error, tone: .danger)
                    ActionButton(title: "Try again", busy: "Loading…") { await reload() }
                }
                .padding(DS.Space.s5)
            } else {
                ProgressView()
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(DS.Color.page)
        .task { await reload() }
    }

    private func reload() async {
        do {
            detail = try await state.api?.getHousehold(householdId: household.id)
            error = nil
        } catch let e as APIError where e.code == .unauthenticated || e.code == .forbidden {
            await state.load()
        } catch is CancellationError {
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct WhoIsPlaying: View {
    let kids: [API.HouseholdDetail.Kid]
    @Environment(AppState.self) private var state
    @State private var picked: API.HouseholdDetail.Kid?
    @State private var pin = ""

    var body: some View {
        VStack(spacing: DS.Space.s6) {
            // Wraps like the web's flex-wrap row: up to 8 kids on Plus.
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 104), spacing: DS.Space.s4)], spacing: DS.Space.s4) {
                ForEach(kids) { k in
                    Button {
                        picked = k
                        pin = ""
                    } label: {
                        VStack(spacing: DS.Space.s2) {
                            Avatar(name: k.name, size: 72)
                            Text(k.name).font(.ds(DS.FontSize.md, .bold))
                        }
                        .padding(DS.Space.s3)
                        .overlay(RoundedRectangle(cornerRadius: DS.Radius.lg)
                            .strokeBorder(picked?.id == k.id ? DS.Color.primary : .clear, lineWidth: 2))
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(picked?.id == k.id ? .isSelected : [])
                }
            }
            .frame(maxWidth: .infinity)
            if let picked {
                VStack(spacing: DS.Space.s4) {
                    if picked.hasPin {
                        Field(label: "\(picked.name), type your PIN", text: $pin, secure: true, keyboard: .numberPad, big: true)
                    }
                    ActionButton(title: picked.hasPin ? "Unlock" : "I'm \(picked.name)", busy: "Opening…", full: true) {
                        try await state.pickKid(picked, pin: pin)
                    }
                }
            }
        }
        .onAppear { if kids.count == 1 { picked = kids[0] } }
    }
}

/// Stats · Tasks · Arcade. The arcade is Plus only — on Free there's no tab
/// (no upgrade prompts aimed at kids). Native tab bar: the agreed iOS deviation.
struct KidTabs: View {
    let detail: API.HouseholdDetail
    let kid: API.HouseholdDetail.Kid
    let reload: () async -> Void

    enum Tab { case stats, tasks, arcade }
    @State private var tab = Tab.stats

    var body: some View {
        TabView(selection: $tab) {
            NavigationStack { KidStatsView(detail: detail, kid: kid, open: { tab = $0 }) }
                .tabItem { Label("Stats", systemImage: "star") }
                .tag(Tab.stats)
            NavigationStack { KidTasksView(detail: detail, kid: kid) }
                .tabItem { Label("Tasks", systemImage: "checklist") }
                .tag(Tab.tasks)
            if detail.plan.features.games {
                NavigationStack { ArcadeView(kid: kid) }
                    .tabItem { Label("Arcade", systemImage: "gamecontroller") }
                    .tag(Tab.arcade)
            }
        }
    }
}

/// "Not Sam?" — hand the device to someone else (the web's nav button).
private struct NotMeButton: View {
    let kid: API.HouseholdDetail.Kid
    @Environment(AppState.self) private var state
    var body: some View {
        Button("Not \(kid.name)?") { state.switchKid() }
            .font(.ds(DS.FontSize.sm, .bold))
            .foregroundStyle(DS.Color.onPrimary)
            .padding(.horizontal, DS.Space.s4)
            .frame(minHeight: 36)
            .background(DS.Color.primary, in: Capsule())
    }
}

struct KidStatsView: View {
    let detail: API.HouseholdDetail
    let kid: API.HouseholdDetail.Kid
    /// Switches tab, like the web's links to /kid/tasks and /kid/arcade.
    var open: (KidTabs.Tab) -> Void = { _ in }
    @Environment(AppState.self) private var state

    struct Data {
        let balance: Int
        let streaks: API.KidStreaks
        let goal: API.Goal?
        let tickets: Int?
    }

    var body: some View {
        LoadedScreen(title: "Stats", load: load) { data, _ in
            Card {
                HStack(spacing: DS.Space.s4) {
                    Avatar(name: kid.name, size: 64)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Hi \(kid.name)!").font(.ds(DS.FontSize.xxl, .bold))
                        Text.muted("\(data.balance.formatted()) points")
                    }
                }
            }
            Columns(ratio: 0.5) {
                if let streak = data.streaks.streaks.first {
                    streakCard(streak)
                }
            } trailing: {
                if let goal = data.goal { goalCard(goal) }
                if let tickets = data.tickets {
                    Button {
                        open(.arcade)
                    } label: {
                        Card {
                            HStack {
                                Text("Arcade tickets").font(.ds(DS.FontSize.md, .bold))
                                Spacer()
                                Chip("\(tickets)")
                            }
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .toolbar { ToolbarItem(placement: .topBarTrailing) { NotMeButton(kid: kid) } }
    }

    private func streakCard(_ streak: API.KidStreak) -> some View {
        Card {
            CardTitle("This month's streak") { Chip("\(streak.run.length) days") }
            Text.muted(streak.name)
            Placeholder(label: "Month calendar (done, missed, rest days; reward days ringed)", height: 160)
                .padding(.vertical, DS.Space.s3)
            if detail.plan.features.streakRewards {
                Text("\(streak.fourInARow.rewardsSoFar) of 4 rewards in a row · next reward in \(streak.nextReward.daysToGo) day\(streak.nextReward.daysToGo == 1 ? "" : "s")")
                    .font(.ds(DS.FontSize.sm))
            }
            if !streak.run.todayDone && !streak.run.restDay {
                Button("\(streak.run.todayToGo) task\(streak.run.todayToGo == 1 ? "" : "s") left today") {
                    open(.tasks)
                }
                .buttonStyle(.ds(full: true))
                .padding(.top, DS.Space.s3)
            }
        }
    }

    private func goalCard(_ goal: API.Goal) -> some View {
        Card {
            VStack(spacing: DS.Space.s3) {
                ZStack {
                    Circle().strokeBorder(DS.Color.line, lineWidth: 16)
                    VStack(spacing: 0) {
                        Text("\(goal.points)").font(.ds(DS.FontSize.xxxl, .bold).monospacedDigit())
                        Text.muted("points", size: DS.FontSize.xs)
                    }
                }
                .frame(width: 176, height: 176)
                .accessibilityHidden(true)
                Text("\(goal.percent)% towards \(goal.name)").font(.ds(DS.FontSize.md, .bold)).multilineTextAlignment(.center)
                ProgressBar(value: goal.points, max: goal.targetPoints, label: "\(goal.name): \(goal.percent)%")
                if let next = goal.next {
                    Text.muted("Next: \(next.milestone.name) — \(next.pointsToGo) to go").multilineTextAlignment(.center)
                }
            }
            .frame(maxWidth: .infinity)
        }
    }

    private func load() async throws -> Data {
        guard let api = state.api else { throw APIError.unreachable }
        async let streaks = api.getKidStreaks(kidId: kid.id)
        async let goals = api.listGoals(kidId: kid.id)
        async let household = api.getHousehold(householdId: detail.household.id)
        let tickets = detail.plan.features.games ? try await api.getTickets(kidId: kid.id).tickets : nil
        let balance = try await household.kids.first { $0.id == kid.id }?.balance ?? kid.balance
        return try await Data(balance: balance, streaks: streaks, goal: goals.first, tickets: tickets)
    }
}

struct KidTasksView: View {
    let detail: API.HouseholdDetail
    let kid: API.HouseholdDetail.Kid
    @Environment(AppState.self) private var state
    @State private var proposal = ""

    struct Data {
        let today: API.KidToday
        let streakOf: [String: String]
    }

    var body: some View {
        LoadedScreen(title: "Today's tasks", load: load) { data, reload in
            let tasks = data.today.tasks
            let done = tasks.filter { $0.state != .open }.count
            Columns(ratio: 0.58) {
                Text(tasks.isEmpty ? "No tasks yet — ask a grown-up to add some!"
                     : done == tasks.count ? "All done — nice work!" : "\(done) of \(tasks.count) done")
                    .font(.ds(DS.FontSize.md, .bold))
                ForEach(tasks, id: \.task.id) { t in
                    taskCard(t, streak: data.streakOf[t.task.id], reload: reload)
                }
            } trailing: {
                Card {
                    CardTitle("Did something extra?")
                    Text.muted("Tell a grown-up what you did — they'll decide the points.").padding(.bottom, DS.Space.s3)
                    Field(label: "What did you do?", text: $proposal)
                    ActionButton(title: "Send", busy: "Sending…", full: true) {
                        let p = proposal.trimmingCharacters(in: .whitespaces)
                        if p.isEmpty { throw AuthError(message: "What did you do?") }
                        _ = try await state.api?.markDone(kidId: kid.id, .init(proposal: p))
                        proposal = ""
                        await reload()
                    }
                    .padding(.top, DS.Space.s3)
                    if !data.today.suggestions.isEmpty {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Waiting on a grown-up").font(.ds(DS.FontSize.sm, .bold)).foregroundStyle(DS.Color.textMuted)
                            ForEach(data.today.suggestions) { s in Text(s.name) }
                        }
                        .padding(.top, DS.Space.s4)
                    }
                }
            }
        }
        .toolbar { ToolbarItem(placement: .topBarTrailing) { NotMeButton(kid: kid) } }
    }

    private func taskCard(_ t: API.TodayTask, streak: String?, reload: @escaping () async -> Void) -> some View {
        Card(outlined: streak != nil) {
            Text(t.task.name).font(.ds(DS.FontSize.lg, .bold))
            if let d = t.task.description, !d.isEmpty { Text.muted(d) }
            HStack(alignment: .center, spacing: DS.Space.s3) {
                HStack(spacing: 6) {
                    if let streak { Chip("Streak: \(streak)", tone: .strong) }
                    Chip(t.task.frequency.label)
                    Chip("+\(t.task.points)")
                }
                Spacer(minLength: 0)
                switch t.state {
                case .open:
                    ActionButton(title: "Done") {
                        _ = try await state.api?.markDone(kidId: kid.id, .init(taskId: t.task.id))
                        await reload()
                    }
                case .pending:
                    ActionButton(title: "Waiting for OK", variant: .secondary) {
                        if let id = t.completionId { _ = try await state.api?.cancelCompletion(completionId: id) }
                        await reload()
                    }
                case .approved:
                    HStack(spacing: DS.Space.s2) {
                        ActionButton(title: "Recall", variant: .quiet, size: .sm) {
                            if let id = t.completionId { _ = try await state.api?.recall(completionId: id) }
                            await reload()
                        }
                        Text("Approved!")
                            .font(.ds(DS.FontSize.md, .medium))
                            .foregroundStyle(DS.Color.success)
                            .padding(.horizontal, DS.Space.s4)
                            .padding(.vertical, DS.Space.s2)
                            .background(DS.Color.successSoft, in: Capsule())
                    }
                }
            }
            .padding(.top, DS.Space.s3)
        }
    }

    private func load() async throws -> Data {
        guard let api = state.api else { throw APIError.unreachable }
        async let today = api.kidToday(kidId: kid.id)
        async let streaks = api.listStreaks(householdId: detail.household.id)
        var streakOf: [String: String] = [:]
        for s in try await streaks where s.active {
            for t in s.taskIds { streakOf[t] = s.name }
        }
        return try await Data(today: today, streakOf: streakOf)
    }
}

/// Plus only. The games are rebuilt from scratch, on web first (docs/overhaul/PLAN.md).
struct ArcadeView: View {
    let kid: API.HouseholdDetail.Kid
    @Environment(AppState.self) private var state

    var body: some View {
        LoadedScreen(title: "Arcade", load: { try await state.api?.getTickets(kidId: kid.id).tickets ?? 0 }) { tickets, _ in
            Columns(ratio: 0.5) {
                Card {
                    CardTitle("Arcade tickets: \(tickets)")
                    Text.muted("Every streak reward gives you a ticket. Each ticket is one play.")
                }
            } trailing: {
                Card(muted: true) {
                    Text.muted("The games are on their way.")
                }
            }
        }
        .toolbar { ToolbarItem(placement: .topBarTrailing) { NotMeButton(kid: kid) } }
    }
}
