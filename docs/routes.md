# PrepKit — Route & Page Map

**Version:** 0.1 · **Status:** Planning → delivered section by section
**Reference:** AcePadi route inventory (`packages/frontend/src/App.tsx`) + JAMB Focus design system.

This maps **every route** PrepKit needs — functional pages, auth, onboarding, settings, profile, legal, and system states (404, error, offline, maintenance, unauthorized). For each route: guard, what the user can achieve, key sections, and states.

---

## 1. Conventions

### Guards
| Code | Meaning |
|---|---|
| `Public` | Anyone |
| `Guest` | Only signed-out; signed-in → `/home` |
| `Auth` | Signed-in required; else → `/login?next=` |
| `Setup` | Signed-in; setup incomplete required; complete → `/home` |
| `Premium` | `Auth` + active subscription; else → `/subscription` |
| `Host` | `Auth` + squad host role; else → `/squad/:id` |
| `Dev` | `import.meta.env.DEV` only; else 404 |

### Layouts
| Layout | Chrome | Used by |
|---|---|---|
| `AppLayout` | Top bar + bottom tabs + offline banner | Home, Practice, Learn, Tops |
| `FlowLayout` | Back header, no tabs | Setup, lessons, simulator, review, settings |
| `AuthLayout` | Minimal, centered | Welcome, login, onboarding |
| `BareLayout` | None | Simulator full-screen, error, offline, 404 |
| `SheetLayout` | Parent page + modal route | Confirmations, paywall, share |

### Route states (every page must define)
`loading` (skeleton), `empty`, `error` (retry), `offline` (cached / queued), `unauthorized`, `not-found`, `premium-locked`.

### Naming
- Kebab-case URLs; resource-first (`/squad/:squadId/settings`).
- Query params for view state (`?tab=`, `?scope=`, `?subject=`).
- Route constants live in `src/routes.ts` (`ROUTES.HOME`, etc.).

---

## 2. Router architecture

- **react-router-dom v6** with nested layouts (`<Outlet/>`).
- Route-level `React.lazy` + `Suspense` skeleton; preload Home/Practice/Lesson on idle.
- Guards as wrapper routes (`<RequireAuth>`, `<RequireSetup>`, `<RequirePremium>`).
- Error handling: route `errorElement` → `/error`; app `<ErrorBoundary>` → `/error`; `*` → `/404`.
- `ScrollRestoration` on navigation; restore simulator/lesson position from local state.
- Offline: service worker fallback to `/offline`; queued writes drained on `online`.
- `Cmd/Ctrl+K` opens search overlay (route-backed at `/search` for deep links).

---

## 3. Route map by delivery section

Delivery order: **S0 → S8**. Each section ships complete (all states + tests) before the next.

---

### S0 — Foundation (system + dev routes)

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/` | Public | Land in the right place automatically | Redirect: first visit → `/welcome`, else `/home` | — |
| `/404` + `*` | Public | Recover from a bad link | Message, "Go home", "Search", popular links | — |
| `/error` | Public | Recover from a crash | Friendly message, retry, home, copy details | — |
| `/offline` | Public | Keep working with no connection | Cached shortcuts, last-synced, retry, install hint | — |
| `/maintenance` | Public | Understand downtime | Status copy, ETA, retry | — |
| `/unauthorized` | Public | Recover from 403 | Reason, go home, upgrade if premium | — |
| `/dev/screens` | Dev | Jump to any screen | Grouped screen index | — |
| `/dev/components` | Dev | Inspect every primitive | Kitchen-sink specimens | — |

**S0 also ships:** `AppLayout`, `FlowLayout`, `AuthLayout`, `BareLayout`, `PageShell`, `PageHeader`, `BottomTabs`, `OfflineBanner`, toasts, modal/sheet/dropdown/tooltip primitives, `ErrorBoundary`, loaders, empty states.

---

### S1 — Auth & onboarding (AcePadi ref: `/welcome`, `/auth/login`, `/auth/callback`, `/setup`, `/join`)

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/welcome` | Guest | Understand PrepKit and start | Wordmark, value promise, 3-slide carousel, Get started, Log in | loading, empty (no) |
| `/signup` | Guest | Create an account | Phone/email, password or OTP, terms, social (later) | validating, error, rate-limited |
| `/login` | Guest | Return to their account | Phone/email + password/OTP, forgot link, next redirect | error, rate-limited |
| `/verify` | Public (pending) | Confirm OTP | 6-digit input, resend timer, change number | expired, wrong code |
| `/forgot-password` | Guest | Request reset | Email/phone, sent state | sent, error |
| `/reset-password` | Public (token) | Set a new password | New + confirm, strength | invalid token, expired |
| `/auth/callback` | Public | Finish OAuth/magic link | Spinner, error handling, deep-link restore | timeout, error |
| `/join` | Public | Accept a referral/invite | `?ref=` capture, value copy, → signup | invalid code |
| `/onboarding` | Setup | Enter setup | Redirects to first incomplete step | — |
| `/onboarding/identity` | Setup | Tell us who they are | Name, exam year, state | validation |
| `/onboarding/subjects` | Setup | Choose subjects + target course | English locked, pick 3, course search | none selected |
| `/onboarding/target` | Setup | Set score + study habit | Target score, daily goal, reminder time | validation |
| `/onboarding/ready` | Setup | See their plan | Summary, recommended path, first action | — |

---

### S2 — Home, navigation & discovery

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/home` | Auth + Setup | See today's plan and jump into action | Reward bar, streak, daily target, continue, quick actions, subjects, Marks Map teaser, mock CTA | loading, empty (new user) |
| `/notifications` | Auth | Catch up on updates | Unread filter, rows with icon/time, mark all read, deep links | empty, error |
| `/search` | Auth | Find topics, lessons, mocks, screens | Search field, recent, filters, results | typing, empty, error |
| `/profile` | Auth | Reach their own profile | Redirect → `/profile/:username` | — |
| `/profile/:username` | Public | View a scholar's profile | Avatar, stats, subjects, achievements, share | not-found, private |
| `/settings` | Auth | Reach any setting | Grouped list (Account, Study, Notifications, Privacy, Appearance, Offline, Subscription, Help, About, Danger) | — |

**S2 also ships:** global header, profile menu, notification badge, `Cmd/Ctrl+K` search overlay.

---

### S3 — Diagnose & test (AcePadi ref: `/quiz/:packId`, `/arcade`, results)

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/practice` | Auth | Choose how to practise | Diagnostic CTA, recent results, weak topics, mock CTA, review-queue summary | loading, empty |
| `/practice/diagnostic` | Auth | Understand + start the diagnostic | What it is, 8 Qs / ~6 min, target, start | — |
| `/practice/diagnostic/:sessionId` | Auth | Answer the diagnostic | Progress, question card, options, check, feedback, exit confirm, autosave | offline, resume, error |
| `/practice/result/:sessionId` | Auth | See score + weak topics + share | Predicted score, percentile, range, topic breakdown, weak topics, share, retake | no-result, error |
| `/mock` | Auth | Start or resume a mock | Start CTA, rules, recent mocks, tips | loading |
| `/mock/:sessionId` | Auth | Sit a realistic CBT mock | Timer, question, options, flag, palette, submit confirm, offline | offline, time-critical, submit |
| `/mock/:sessionId/result` | Auth | See mock score | Score, percentile, breakdown, share | no-result |
| `/mock/:sessionId/review` | Auth | Learn from every answer | Every question, chosen vs correct, explanation, error tag, second-chance | empty |
| `/mock/history` | Auth | Track progress over time | List, score trend, filters | empty, error |

---

### S4 — Learn (AcePadi ref: `/course/:courseId`, `/lesson/:topicId`, `/flashcards`, `/encyclopedia`)

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/learn` | Auth | See today's path | Today's path, continue, weak-topic priority, subject switcher | empty (no diagnostic) |
| `/learn/:subject` | Auth | See a subject's path | Topic nodes, mastery, yield, locked/current/done | loading |
| `/learn/:subject/:topicId` | Auth | Work through one topic | Concept → example → JAMB framing → drill | locked, loading |
| `/lesson/:lessonId` | Auth | Learn a topic deeply | Sections, diagrams, "How JAMB tests it", misconception, offline badge, checkpoint CTA | offline, not-found |
| `/lesson/:lessonId/checkpoint` | Auth | Prove recall | Questions, feedback, lesson-complete summary | empty |
| `/drill/:topicId` | Auth | Practise one topic | 5 questions, instant feedback, summary, retry | empty, error |
| `/marks-map` | Auth | See Biology's high-yield map | 80/20 summary, topic rows (yield × mastery), trend, gap | loading, offline |
| `/marks-map/:subject` | Auth | See another subject's map | Same; subject switcher | not-found (locked subject) |
| `/review` | Auth | Clear spaced-review cards | Due cards, show answer, got it, all-caught-up | empty, offline |
| `/review/:cardId` | Auth | Review one card (deep link) | Question, answer, explanation, grade | not-found |

---

### S5 — Social & competition (AcePadi ref: `/groups`, `/group/:id`, leaderboards)

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/squad` | Auth | Reach their squad | Redirect → `/squads` if none, else `/squad/:id` | — |
| `/squads` | Auth | Find or create a squad | Search, my squads, create CTA, suggestions | empty |
| `/squad/:squadId` | Auth | Compete with their squad | Header, rank, weekly gems, member leaderboard, invite, challenge | not-member preview, loading |
| `/squad/:squadId/members` | Auth | See the roster | Members, roles, gems, join date | empty |
| `/squad/:squadId/settings` | Host | Manage the squad | Name, privacy, remove, transfer host, delete | forbidden |
| `/leaderboard` | Auth | See national ranking | Podium, my rank, list, period chips | loading |
| `/leaderboard/:scope` | Auth | Rank by scope | `national` · `state` · `school` · `squad` | invalid scope |
| `/challenge/:code` | Public | Accept a friend's challenge | Challenger, score to beat, CTA → login/home | invalid/expired |
| `/achievements` | Auth | See badges + claim rewards | Progress, categories, locked/claimable/claimed | empty |
| `/referrals` | Auth | Invite friends and earn | Link, share, progress, rewards, history | empty |

---

### S6 — Account, settings & monetization (AcePadi ref: `/settings`, `/profile/:username`, `/bazaar`)

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/settings/account` | Auth | Edit identity | Avatar, name, username, email, phone, year, state | validation, saving |
| `/settings/study` | Auth | Tune study plan | Subjects, target score, daily goal, reminders | validation |
| `/settings/notifications` | Auth | Control alerts | Study/competition/social toggles, quiet hours | saving |
| `/settings/privacy` | Auth | Control visibility + data | Profile visibility, leaderboards, analytics, export, delete link | saving |
| `/settings/appearance` | Auth | Comfort settings | Data saver, reduced motion, font size (light mode only) | saving |
| `/settings/offline` | Auth | Manage offline packs | Biology/English packs, size, download/delete, storage used | downloading, error |
| `/settings/subscription` | Auth | See + manage plan | Current plan, renewal, cancel, upgrade | none |
| `/settings/help` | Auth | Get help | FAQ, contact, report bug | empty search |
| `/settings/about` | Auth | App info | Version, changelog, legal links, rate, share | — |
| `/settings/danger` | Auth | Sign out / delete | Sign out, delete with confirm | confirm, error |
| `/subscription` | Auth | Compare plans | Free / Monthly / Till exam, feature table, choose | — |
| `/subscription/checkout` | Auth | Pay | Transfer/USSD/mobile money, summary, confirm | pending, failed |
| `/subscription/success` | Auth | Confirm purchase | Receipt, unlock summary, next step | — |
| `/subscription/manage` | Auth | Manage billing | Plan, renewal date, cancel/upgrade | — |
| `/parent` | Premium + Parent | Track a child | Linked students, scores, activity, plan | no linked student (Phase 2) |
| `/parent/:studentId` | Premium + Parent | See one child's progress | Scores, weak topics, study time, share | forbidden (Phase 2) |

---

### S7 — Legal, support & static

| Route | Guard | What the user can achieve | Key sections | States |
|---|---|---|---|---|
| `/about` | Public | Understand PrepKit | Story, approach, team, "not affiliated with JAMB" | — |
| `/help` | Public | Solve a problem | Search, FAQ categories, contact | empty search |
| `/feedback` | Auth | Report a bug / suggest | Type, message, screenshot (optional), send | pending, sent |
| `/legal/privacy` | Public | Read privacy policy | Sections, last updated, contact | — |
| `/legal/terms` | Public | Read terms | Sections, last updated | — |
| `/changelog` | Public | See what's new | Version list, tags | — |
| `/disclaimer` | Public | Understand independence | Not affiliated with JAMB/WAEC/NECO; exam facts verification | — |

---

### S8 — Dev tools (already mocked)

| Route | Guard | Purpose |
|---|---|---|
| `/dev/screens` | Dev | Screen index / gallery |
| `/dev/components` | Dev | Component kitchen sink |

---

## 4. Cross-cutting pages & states (not separate routes)

- **Loading:** route `Suspense` skeleton + inline loaders. No `/loading` route.
- **Empty:** every list/detail defines an `EmptyState` (no squad, no mocks, no cards, no notifications).
- **Error:** route `errorElement`, `ErrorBoundary`, and `/error`.
- **Offline:** SW fallback `/offline` + inline `OfflineBanner` + queued writes.
- **Premium lock:** paywall `Dialog`/route `/subscription` (no separate 403 route).
- **Modals as routes:** none; use state. Deep-linkable views use query params (`?tab=`, `?scope=`, `?subject=`).

---

## 5. Delivery plan (section by section)

| Section | Scope | Done when |
|---|---|---|
| **S0 Foundation** | Primitives, providers, layouts, guards, 404/error/offline/maintenance/unauthorized, dev gallery | Primitives documented in `/dev/components`; all state pages render; build passes |
| **S1 Auth** | Welcome, signup/login/verify/reset, callback, join, 4 onboarding steps | Full guest → onboarded flow |
| **S2 Home** | Home, notifications, search, settings hub, profile shell | Bottom-tab navigation complete |
| **S3 Test** | Practice hub, diagnostic flow, result, mock hub/simulator/result/review/history | End-to-end mock with offline + resume |
| **S4 Learn** | Learn path, lesson, checkpoint, drill, Marks Map, review queue | Learn → drill → review loop |
| **S5 Social** | Squads, squad detail/settings, leaderboard, challenge, achievements, referrals | Invite → join → compete |
| **S6 Account** | Profile, all settings subpages, subscription/checkout/success/manage, offline packs, parent (phase 2) | Settings + paywall complete |
| **S7 Legal** | About, help, feedback, privacy, terms, changelog, disclaimer | Static + support done |
| **S8 Polish** | A11y audit, perf budget, offline QA on low-end device, icon sweep | All budgets green |

Each section: pages built to final detail (no empty shells), all states, icons via lucide, keyboard/a11y, and a build + typecheck pass.
