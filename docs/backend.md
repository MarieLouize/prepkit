# PrepKit — Backend & Core Loop

**Stack:** NestJS (`apps/api`) + Supabase (Auth, Postgres, RLS, RPCs)  
**Scope:** core learning loop — auth, profile, attempts sync, XP/Gems/streak, mastery/readiness, SRS, diagnostics/mocks, daily challenge, review queue. Squads, leaderboards, referrals, subscriptions/Paystack, and parent view are deferred to the next backend pass.

**Locked platform decisions:**
- API hosting: **Render** Web Service (staging + production), Supabase remains Auth/Postgres.
- Pricing: **₦3,000/month**.
- Free tier: **English complete** (diagnostics, drills, learn, checkpoints, mocks, SRS/review). All other subjects are **preview/teaser only**: 5-question preview diagnostic and syllabus/Marks Map visibility; non-English mocks, learn access, and full sessions require premium.
- Notifications: **in-app only** (no email/SMS/push provider).
- Parent access: **parent accounts** linked to multiple candidates via unique candidate-generated codes (revocable/rotatable).

---

## 1. Locked mechanics (v1)

Canonical implementation lives in `packages/shared/src/mechanics.ts`; SQL mirrors the same rules in `supabase/migrations/20261218000003_core_functions.sql`.

### Economy

| Rule | Value |
|---|---|
| XP: correct drill / checkpoint / review / SRS | `+10` |
| XP: correct diagnostic / mock answer | `+2` |
| XP: daily challenge completion | `+30` |
| XP: daily goal bonus (once/day) | `+20` |
| Level curve | `level = floor(sqrt(xp / 100)) + 1`; level threshold `= 100 × (level − 1)²` |
| Gems: daily challenge completion | `+2` |
| Gems: mock completion | `+5` (once per session) |
| Gems: every 7-day streak milestone | `+10` + `1` free freeze |
| Streak freeze purchase | `20` gems |
| Hint / reveal spend | `5` / `15` gems |
| Wrong answer penalty | none |
| Referral reward (future) | `+10` gems |

XP is never spent. Gems are the only spendable currency and are recorded in an append-only ledger with idempotency keys.

### Mastery (per topic, rolling last 20 attempts)

- `learning`: ≥1 attempt
- `practicing`: ≥5 attempts and ≥50% accuracy
- `mastered`: ≥10 attempts and ≥80% accuracy
- `not_started`: zero attempts

### Streak

- A qualifying day = one or more synced attempts on an Africa/Lagos calendar day (offline attempts count for their original `answeredAt` date).
- Consecutive day → streak `+1`.
- Gap >1 day: if `freezes ≥ missedDays`, consume freezes and continue streak; otherwise reset streak to `1`.
- Every time the streak crosses a multiple of 7: `+10` gems and `+1` freeze (ledger-idempotent).

### Readiness

`readiness = weightedMastery × consistency × decay`, clamped `0–100`.

- `weightedMastery`: sum of `topicWeightedYieldPct × topicAccuracy` over enrolled subjects, divided by total topic weight.
- `consistency`: over the last 14 days, `0.5 + 0.5 × min(activeDays / 10, 1)`.
- `decay`: `1` until 3 inactive days, then `max(0.7, 1 − 0.02 × (daysInactive − 3))`.

### SRS (SM-2 lite)

- Miss: ease `max(1.3, ease − 0.15)`, interval `1 day`, reps `0`, lapses `+1`.
- Correct: ease `min(2.8, ease + 0.15)`; intervals `1, 3, 7, 16` days then `round(interval × ease)`.
- No SRS daily cap: English is fully free; premium unlocks all subjects.
- Every wrong attempt also enters the weak/review queue. A review item resolves after 2 consecutive correct retries.

### Sessions

- Diagnostic: 24 questions from one subject, stratified by topic appearance weights; untimed.
- Mock: 40 questions per subject (English 60), 30 minutes per subject; server-side scoring.
- Entitlements: free tier gets full English access (unlimited diagnostics/mocks/SRS/daily). Non-English free diagnostic is a 5-question preview; non-English mocks return `402 PREMIUM_REQUIRED`; non-English synced attempts are rejected with `premium_required`.
- Predicted score: per-subject 0–100, ±6 band; mock total = sum of subject scores (`/400` for 4 subjects). Percentile uses the normal-CDF model `N(50, 18)`.

---

## 2. Repository layout

```
apps/api/                     NestJS API (port 4000)
  src/auth/                   Supabase bearer-token guard
  src/me/                     GET/PATCH /v1/me
  src/attempts/               POST /v1/attempts/sync
  src/sessions/               diagnostics + mocks
  src/daily/                  daily challenge
  src/review/                 weak queue + SRS due
  src/gems/                   gem spending
  src/progress/               readiness, weak topics, score trend
  src/content/                question-bank access + session sampling
  src/scripts/seed.ts         seed JAMB content into Supabase
supabase/migrations/          core schema, RLS, RPC functions
packages/shared/src/mechanics.ts  shared formulas + unit tests
apps/web/src/lib/api.ts       typed frontend API client
apps/web/src/lib/auth.ts      Supabase Auth client helpers
```

---

## 3. Auth

Supabase Auth owns identity; NestJS never handles passwords.

Client flow (`apps/web/src/lib/auth.ts`):
- **Email/password:** `supabase.auth.signUp({ email, password })`, `signInWithPassword`.
- **Google OAuth:** `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '<web>/auth/callback' } })`.
- The client sends `Authorization: Bearer <access_token>` to the API.
- NestJS `SupabaseAuthGuard` validates the token with `supabase.auth.getUser(token)` and attaches `request.user`.

Supabase setup:
1. Enable Email provider (confirm email as desired).
2. Enable Google provider with Google Cloud OAuth client ID/secret; add redirect URL `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Add site URL `http://localhost:5173` and redirect URL `http://localhost:5173/auth/callback`.
4. A Postgres trigger (`handle_new_user`) creates the matching `profiles` row on signup.

---

## 4. Database

Migration order:
1. `20261218000001_core_schema.sql` — tables, indexes, triggers, `handle_new_user`.
2. `20261218000002_rls.sql` — RLS + grants. Content is public-read; user tables are select-own; writes go through the service-role NestJS API only.
3. `20261218000003_core_functions.sql` — `award_xp`, `award_gems`, `spend_gems`, `apply_activity_date`, `sync_attempts`.

Tables:
- `profiles` — candidate profile, economy, streak, readiness, tier.
- `jamb_topics`, `jamb_questions` — seeded content (syllabus topics + 9,297 questions).
- `attempts` — raw attempts with `unique(user_id, client_id)` for offline idempotency.
- `daily_activity` — per-day question counts and XP.
- `topic_mastery` — rolling mastery per topic.
- `srs_cards`, `review_items` — SRS state and weak queue.
- `sessions` — diagnostic/mock session snapshots and results.
- `daily_challenges` — daily 10-question challenge and completion.
- `xp_ledger`, `gem_ledger` — append-only idempotent ledgers.

`sync_attempts(p_user_id, p_attempts)` is the single atomic write path for attempts: it grades against `jamb_questions.answer`, ignores duplicate `client_id`s, updates XP/ledgers/daily activity/streak/review/SRS/mastery, awards daily/mock/streak bonuses, and returns the updated profile summary + accepted/duplicate/rejected lists.

---

## 5. API endpoints (`/v1`)

All endpoints except `/health` require `Authorization: Bearer <supabase access token>`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness |
| GET | `/health/ready` | Readiness: Supabase reachable + content seeded |
| GET | `/openapi.json` | OpenAPI 3 document (when docs enabled) |
| GET | `/docs` | Swagger UI (when docs enabled) |
| GET | `/me` | Profile + level + readiness + economy + entitlement |
| PATCH | `/me` | Onboarding/profile updates + setup completion |
| POST | `/attempts/sync` | Offline/online attempt batch sync (idempotent) |
| POST | `/sessions` | Start diagnostic or mock (non-English free = 5Q preview diagnostic) |
| GET | `/sessions` | Session history |
| GET | `/sessions/:id` | Active questions (answers hidden) or submitted result |
| POST | `/sessions/:id/submit` | Grade + store + sync attempts + return review/result |
| GET | `/daily` | Today’s 10-question challenge (English-only for free tier) |
| GET | `/review` | Weak queue + due SRS cards (English-only for free tier) |
| POST | `/gems/spend` | Buy hint, reveal, or streak freeze |
| GET | `/progress` | Readiness, weak topics, mastery, score trend, daily activity |

Cross-cutting HTTP behavior:
- Global rate limit: 120 requests/min per IP (`/v1/health` skipped).
- Request ID: accepted via `x-request-id` or generated; echoed in response and error payloads.
- Structured JSON access logs to stdout; unhandled errors logged to stderr.
- Consistent error body: `{ statusCode, code?, message, requestId, path, timestamp, ...extra }`.

---

## 6. Setup

```bash
# 1) Install workspace deps
npm install --include=optional

# 2) Create apps/api/.env from apps/api/.env.example
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
DATABASE_URL=postgresql://postgres:<db-password>@db.<project-ref>.supabase.co:5432/postgres
PORT=4000
CORS_ORIGINS=http://localhost:5173

# 3) Push migrations to hosted Supabase (Termux: use hosted project, not Docker)
supabase link --project-ref <project-ref>
supabase db push
# or apply directly with the DB connection string:
psql "$DATABASE_URL" -f supabase/migrations/20261218000001_core_schema.sql
psql "$DATABASE_URL" -f supabase/migrations/20261218000002_rls.sql
psql "$DATABASE_URL" -f supabase/migrations/20261218000003_core_functions.sql
psql "$DATABASE_URL" -f supabase/migrations/20261218000004_phases_1_5.sql

# 4) Seed content (topics + questions from apps/web/src/data/jamb)
npm run seed -w @prepkit/api

# 5) Run API
npm run dev -w @prepkit/api
```

Frontend env (`apps/web/.env`):
```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
VITE_API_URL=http://localhost:4000
```

Tests:
```bash
npm run test:mechanics
npm run test -w @prepkit/api
npm run typecheck
```

Content verification + deployment smoke:
```bash
npm run verify:content

# against a running API
API_BASE_URL=http://localhost:4000 npm run smoke -w @prepkit/api
# optional authenticated check:
API_BASE_URL=https://<service>.onrender.com SMOKE_ACCESS_TOKEN=<supabase-access-token> npm run smoke -w @prepkit/api
```

---

## 7. Render deployment (Phase 0)

`render.yaml` configures a Render Web Service:

- **Runtime:** Node 20.19.0
- **Region:** Frankfurt
- **Build:** `npm ci --include=dev --include=optional && npm run build -w @prepkit/api`
- **Start:** `npm run start -w @prepkit/api`
- **Health check:** `/v1/health`
- **Required env:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGINS`; `NODE_ENV=production`; `ENABLE_DOCS=false` (set `true` on staging if desired).

Staging/production flow:
1. Create two Render services from `render.yaml` (duplicate as `prepkit-api-staging` and `prepkit-api`) pointing at `develop` and `main`.
2. Create separate Supabase projects for staging and production; apply `supabase/migrations/` with `supabase db push`, then run `npm run seed -w @prepkit/api` and `npm run verify:content`.
3. Add each service's Supabase URL/key and web origin(s) in Render environment variables; set `VITE_API_URL` in the frontend hosting.
4. Configure Supabase Auth redirect URLs for the staging/production web origins (`https://<web-domain>/auth/callback`).
5. Deploy staging first; run `npm run smoke -w @prepkit/api` against the staging URL, then promote/deploy production.

CI: `.github/workflows/ci.yml` runs install, typecheck, mechanics tests, API tests, and API build on pushes/PRs.

---

## 8. Phases 1–5 implementation

Migration `20261218000004_phases_1_5.sql` adds the remaining schema (all tables have RLS; user tables select-own; all writes stay on the service-role API).

### Phase 1 — Content packs, sync & reports
- Tables: `content_packs`, `question_reports`.
- Scripts: `npm run build:packs -w @prepkit/api` builds lite (top ~70% weighted-yield topics) and full gzipped packs per subject, uploads to Supabase Storage bucket `content-packs` (override `SUPABASE_PACKS_BUCKET`), and writes active manifests.
- Endpoints: `GET /content/status`, `GET /sync/state`, `GET /content/packs`, `GET /content/packs/:subject/:tier`, `POST /questions/:id/report`.
- Pack access: English packs free; non-English packs require premium.

### Phase 2 — Social, retention & growth
- `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` — in-app only; milestone/achievement/referral/clash/parent/subscription events insert notifications.
- Squads: `GET/POST /squads`, `POST /squads/join`, `GET/PATCH/DELETE /squads/:id`, `POST /squads/:id/leave`, `POST /squads/:id/regenerate-invite`, `POST /squads/:id/transfer-host`. Creation is premium-gated. Weekly XP derives from `daily_activity`.
- Leaderboards: `GET /leaderboards?scope=national|state|school|squad&period=weekly|all&limit=50` (school uses `profiles.school`).
- Referrals: `GET /referrals`, `POST /referrals/apply`; every 3 verified invites awards 2 premium mock credits (`profiles.premium_mock_credits`).
- Challenges/Clash: `GET/POST /challenges`, `POST /challenges/:id/accept|submit|cancel`; wagers escrow via `gem_ledger`, settle/refund via RPC, lazy expiry on reads.
- Achievements: `GET /achievements`; definitions seeded; evaluation awards + notifies.
- Share tracking: `POST /share/events`, `GET /share/summary`.

### Phase 3 — Monetization
- Plans seeded (`monthly`: ₦3,000 / 30 days). Enrollment/expiry lives on `profiles.subscription_expires_at`; entitlement helpers treat expired premium as free.
- Endpoints: `GET /subscription`, `POST /subscription/checkout`, `POST /subscription/verify`, `POST /subscription/cancel`, `POST /payments/paystack/webhook` (HMAC-SHA512 signature verified against raw body; idempotent fulfillment).
- Env: `PAYSTACK_SECRET_KEY`, optional `PAYSTACK_BASE_URL`, `FRONTEND_URL`.

### Phase 4 — Parent accounts & institutions
- Parent accounts: student creates a unique code (`POST /parent/invites`), parent redeems (`POST /parent/links/redeem`), parent lists/details linked candidates (`GET /parent/children`, `GET /parent/children/:studentId`), either side revokes (`DELETE /parent/links/:linkId`); multiple candidates per parent; invite status/revoke via `GET /parent/status`, `POST /parent/invites/:id/revoke`.
- Institutions: `GET/POST /institutions`, `POST /institutions/join`, `POST /institutions/:id/invites`, `GET /institutions/:id/members|overview|leaderboard`, `DELETE /institutions/:id/leave`.

### Phase 5 — Operations, analytics & admin
- `POST /analytics/events` (authenticated batch ingestion); `analytics_events` table.
- Account lifecycle: `GET /me/export`, `DELETE /me` (`{ "confirm": "DELETE" }`).
- Admin (requires `profiles.is_admin = true` or role `admin`): `GET /admin/reports`, `PATCH /admin/reports/:id`, `PATCH /admin/questions/:id`, `GET /admin/audit-logs`, `GET /admin/metrics`, `GET /admin/fraud-flags`, `POST /admin/fraud-flags/:id/resolve`.
- Audit logs capture admin/content/institution changes; fraud flags have a review queue (anomaly producers can be added from sync/job workers).
