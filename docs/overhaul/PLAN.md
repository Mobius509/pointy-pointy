# Pointy Points — the overhaul (public release)

Branch: `overhaul`. The current app stays live on `main` and untouched until
cutover.

## Decisions (2026-12-04)

| | |
|---|---|
| Platforms at launch | Web + native iOS (SwiftUI), both on one shared API. Android later. |
| Business model | Free + paid plan (subscription for extras). |
| Publisher | Form and Function (the company behind OA Labs). |
| Look and feel | New — designs coming from you; built on a token-driven design system so they drop in. |
| Live app / data | Keeps running. The new app has its own clean schema; your family moves over at cutover. |

## Where we're starting from

Keep: Next.js + Supabase, server-side game rules, the celebrations and art.
The current mini games are prototypes: they're rebuilt from scratch with more
refinement, using the old ones only as reference.

Replace or fix for a public product:

- **Data access.** 32 files use the Supabase admin key (bypasses row-level
  security); every permission check is hand-written in app code. A public
  app needs the database itself to keep families apart.
- **Two generations side by side.** v1 tables, `_legacy`, the 1.0/2.0 switch;
  migrations are pasted into the dashboard by hand.
- **No safety net.** No tests, linter or CI; pushing `main` deploys.
- **Two ways in.** Web uses server actions, iOS uses `/api/v2/kid`, so the
  same rules have two entry points.
- **Public-app basics missing.** Email verification, password reset, account
  deletion, privacy policy, terms, rate limiting, error monitoring.
- **Kids' privacy.** Users are under 13: COPPA (US) and App Store Kids
  rules shape sign-up, the data we keep and what kids can see.

## Target architecture

- **One API, versioned** (`/api/v1`), typed with zod, used by web and iOS
  alike. An OpenAPI spec is generated from it, and Swift models from that.
- **Domain layer** (`src/server/domain`): plain TypeScript for points,
  approvals, streaks, tickets, goals, entitlements — no framework code,
  fully unit-tested. API routes are thin wrappers.
- **Database does security.** Row-level security on every table, keyed by
  household membership. The admin key only in a few audited server jobs
  (cron, migrations, webhooks).
- **Points as a ledger.** Append-only point entries (earned, bonus, undo,
  redeem); balances are computed, never edited.
- **Accounts.**
  - Parents: Supabase Auth — email + password with verification and
    reset, Sign in with Apple (required on iOS if any social login), Google.
  - Kids: no email, no account of their own. A parent pairs a kid's device
    (code or QR) and the kid unlocks with a PIN; short-lived kid tokens.
  - Roles: owner / parent; invites.
- **Plans.** An `entitlements` table decides what a household can use,
  checked server-side, fed from two sources:
  - iOS: Apple in-app purchases (Apple is merchant of record), bought only
    in the parent part of the app.
  - Web: Dodo (Form and Function's existing merchant of record), via its
    webhooks. Dodo has no RevenueCat integration, so we write this handler.
  A subscription bought on either works on both.
  Going back to Free never deletes anything: Plus-only things are paused.
  Milestones stay on the parent's goal, shown as inactive with a note that
  they come back with Plus (web and iOS); kids don't see them meanwhile. RevenueCat for the iOS
  side is optional (it saves StoreKit plumbing); decide in phase 7.
- **Design system.** Tokens (color, type, spacing, radius, motion) in one
  source file, generated into Tailwind and Swift. Components built on the
  tokens, so your designs change tokens and components, not pages.
- **Ops.** Migrations via Supabase CLI in git; separate staging and
  production; CI on every push (typecheck, lint, tests, build); preview
  deploys per branch; Sentry for errors; rate limits on auth and kid PINs.

## Phases

0. **Foundations** — lint/format, Vitest, Playwright, GitHub Actions CI,
   Supabase CLI + local database, a staging Supabase project for the new
   app, env validation, Sentry. *(No design needed — start here.)*
1. **Schema + security** — new tables with RLS and policy tests: users,
   households, memberships, invites, kids, devices, tasks + schedules,
   completions, point ledger, goals + milestones, streaks, tickets, games +
   scores, notifications, entitlements, audit log.
2. **Domain + API** — rules ported from today's code with tests first;
   `/api/v1` with auth for parents and paired kid devices; OpenAPI.
3. **Design system** — tokens + component library, waiting on your designs
   (placeholder tokens until then).
4. **Web app** — onboarding, parent app, kid app, settings; celebrations
   ported; mini games rebuilt from scratch.
5. **iOS app** — fully native SwiftUI, rebuilt on `/api/v1` and the shared
   tokens. Every screen, celebration and game is native — no web views.
   Each feature is built and settled on web first, then brought over.
6. **Public-release requirements** — COPPA-minded data (kids: first name +
   avatar only), parental consent at sign-up, privacy policy + terms,
   in-app account deletion and data export, accessibility (WCAG AA),
   privacy-friendly analytics, support contact, marketing site.
7. **Billing** — plans, paywall, Dodo (web) + App Store subscriptions (iOS).
8. **Migration + launch** — move existing families (yours) over with a
   tested script, private beta (TestFlight + invites), cutover.

## Free vs Plus (decided 2026-12-04, can still change)

| | Free | Plus — $7.99/month |
|---|---|---|
| Kids | 1 | up to 8 |
| Goals at a time | 1 per kid | 5 per kid |
| Goal milestones | — (paused, kept) | yes |
| Arcade (mini games) | — | all |
| Celebrations | starters | all |
| Streak rewards | streaks tracked, no rewards | points + a ticket each reward; "4 in a row" bonus points |
| Reminders, colour themes | yes | yes |

"4 in a row": four streak rewards without a break (four weeks, for a
reward every 7 days) add the streak's bonus points — points only, no
ticket — then the count starts again. Yearly price: not set yet.

## Built so far

- **Phase 0–1** — CI (typecheck, lint, unit + database tests, build), Sentry,
  env checks; the new schema with row-level security on staging.
- **Phase 2** — database functions for every rule that changes points;
  domain code in `src/server/domain` (tested); `/api/v1` in
  `src/server/api` — one file per area in `endpoints/`, each endpoint
  defined once with zod (who may call it, input, output). The spec is
  generated from them: `/api/v1/openapi.json`, checked in as
  `docs/api/openapi.json` (`npm run api:spec`; a test fails if it's stale).
  `npm run db:types` regenerates the database types after a migration.
- **The admin key** is used in one place so far: granting streak rewards
  (`src/server/services/streaks.ts`), so a family can't award its own.
  Later: billing webhooks, cron jobs, account deletion. Nothing else.
- **Phase 4 (web), so far** — parent and kid apps; sign in with Google /
  Apple; streak calendar and streak editing; Kid view; Settings (kids,
  devices, family, parents and invites, notifications, celebrations);
  push reminders (`/api/cron/kid-reminders`, needs this deployment's own
  VAPID keys); the confetti celebration; the arcade with Worm (rebuilt,
  rules in `src/games/worm/engine.ts`). iOS follow-up for all of these.
- **The admin key** is also used to send notifications
  (`src/server/services/push.ts`): reading a family's push subscriptions.
- **Still to do in the API:** rate limits (PINs are already locked after 5
  tries in the database; request limits come with Upstash in phase 6),
  push subscriptions, account deletion/export (phase 6), billing (phase 7).

## Needs you

- Your designs (phase 3 onward).
- Creating accounts when we get there: a staging Supabase project, Sentry,
  a Dodo product for Pointy Points, App Store subscriptions
  (under Form and Function's Apple developer account).
- Legal text: privacy policy and terms (I can draft; a lawyer should review
  for COPPA).
