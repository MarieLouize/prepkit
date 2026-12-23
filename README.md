# PrepKit

**Direction under anxiety.** PrepKit tells Nigerian exam candidates exactly where the marks are, teaches the topics that actually repeat, and proves readiness through realistic practice — on cheap phones and without data.

> Independent product. Not affiliated with JAMB, WAEC or NECO.

---

## Status

**Backend wiring complete for the core product.** Auth, onboarding, dashboard, diagnostics, mocks, daily challenge, progress, review queue, notifications, achievements, leaderboards, referrals, squads, Clash challenges, subscription/Paystack, parent accounts, offline packs, public profiles, preferences, and analytics are wired to the NestJS/Supabase backend. All five primary tabs use DS v1.0. Mechanics are locked in `docs/mechanics-plan.md` (XP vs Gems). Remaining content work: local lesson/flashcard banks and admin/institutions UI.

## Responsive

Mobile-first. The bottom bar has **Home · Learn · Menu · Practice · Progress** (Menu is a raised centre button opening search + key routes). A persistent **adaptive top nav** shows the page title and live XP/Gems/streak across tab pages. At **≥1024px** a fixed left sidebar appears (Home, Learn, Practice, Progress, plus Repeated Topics, Review, Squads, Achievements, Settings, profile) and bottom tabs hide. Learn lists all active subjects (English + 3 electives), each opening its topic path. Core pages use wide multi-column layouts; auth and onboarding use a split brand + form panel; system pages (`404`, `error`, `offline`, `maintenance`, `unauthorized`) use a brand + message split; legal pages use a readable article layout; result/review use multi-column breakdowns; quiz flows widen inside the sidebar shell.

## Locked decisions

| Area | Decision |
|---|---|
| Brand | PrepKit (verify `prepkit.com` / `prepkit.ng` + trademark before launch) |
| First subject | Biology (English follows as the compulsory second subject) |
| Monetization | Monthly subscription + generous freemium |
| Platform priority | Offline-first, low-end Android, installable PWA |
| Core loop | Map → Path → Test → Memory → Share |

## The one-line product

A JAMB prep product whose brain is a **Repeated Topics** (past-question concentration analysis), whose path is short **learn** lessons, whose proof is a **CBT simulator**, whose memory is a **spaced-review engine**, and whose growth is **shareable score cards**.

## Quick start

```bash
npm install
cp apps/web/.env.example apps/web/.env   # add Supabase keys
cp apps/api/.env.example apps/api/.env   # add API + DB env vars
npm run dev                              # API :4000 + web :5173
npm run typecheck
npm run pipeline                         # pipeline smoke test
```

Apply database migrations from `supabase/migrations/` with `psql "$DATABASE_URL" -f <file>` or `supabase db push` before starting the API.

The app starts at `/welcome`. Use **Continue as demo** to explore locally, or create an account to walk the full auth → onboarding → home path. Browse every mock at `/dev/screens` and every primitive at `/dev/components`.

## Troubleshooting (Termux / ARM)

If you hit `Cannot find module @rollup/rollup-android-arm64`, it is npm's
optional-dependency bug (Rollup 4 ships native binaries per platform). Fix on the
machine you are building on:

```bash
rm -rf node_modules package-lock.json
npm install --include=optional
```

- Re-run that **on Termux** — a lockfile generated on Linux won't contain Android binaries.
- Do **not** install with `--no-optional` / `--omit=optional`.
- If it still fails, `npm cache clean --force` then reinstall.

## Layout

```
apps/web/            Vite + React PWA (offline-first)
packages/shared/     shared types + schemas
packages/pipeline/   parse → tag → Repeated Topics → pack
docs/
```

## Docs

- [`docs/product-plan.md`](docs/product-plan.md) — positioning, flywheel, features, FOMO/retention, freemium, offline architecture, phases
- [`docs/mechanics-plan.md`](docs/mechanics-plan.md) — locked mechanics: XP vs Gems, 5-tab navigation, per-screen loop, gating, share artifacts
- [`docs/data-pipeline.md`](docs/data-pipeline.md) — past-question acquisition → parsing → tagging → Repeated Topics, schemas, quality, legal
- [`docs/mvp-spec.md`](docs/mvp-spec.md) — screens, freemium limits, paywall copy, share artifacts, analytics, build order
- [`docs/deployment.md`](docs/deployment.md) — production topology, env vars, migrations, release checks
- [`docs/stack.md`](docs/stack.md) — recommended stack, Termux guardrails, performance budgets, decision log
- [`docs/design.md`](docs/design.md) — JAMB Focus design system v3 (tokens, components, motion, voice, accessibility)
- [`docs/routes.md`](docs/routes.md) — every route (auth, onboarding, core, settings, legal, error/404/offline) with guard, user outcome, sections, and the S0–S8 delivery plan
- [`docs/components.md`](docs/components.md) — global component catalog, provider stack, icon conventions (lucide), dependencies, and S0 build order

## Lineage

Built by the team behind **AcePadi** (retention/economy engine) and **Atlas** (understanding-first knowledge core). PrepKit borrows the *mechanics* of AcePadi — not its heavy visual layer — and the *understanding* of Atlas, tuned for a high-anxiety, result-driven exam market.
