// Generated from docs/api/openapi.json by src/server/api/swift.ts.
// Don't edit — run `npm run api:spec`.

import Foundation

enum API {}

extension API {
    struct Celebration: Codable, Hashable, Sendable {
        /// Which one to play, e.g. confetti
        var celebration: String
        /// Points earned since the last celebration
        var points: Int
        /// What they were for (latest first, up to 5)
        var items: [Item]
        /// Pass back to markCelebrated once it's played
        var through: String
        struct Item: Codable, Hashable, Sendable {
            var label: String
            var amount: Int
        }
    }

    struct Code: Codable, Hashable, Sendable {
        var code: String
        var expiresAt: String
    }

    struct Completion: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var kidId: String
        var taskId: String?
        var kind: Kind
        var name: String
        var points: Int?
        var periodKey: String?
        /// YYYY-MM-DD, in the family's timezone
        var completedOn: String
        var status: Status
        var note: String?
        /// ISO 8601 date-time
        var createdAt: String
        /// ISO 8601 date-time
        var decidedAt: String?
        enum Kind: String, Codable, Hashable, Sendable, CaseIterable {
            case task
            case proposal
        }
        enum Status: String, Codable, Hashable, Sendable, CaseIterable {
            case pending
            case approved
            case denied
            case undone
        }
    }

    struct Device: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var name: String?
        var platform: Platform
        /// ISO 8601 date-time
        var lastSeenAt: String?
        var revoked: Bool
        /// ISO 8601 date-time
        var createdAt: String
        enum Platform: String, Codable, Hashable, Sendable, CaseIterable {
            case ios
            case web
        }
    }

    struct Game: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var name: String
        var blurb: String
    }

    struct Goal: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var kidId: String
        var name: String
        var emoji: String?
        var targetPoints: Int
        var status: Status
        /// ISO 8601 date-time
        var startedAt: String
        /// ISO 8601 date-time
        var endedAt: String?
        /// Earned while the goal ran
        var points: Int
        var percent: Int
        /// Without Plus: still listed for parents (inactive), empty for kids
        var milestones: [API.Milestone]
        /// false: the family isn't on Plus — milestones are kept but paused
        var milestonesActive: Bool
        var next: Next?
        enum Status: String, Codable, Hashable, Sendable, CaseIterable {
            case active
            case redeemed
            case cancelled
        }
        struct Next: Codable, Hashable, Sendable {
            var milestone: API.Milestone
            var pointsToGo: Int
        }
    }

    struct Household: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var slug: String
        var name: String
        var timezone: String
    }

    struct HouseholdDetail: Codable, Hashable, Sendable {
        var household: API.Household
        var kids: [Kid]
        var plan: API.Plan
        struct Kid: Codable, Hashable, Sendable, Identifiable {
            var id: String
            var householdId: String
            var name: String
            var avatar: String
            var hue: Int?
            var initials: String?
            /// HH:MM:SS, the family's timezone
            var reminderTime: String?
            var sortOrder: Int
            var archived: Bool
            var balance: Int
            var hasPin: Bool
        }
    }

    struct Kid: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var householdId: String
        var name: String
        var avatar: String
        var hue: Int?
        var initials: String?
        /// HH:MM:SS, the family's timezone
        var reminderTime: String?
        var sortOrder: Int
        var archived: Bool
    }

    struct KidStreak: Codable, Hashable, Sendable {
        var streakId: String
        var name: String
        var daysRequired: Int
        var bonusPoints: Int
        var skipWeekends: Bool
        var run: Run
        var week: [Week]
        /// Every day of the month asked for (default: this month)
        var month: [Month]
        var nextReward: NextReward
        var fourInARow: FourInARow
        struct Run: Codable, Hashable, Sendable {
            /// Days in a row so far
            var length: Int
            var start: String?
            var todayDone: Bool
            var restDay: Bool
            /// Tasks still to do today
            var todayLeft: [String]
            var todayToGo: Int
        }
        struct Week: Codable, Hashable, Sendable {
            var day: String
            var state: State
            enum State: String, Codable, Hashable, Sendable, CaseIterable {
                case done
                case missed
                case today
                case upcoming
                case rest
            }
        }
        struct Month: Codable, Hashable, Sendable {
            var day: String
            var state: State
            /// A parent counted it
            var excused: Bool
            /// A reward was reached that day
            var reward: Bool
            /// The next reward lands here if no day is missed
            var nextReward: Bool
            enum State: String, Codable, Hashable, Sendable, CaseIterable {
                case done
                case missed
                case today
                case upcoming
                case rest
            }
        }
        struct NextReward: Codable, Hashable, Sendable {
            var at: Int
            var daysToGo: Int
        }
        struct FourInARow: Codable, Hashable, Sendable {
            var points: Int
            /// Toward the next bonus, 0–3
            var rewardsSoFar: Int
            var daysToGo: Int
        }
    }

    struct KidStreaks: Codable, Hashable, Sendable {
        var streaks: [API.KidStreak]
        var arcade: Arcade
        /// Rewards given just now
        var granted: Int
        struct Arcade: Codable, Hashable, Sendable {
            var mode: Mode
            var streakDays: Int
            var pickAt: Int
            enum Mode: String, Codable, Hashable, Sendable, CaseIterable {
                case locked
                case random
                case pick
            }
        }
    }

    struct KidToday: Codable, Hashable, Sendable {
        var today: String
        var tasks: [API.TodayTask]
        var suggestions: [Suggestion]
        struct Suggestion: Codable, Hashable, Sendable, Identifiable {
            var id: String
            var name: String
        }
    }

    struct Me: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var kind: Kind
        var displayName: String?
        /// Has accepted the Terms (parent or guardian, 18+). False after a first Google / Apple sign-in: ask before starting a family.
        var termsAccepted: Bool
        var households: [Household]
        enum Kind: String, Codable, Hashable, Sendable, CaseIterable {
            case parent
            case device
        }
        struct Household: Codable, Hashable, Sendable, Identifiable {
            var id: String
            var slug: String
            var name: String
            var timezone: String
            var role: Role
            enum Role: String, Codable, Hashable, Sendable, CaseIterable {
                case owner
                case parent
                case device
            }
        }
    }

    struct Member: Codable, Hashable, Sendable {
        var userId: String
        var name: String?
        var role: Role
        var you: Bool
        enum Role: String, Codable, Hashable, Sendable, CaseIterable {
            case owner
            case parent
        }
    }

    struct Milestone: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var name: String
        var emoji: String?
        var points: Int
    }

    struct Ok: Codable, Hashable, Sendable {
        var ok: Bool
    }

    struct Pairing: Codable, Hashable, Sendable {
        var device: API.Device
        var household: API.Household
    }

    struct Plan: Codable, Hashable, Sendable {
        /// In effect now
        var plan: Plan
        var status: String
        /// ISO 8601 date-time
        var renewsOrEndsAt: String?
        var features: Features
        enum Plan: String, Codable, Hashable, Sendable, CaseIterable {
            case free
            case plus
        }
        struct Features: Codable, Hashable, Sendable {
            var maxKids: Int
            var maxActiveGoalsPerKid: Int
            var milestones: Bool
            /// The arcade
            var games: Bool
            var allCelebrations: Bool
            var streakRewards: Bool
            var reminders: Bool
            var themes: Bool
        }
    }

    struct Play: Codable, Hashable, Sendable {
        var ticketId: String
        var game: String
        var ticketsLeft: Int
    }

    struct PointEntry: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var kidId: String
        var amount: Int
        var kind: Kind
        var label: String
        var note: String?
        var completionId: String?
        var reversesId: String?
        /// ISO 8601 date-time
        var createdAt: String
        enum Kind: String, Codable, Hashable, Sendable, CaseIterable {
            case task
            case proposal
            case bonus
            case streakReward = "streak_reward"
            case adjustment
            case reversal
        }
    }

    struct PointsPage: Codable, Hashable, Sendable {
        var balance: Int
        var entries: [API.PointEntry]
    }

    struct Score: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var game: String
        var score: Int
        var kidId: String?
        var initials: String?
        var createdAt: String
    }

    struct Streak: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var name: String
        var daysRequired: Int
        var bonusPoints: Int
        /// Extra points for 4 rewards in a row
        var fourInARowPoints: Int
        /// null: every task in it
        var tasksNeeded: Int?
        var skipWeekends: Bool
        var active: Bool
        var taskIds: [String]
    }

    struct Task: Codable, Hashable, Sendable, Identifiable {
        var id: String
        var name: String
        var description: String?
        var points: Int
        var frequency: Frequency
        var sortOrder: Int
        var active: Bool
        /// Who it's for; empty means every kid
        var kidIds: [String]
        enum Frequency: String, Codable, Hashable, Sendable, CaseIterable {
            case daily
            case weekly
            case biweekly
            case monthly
            case yearly
        }
    }

    struct Tickets: Codable, Hashable, Sendable {
        var tickets: Int
    }

    struct TodayTask: Codable, Hashable, Sendable {
        var task: API.Task
        /// This period: not done, waiting for a parent, approved
        var state: State
        var completionId: String?
        enum State: String, Codable, Hashable, Sendable, CaseIterable {
            case `open`
            case pending
            case approved
        }
    }

    /// An empty JSON object (`{}`).
    struct Empty: Codable, Hashable, Sendable {}

    enum ErrorCode: String, Codable, Hashable, Sendable, CaseIterable {
        case unauthenticated
        case forbidden
        case notFound = "not_found"
        case conflict
        case invalid
        case rateLimited = "rate_limited"
        case upgradeRequired = "upgrade_required"
        case `internal`
    }

    struct UpdateMeBody: Codable, Hashable, Sendable {
        var displayName: String
    }

    struct UpdateMeResult: Codable, Hashable, Sendable {
        var displayName: String
    }

    struct CreateHouseholdBody: Codable, Hashable, Sendable {
        var name: String
        var timezone: String
        /// Needed when Me.termsAccepted is false (first Google / Apple sign-in).
        var acceptTerms: Bool?
    }

    struct UpdateHouseholdBody: Codable, Hashable, Sendable {
        var name: String?
        var timezone: String?
    }

    struct RemoveMemberResult: Codable, Hashable, Sendable {
        var ok: Bool
    }

    struct AddKidBody: Codable, Hashable, Sendable {
        var name: String
        var avatar: String?
        var hue: Int?
        var initials: String?
        var reminderTime: String?
        var sortOrder: Int?
    }

    struct UpdateKidBody: Codable, Hashable, Sendable {
        var name: String?
        var avatar: String?
        var hue: Int?
        var initials: String?
        var reminderTime: String?
        var sortOrder: Int?
        var archived: Bool?
    }

    struct SetPinBody: Codable, Hashable, Sendable {
        var pin: String?
    }

    struct VerifyPinBody: Codable, Hashable, Sendable {
        var pin: String
    }

    struct VerifyPinResult: Codable, Hashable, Sendable {
        var ok: Bool
    }

    struct AddTaskBody: Codable, Hashable, Sendable {
        var name: String
        var description: String?
        var points: Int
        var frequency: Frequency?
        var sortOrder: Int?
        var active: Bool?
        /// Who it's for; empty means every kid
        var kidIds: [String]?
        enum Frequency: String, Codable, Hashable, Sendable, CaseIterable {
            case daily
            case weekly
            case biweekly
            case monthly
            case yearly
        }
    }

    struct UpdateTaskBody: Codable, Hashable, Sendable {
        var name: String?
        var description: String?
        var points: Int?
        var frequency: Frequency?
        var sortOrder: Int?
        var active: Bool?
        /// Who it's for; empty means every kid
        var kidIds: [String]?
        enum Frequency: String, Codable, Hashable, Sendable, CaseIterable {
            case daily
            case weekly
            case biweekly
            case monthly
            case yearly
        }
    }

    enum ListCompletionsStatus: String, Codable, Hashable, Sendable, CaseIterable {
        case pending
        case approved
        case denied
        case undone
    }

    struct MarkDoneBody: Codable, Hashable, Sendable {
        var taskId: String?
        /// What the kid did
        var proposal: String?
    }

    struct ApproveBody: Codable, Hashable, Sendable {
        var points: Int?
    }

    struct ApproveAllBody: Codable, Hashable, Sendable {
        var proposalPoints: [String: Int]?
    }

    struct ApproveAllResult: Codable, Hashable, Sendable {
        var approved: Int
    }

    struct AwardBonusBody: Codable, Hashable, Sendable {
        var points: Int
        var label: String
        var note: String?
    }

    enum ListGoalsStatus: String, Codable, Hashable, Sendable, CaseIterable {
        case active
        case all
    }

    struct AddGoalBody: Codable, Hashable, Sendable {
        var name: String
        var emoji: String?
        var targetPoints: Int
        var milestones: [Milestone]?
        struct Milestone: Codable, Hashable, Sendable {
            var name: String
            var emoji: String?
            var points: Int
        }
    }

    struct UpdateGoalBody: Codable, Hashable, Sendable {
        var name: String?
        var emoji: String?
        var targetPoints: Int?
        var cancelled: Bool?
    }

    struct AddMilestoneBody: Codable, Hashable, Sendable {
        var name: String
        var emoji: String?
        var points: Int
    }

    struct UpdateMilestoneBody: Codable, Hashable, Sendable {
        var name: String?
        var emoji: String?
        var points: Int?
    }

    struct AddStreakBody: Codable, Hashable, Sendable {
        var name: String
        /// A reward every this many days in a row
        var daysRequired: Int
        var bonusPoints: Int?
        /// Extra points for 4 rewards in a row
        var fourInARowPoints: Int?
        /// null: every task in it
        var tasksNeeded: Int?
        var skipWeekends: Bool?
        var active: Bool?
        var taskIds: [String]
    }

    struct UpdateStreakBody: Codable, Hashable, Sendable {
        var name: String?
        /// A reward every this many days in a row
        var daysRequired: Int?
        var bonusPoints: Int?
        /// Extra points for 4 rewards in a row
        var fourInARowPoints: Int?
        /// null: every task in it
        var tasksNeeded: Int?
        var skipWeekends: Bool?
        var active: Bool?
        var taskIds: [String]?
    }

    struct PairDeviceBody: Codable, Hashable, Sendable {
        var code: String
        var platform: Platform
        var name: String?
        enum Platform: String, Codable, Hashable, Sendable, CaseIterable {
            case ios
            case web
        }
    }

    struct UpdateDeviceBody: Codable, Hashable, Sendable {
        var name: String?
        var revoked: Bool?
    }

    struct AcceptInviteBody: Codable, Hashable, Sendable {
        var code: String
        /// Needed when Me.termsAccepted is false (first Google / Apple sign-in).
        var acceptTerms: Bool?
    }

    struct PlayBody: Codable, Hashable, Sendable {
        /// Game id, e.g. worm
        var game: String?
    }

    struct PostScoreBody: Codable, Hashable, Sendable {
        var score: Int
        /// On a kid's device: whose score
        var kidId: String?
        /// On a kid's device: the ticket spent on this game (one score per ticket)
        var ticketId: String?
        var initials: String?
    }

    struct RegisterPushBody: Codable, Hashable, Sendable {
        var platform: Platform
        /// Web: the PushSubscription endpoint. iOS: the APNs device token.
        var endpoint: String
        /// Web push keys
        var keys: Keys?
        /// On a kid's device: whose reminders
        var kidId: String?
        enum Platform: String, Codable, Hashable, Sendable, CaseIterable {
            case web
            case ios
        }
        /// Web push keys
        struct Keys: Codable, Hashable, Sendable {
            var p256dh: String
            var auth: String
        }
    }

    struct UnregisterPushBody: Codable, Hashable, Sendable {
        var endpoint: String
    }

    struct TestReminderResult: Codable, Hashable, Sendable {
        /// Devices it reached
        var delivered: Int
    }

    struct MarkCelebratedBody: Codable, Hashable, Sendable {
        /// From getCelebration
        var through: String
    }
}

extension APIClient {
    /// Who's signed in, and their families (a kid device: the one it's paired to)
    func getMe() async throws -> API.Me {
        try await send("GET", "/api/v1/me")
    }

    /// Change your name (shown to the family's other parents)
    func updateMe(_ body: API.UpdateMeBody) async throws -> API.UpdateMeResult {
        try await send("PATCH", "/api/v1/me", body: body)
    }

    /// Start a family (you become its owner)
    func createHousehold(_ body: API.CreateHouseholdBody) async throws -> API.Household {
        try await send("POST", "/api/v1/households", body: body)
    }

    /// A family: its kids (with balances) and plan
    func getHousehold(householdId: String) async throws -> API.HouseholdDetail {
        try await send("GET", "/api/v1/households/\(householdId)")
    }

    /// Rename the family or change its timezone
    func updateHousehold(householdId: String, _ body: API.UpdateHouseholdBody = .init()) async throws -> API.Household {
        try await send("PATCH", "/api/v1/households/\(householdId)", body: body)
    }

    /// The family's parents
    func listMembers(householdId: String) async throws -> [API.Member] {
        try await send("GET", "/api/v1/households/\(householdId)/members")
    }

    /// Remove a parent from the family (the owner can remove others; anyone but the owner can leave)
    func removeMember(householdId: String, userId: String) async throws -> API.RemoveMemberResult {
        try await send("DELETE", "/api/v1/households/\(householdId)/members/\(userId)")
    }

    /// Add a kid (first name and avatar only)
    func addKid(householdId: String, _ body: API.AddKidBody) async throws -> API.Kid {
        try await send("POST", "/api/v1/households/\(householdId)/kids", body: body)
    }

    /// Change a kid's name, avatar, colour, initials or reminder
    func updateKid(kidId: String, _ body: API.UpdateKidBody = .init()) async throws -> API.Kid {
        try await send("PATCH", "/api/v1/kids/\(kidId)", body: body)
    }

    /// Remove a kid and all their history
    func removeKid(kidId: String) async throws -> API.Ok {
        try await send("DELETE", "/api/v1/kids/\(kidId)")
    }

    /// Set a kid's PIN (4–8 digits), or clear it with null
    func setPin(kidId: String, _ body: API.SetPinBody) async throws -> API.Ok {
        try await send("PUT", "/api/v1/kids/\(kidId)/pin", body: body)
    }

    /// Check a kid's PIN on a shared device (five wrong tries lock it for five minutes)
    func verifyPin(kidId: String, _ body: API.VerifyPinBody) async throws -> API.VerifyPinResult {
        try await send("POST", "/api/v1/kids/\(kidId)/pin/verify", body: body)
    }

    /// The family's tasks, in order
    func listTasks(householdId: String) async throws -> [API.Task] {
        try await send("GET", "/api/v1/households/\(householdId)/tasks")
    }

    /// Add a task
    func addTask(householdId: String, _ body: API.AddTaskBody) async throws -> API.Task {
        try await send("POST", "/api/v1/households/\(householdId)/tasks", body: body)
    }

    /// Change a task (a done task keeps the points it had when done)
    func updateTask(taskId: String, _ body: API.UpdateTaskBody = .init()) async throws -> API.Task {
        try await send("PATCH", "/api/v1/tasks/\(taskId)", body: body)
    }

    /// Delete a task (points already earned stay)
    func removeTask(taskId: String) async throws -> API.Ok {
        try await send("DELETE", "/api/v1/tasks/\(taskId)")
    }

    /// A kid's tasks for now, each with where it stands this period, and their suggestions waiting
    func kidToday(kidId: String) async throws -> API.KidToday {
        try await send("GET", "/api/v1/kids/\(kidId)/today")
    }

    /// Tasks marked done and suggestions — by default, what's waiting for a parent
    func listCompletions(householdId: String, status: API.ListCompletionsStatus? = nil, kidId: String? = nil, since: String? = nil, limit: Int? = nil) async throws -> [API.Completion] {
        try await send("GET", "/api/v1/households/\(householdId)/completions", query: [("status", status?.rawValue), ("kidId", kidId), ("since", since), ("limit", limit.map { String($0) })])
    }

    /// A kid marks a task done, or suggests something extra — it waits for a parent
    func markDone(kidId: String, _ body: API.MarkDoneBody = .init()) async throws -> API.Completion {
        try await send("POST", "/api/v1/kids/\(kidId)/completions", body: body)
    }

    /// Take back something still waiting for a parent
    func cancelCompletion(completionId: String) async throws -> API.Ok {
        try await send("DELETE", "/api/v1/completions/\(completionId)")
    }

    /// Approve: the kid gets the points (a suggestion needs points)
    func approve(completionId: String, _ body: API.ApproveBody = .init()) async throws -> API.PointEntry {
        try await send("POST", "/api/v1/completions/\(completionId)/approve", body: body)
    }

    /// Deny: no points; the kid can try the task again
    func deny(completionId: String) async throws -> API.Completion {
        try await send("POST", "/api/v1/completions/\(completionId)/deny", body: API.Empty())
    }

    /// Approve everything a kid has waiting (suggestions only if given points)
    func approveAll(kidId: String, _ body: API.ApproveAllBody = .init()) async throws -> API.ApproveAllResult {
        try await send("POST", "/api/v1/kids/\(kidId)/approve-all", body: body)
    }

    /// Take back an approved task (a kid: this period's only); its points come off
    func recall(completionId: String) async throws -> API.Completion {
        try await send("POST", "/api/v1/completions/\(completionId)/recall", body: API.Empty())
    }

    /// A kid's points history (newest first) and balance
    func listPoints(kidId: String, limit: Int? = nil, before: String? = nil) async throws -> API.PointsPage {
        try await send("GET", "/api/v1/kids/\(kidId)/points", query: [("limit", limit.map { String($0) }), ("before", before)])
    }

    /// Give a kid bonus points
    func awardBonus(kidId: String, _ body: API.AwardBonusBody) async throws -> API.PointEntry {
        try await send("POST", "/api/v1/kids/\(kidId)/bonus", body: body)
    }

    /// Undo points (a bonus or an approval); a task can then be done again
    func undoPoints(entryId: String) async throws -> API.PointEntry {
        try await send("POST", "/api/v1/points/\(entryId)/undo", body: API.Empty())
    }

    /// A kid's goals with progress (active by default)
    func listGoals(kidId: String, status: API.ListGoalsStatus? = nil) async throws -> [API.Goal] {
        try await send("GET", "/api/v1/kids/\(kidId)/goals", query: [("status", status?.rawValue)])
    }

    /// Start a goal for a kid (points count from now)
    func addGoal(kidId: String, _ body: API.AddGoalBody) async throws -> API.Goal {
        try await send("POST", "/api/v1/kids/\(kidId)/goals", body: body)
    }

    /// Rename a goal, change its target, or cancel it
    func updateGoal(goalId: String, _ body: API.UpdateGoalBody = .init()) async throws -> API.Goal {
        try await send("PATCH", "/api/v1/goals/\(goalId)", body: body)
    }

    /// Mark a goal as reached and handed over
    func redeemGoal(goalId: String) async throws -> API.Goal {
        try await send("POST", "/api/v1/goals/\(goalId)/redeem", body: API.Empty())
    }

    /// Add a milestone on the way to a goal (Plus)
    func addMilestone(goalId: String, _ body: API.AddMilestoneBody) async throws -> API.Milestone {
        try await send("POST", "/api/v1/goals/\(goalId)/milestones", body: body)
    }

    /// Change a milestone (Plus)
    func updateMilestone(milestoneId: String, _ body: API.UpdateMilestoneBody = .init()) async throws -> API.Milestone {
        try await send("PATCH", "/api/v1/milestones/\(milestoneId)", body: body)
    }

    /// Remove a milestone (works on any plan)
    func removeMilestone(milestoneId: String) async throws -> API.Ok {
        try await send("DELETE", "/api/v1/milestones/\(milestoneId)")
    }

    /// The family's streaks (the rules, not anyone's progress)
    func listStreaks(householdId: String) async throws -> [API.Streak] {
        try await send("GET", "/api/v1/households/\(householdId)/streaks")
    }

    /// Add a streak: tasks to do every day for a reward
    func addStreak(householdId: String, _ body: API.AddStreakBody) async throws -> API.Streak {
        try await send("POST", "/api/v1/households/\(householdId)/streaks", body: body)
    }

    /// Change a streak (its rules or tasks)
    func updateStreak(streakId: String, _ body: API.UpdateStreakBody = .init()) async throws -> API.Streak {
        try await send("PATCH", "/api/v1/streaks/\(streakId)", body: body)
    }

    /// Remove a streak (rewards already given stay)
    func removeStreak(streakId: String) async throws -> API.Ok {
        try await send("DELETE", "/api/v1/streaks/\(streakId)")
    }

    /// A kid's streaks: days in a row, this week, a month calendar, the next reward — and the arcade
    func getKidStreaks(kidId: String, month: String? = nil) async throws -> API.KidStreaks {
        try await send("GET", "/api/v1/kids/\(kidId)/streaks", query: [("month", month)])
    }

    /// Count a day for a kid's streak (sick, away…) so it doesn't break
    func excuseDay(streakId: String, kidId: String, day: String) async throws -> API.Ok {
        try await send("PUT", "/api/v1/streaks/\(streakId)/kids/\(kidId)/excused/\(day)", body: API.Empty())
    }

    /// Stop counting an excused day
    func unexcuseDay(streakId: String, kidId: String, day: String) async throws -> API.Ok {
        try await send("DELETE", "/api/v1/streaks/\(streakId)/kids/\(kidId)/excused/\(day)")
    }

    /// Make a code to pair a kid's device (good for 15 minutes)
    func createPairingCode(householdId: String) async throws -> API.Code {
        try await send("POST", "/api/v1/households/\(householdId)/pairing-codes", body: API.Empty())
    }

    /// On a kid's device: enter the parent's code to join the family
    func pairDevice(_ body: API.PairDeviceBody) async throws -> API.Pairing {
        try await send("POST", "/api/v1/devices/pair", body: body)
    }

    /// Kids' devices paired to the family
    func listDevices(householdId: String) async throws -> [API.Device] {
        try await send("GET", "/api/v1/households/\(householdId)/devices")
    }

    /// Rename a device, or unpair it (it loses access at once)
    func updateDevice(deviceId: String, _ body: API.UpdateDeviceBody = .init()) async throws -> API.Device {
        try await send("PATCH", "/api/v1/devices/\(deviceId)", body: body)
    }

    /// Forget a device
    func removeDevice(deviceId: String) async throws -> API.Ok {
        try await send("DELETE", "/api/v1/devices/\(deviceId)")
    }

    /// Invite another parent: a code good for 7 days
    func createInvite(householdId: String) async throws -> API.Code {
        try await send("POST", "/api/v1/households/\(householdId)/invites", body: API.Empty())
    }

    /// Join a family with an invite code
    func acceptInvite(_ body: API.AcceptInviteBody) async throws -> API.Household {
        try await send("POST", "/api/v1/invites/accept", body: body)
    }

    /// How many arcade tickets a kid has to spend
    func getTickets(kidId: String) async throws -> API.Tickets {
        try await send("GET", "/api/v1/kids/\(kidId)/tickets")
    }

    /// The arcade's games
    func listGames() async throws -> [API.Game] {
        try await send("GET", "/api/v1/games")
    }

    /// Spend a ticket on a game (Plus). With a streak going the arcade picks the game; after two weeks in a row the kid's pick (game) is used.
    func play(kidId: String, _ body: API.PlayBody = .init()) async throws -> API.Play {
        try await send("POST", "/api/v1/kids/\(kidId)/play", body: body)
    }

    /// The family's high scores in a game
    func topScores(householdId: String, game: String, limit: Int? = nil) async throws -> [API.Score] {
        try await send("GET", "/api/v1/households/\(householdId)/games/\(game)/scores", query: [("limit", limit.map { String($0) })])
    }

    /// Record a score (a kid's from their device, or a parent's own)
    func postScore(householdId: String, game: String, _ body: API.PostScoreBody) async throws -> API.Score {
        try await send("POST", "/api/v1/households/\(householdId)/games/\(game)/scores", body: body)
    }

    /// Turn on notifications for this browser or phone. A parent gets told when a kid marks something done; a kid device (with kidId) gets that kid's daily reminder.
    func registerPush(householdId: String, _ body: API.RegisterPushBody) async throws -> API.Ok {
        try await send("POST", "/api/v1/households/\(householdId)/push", body: body)
    }

    /// Turn off notifications for this browser or phone
    func unregisterPush(_ body: API.UnregisterPushBody) async throws -> API.Ok {
        try await send("POST", "/api/v1/push/unregister", body: body)
    }

    /// Send a kid's reminder to their devices now, to check it works
    func testReminder(kidId: String) async throws -> API.TestReminderResult {
        try await send("POST", "/api/v1/kids/\(kidId)/reminders/test", body: API.Empty())
    }

    /// Points to celebrate since the kid last saw a celebration (null: nothing new)
    func getCelebration(kidId: String) async throws -> API.Celebration? {
        try await send("GET", "/api/v1/kids/\(kidId)/celebration")
    }

    /// The celebration has played: don't show these points again
    func markCelebrated(kidId: String, _ body: API.MarkCelebratedBody) async throws -> API.Ok {
        try await send("POST", "/api/v1/kids/\(kidId)/celebration/seen", body: body)
    }
}
