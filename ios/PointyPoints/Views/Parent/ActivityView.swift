import SwiftUI

/// Everything that changed points, newest first, grouped by day (web: /parent/activity).
struct ActivityView: View {
    let household: API.Household
    @Environment(AppState.self) private var state

    struct Row: Identifiable {
        let entry: API.PointEntry
        let kid: String
        var id: String { entry.id }
    }

    var body: some View {
        LoadedScreen(title: "Activity", load: load) { days, _ in
            if days.isEmpty {
                Text.muted("Nothing yet — approvals and bonuses show up here.")
            }
            ForEach(days, id: \.0) { day, rows in
                Card {
                    Text(day.uppercased())
                        .font(.ds(DS.FontSize.xs, .bold))
                        .tracking(1)
                        .foregroundStyle(DS.Color.textMuted)
                        .padding(.bottom, DS.Space.s1)
                    ForEach(Array(rows.enumerated()), id: \.element.id) { i, r in
                        if i > 0 { Divider().overlay(DS.Color.line) }
                        HStack(spacing: DS.Space.s3) {
                            Avatar(name: r.kid, size: 32)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(r.entry.label).lineLimit(1)
                                Text.muted(r.kid, size: DS.FontSize.xs)
                            }
                            Spacer(minLength: 0)
                            Chip(r.entry.amount.signed, tone: r.entry.amount < 0 ? .danger : .neutral)
                        }
                        .padding(.vertical, 10)
                    }
                }
                .frame(maxWidth: 768, alignment: .leading)
            }
        }
    }

    private func load() async throws -> [(String, [Row])] {
        guard let api = state.api else { throw APIError.unreachable }
        let detail = try await api.getHousehold(householdId: household.id)
        var rows: [Row] = []
        for kid in detail.kids {
            let page = try await api.listPoints(kidId: kid.id, limit: 100)
            rows += page.entries.map { Row(entry: $0, kid: kid.name) }
        }
        rows.sort { $0.entry.createdAt > $1.entry.createdAt }
        var days: [(String, [Row])] = []
        for r in rows {
            let d = When.dayHeading(r.entry.createdAt, timezone: household.timezone)
            if days.last?.0 == d { days[days.count - 1].1.append(r) } else { days.append((d, [r])) }
        }
        return days
    }
}
