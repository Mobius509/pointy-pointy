import Foundation

// Small helpers for showing API values the way the web does.

extension API.Task.Frequency {
    /// The web's `frequencyLabel`.
    var label: String {
        switch self {
        case .daily: "Daily"
        case .weekly: "Weekly"
        case .biweekly: "Bi-weekly"
        case .monthly: "Monthly"
        case .yearly: "Yearly"
        }
    }
}

enum When {
    private static let iso: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f
    }()
    private static let isoPlain = ISO8601DateFormatter()

    /// An API timestamp ("2026-12-04T23:12:01.123+00:00").
    static func date(_ s: String) -> Date? {
        iso.date(from: s) ?? isoPlain.date(from: s)
    }

    /// "12/4/2026" (the web's toLocaleDateString()).
    static func day(_ s: String) -> String {
        date(s).map { $0.formatted(date: .numeric, time: .omitted) } ?? s
    }

    /// "6:30 PM".
    static func time(_ s: String) -> String {
        date(s).map { $0.formatted(date: .omitted, time: .shortened) } ?? s
    }

    /// "Fri, Dec 4" in the family's time zone — Activity's day headings.
    static func dayHeading(_ s: String, timezone: String) -> String {
        guard let d = date(s) else { return s }
        var style = Date.FormatStyle().weekday(.abbreviated).month(.abbreviated).day()
        style.timeZone = TimeZone(identifier: timezone) ?? .current
        return d.formatted(style)
    }
}

extension Int {
    /// "+5" / "-5".
    var signed: String { self > 0 ? "+\(self)" : "\(self)" }
}
