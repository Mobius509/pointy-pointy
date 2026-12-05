# Pointy Points — ground rules

The rules every change follows, for people and for Claude. Add to the list
as they come up; keep each one short, with what it means in practice.

## 1. Web and iOS stay in sync

The web app (`src/`) and the iOS app (`ios/`) are one product. A feature,
fix, rule or piece of copy that changes on one should change on the other.

- **Plan both.** When a change touches what a kid or parent sees or can do,
  say how it lands on web *and* iOS before building — and build both, or
  note the iOS follow-up explicitly.
- **Shared logic lives on the server.** Game rules, points, streaks, tickets
  and permissions are decided in server code / API routes both apps call,
  not re-implemented per platform.
- **Deviations are called out and verified.** If one platform needs to
  differ (a platform limitation, a native pattern like iOS confirmation
  dialogs vs. our web Dialog, a feature not ported yet), say so up front,
  explain why, and get a yes before going ahead. Record agreed deviations
  below.
- **Check both before calling it done.** Verify the change on web and in the
  iOS simulator (or say plainly what wasn't checked).

### Agreed deviations

- **Celebrations and mini games on iOS run the web versions** (2026-10-02) —
  live app only. The live iOS app shows the web celebration
  (`/h/<slug>/celebrate`) and arcade (`/h/<slug>/arcade`) in a signed-in web
  view (`WebPlayView`, via `/api/v2/kid/web-session`).
- **The overhaul is fully native on iOS** (2026-12-04). No web views:
  screens, celebrations and games are all SwiftUI. Features are built and
  settled on web first, then brought over to iOS; until a feature is ported,
  say so plainly as the iOS follow-up.
- **iOS navigation is the native tab bar** (2026-12-05). Web uses the
  floating top bar (hamburger on phones); iOS uses a SwiftUI `TabView` with
  the same sections in the same order (parent: Review, Tasks, Goal,
  Activity, Settings; kid: Stats, Tasks, Arcade). Two-column web layouts
  become two columns on iPad and one on iPhone.

## 2. Live and in-progress work stay on separate branches

- **`main` is the live site** — pushing it deploys. It only gets finished,
  verified work, with a go-ahead.
- **Big in-progress work gets its own branch** (the public-release rebuild:
  `overhaul`, plan in `docs/overhaul/PLAN.md`), so it never rides along with
  a live fix.
- **A fix for the live site** branches from `main`, ships to `main`, then
  `main` is merged into the in-progress branch so nothing drifts.
