# PrepKit — MVP Spec

**Version:** 0.1 · **Subject:** Biology · **Platform:** installable PWA, offline-first

---

## 1. Scope & success criteria

Ship the **free hook + learn core + basic test/review + share loop**, all usable offline, for Biology.

**MVP succeeds if:**
- A new user completes a diagnostic and **shares their score card** (acquisition).
- They return to a **learn path + daily question** (retention).
- They complete a **mock and review misses** (value).
- A measurable share → signup loop exists (k-factor > 0).

**Out of scope for MVP:** parent view, school dashboards, free-tool suite, full SRS, multi-subject.

## 2. Core user journeys

1. **Landing → install/use** (no card, no data needed after first load).
2. **Onboarding:** name, exam year (2027), subjects (Biology + future), target score.
3. **Diagnostic:** 20–30 questions → predicted score + percentile + **share card**.
4. **Marks Map:** see high-yield topics vs your gap.
5. **Learn:** Today's Path (3 nodes) → lesson → checkpoint → topic drill.
6. **Simulator:** full timed mock → predicted score → review.
7. **Squad:** invite friends → group leaderboard → challenge.
8. **Paywall moment:** "Unlock the fix" on a revealed high-yield gap.

## 3. Screens

| # | Screen | Purpose | Offline |
|---|---|---|---|
| 1 | Welcome / install | Value prop, "works without data" | yes |
| 2 | Onboarding | name, year, subjects, target | yes |
| 3 | Diagnostic | 20–30 adaptive-ish questions | yes |
| 4 | Result / Score Card | predicted score, percentile, **share** | yes |
| 5 | Marks Map | topic yield, trend, gap overlay | yes (cached) |
| 6 | Learn Path | Today's Path + progress | yes |
| 7 | Lesson | concept → example → JAMB framing → misconception | yes (pack) |
| 8 | Checkpoint | 1–2 retrieval questions | yes |
| 9 | Topic Drill | real tagged questions + instant feedback | yes |
| 10 | Simulator | timed CBT mock | yes |
| 11 | Review | explanations, error log, second-chance | yes |
| 12 | Review Queue | SRS cards due | yes |
| 13 | Squad | invite, group leaderboard, challenge | partial (sync) |
| 14 | Leaderboard | national/state/school | online |
| 15 | Subscription | plans, payment rails | online |
| 16 | Profile | progress, streak, share, logout | yes |

## 4. Freemium limits (MVP defaults; tune later)

| Capability | Free | Premium |
|---|---|---|
| Marks Map | Full | Full |
| Daily question + streak | Yes | Yes |
| Leaderboards | Yes | Yes |
| Full mocks | 2 / month | Unlimited |
| Topic drills | Unlimited (short) | Unlimited |
| Learn nodes | 3 topics fully + first 2 nodes of others | All |
| Review / error log | Basic | Full |
| SRS cards | 20 / day | Unlimited |
| Predicted score | Range | Precise + confidence |
| Offline packs | Lite | Lite + Full |
| Squad creation | Join only | Create + manage |
| Parent view | — | Yes |

## 5. Paywall placement & copy

**Never at signup.** Two trigger points:

1. **After diagnostic** (primary): reveal the gap, then
   - Headline: *"You're 3 high-yield topics from +40 marks."*
   - Body: *"You can close them in ~2 weeks. Unlock the fix."*
   - CTA: *"Unlock PrepKit"* (monthly / till-exam).
2. **On a capped action** (secondary): after free mock 2 or SRS 20/day —
   - *"You've used your free mocks this month. Go unlimited until JAMB."*

**Trust copy:** *"Pay with transfer, USSD or Opay/PalmPay. Cancel anytime. Not affiliated with JAMB."*

## 6. Share artifacts (spec)

Every artifact: PrepKit branding, one big number, percentile/rank, deep link, WhatsApp-ready 1080×1080 / 9:16.

| Artifact | Trigger | Content |
|---|---|---|
| Score Card | diagnostic / mock | predicted score, percentile, "Day X of 120" |
| Marks Map Card | map view | "What actually repeats in JAMB Biology" |
| Challenge Card | drill | "I scored X on [topic]. Beat me." |
| Streak Card | milestone | streak length, high-yield topics mastered |
| Squad Invite | squad screen | group name, join link, leaderboard teaser |

Deep link carries `ref` + `campaign` for attribution. Referral: invite 3 → unlock 2 premium mocks.

## 7. Offline behavior per surface

- App shell + onboarding + packs cached after first load.
- Diagnostic, lessons, drills, simulator, review: **full offline**.
- Attempts stored in outbox, synced on reconnect (append-only).
- Leaderboards/squads/subscription: online; cached last-known state with "will sync" indicator.
- Pack updates: delta download; show data size; never force full redownload.

## 8. Data model (client essentials)

```
profile(id, name, examYear, targetScore, streak, readiness)
attempt(questionId, chosen, correct, ms, mode, at, synced)
topicMastery(topicId, state, accuracy, lastSeen)
srsCard(questionId, ease, interval, dueAt)
mock(id, score, predicted, percentile, breakdown, at)
pack(manifest, installedTier, version)
```

## 9. Analytics events

`install`, `onboarding_complete`, `diagnostic_start/complete`, `scorecard_share`,
`map_view`, `lesson_start/complete`, `checkpoint_result`, `drill_complete`,
`mock_start/complete`, `review_complete`, `srs_clear`, `squad_create/join`,
`paywall_view`, `subscribe_start/success`, `referral_sent/converted`, `pack_download`.

KPI hooks: activation = `diagnostic_complete` + `scorecard_share`; habit = streak length; value = `mock_complete`+`review_complete`; growth = k-factor.

## 10. Build order (within MVP)

1. PWA shell + offline pack format + local DB/outbox.
2. Onboarding + diagnostic (Biology).
3. Score Card + share link; percentile bootstrap from historical distributions.
4. Marks Map (from pipeline).
5. Learn path + lesson + checkpoint + topic drill.
6. Simulator + basic review/error log.
7. Squad invite + challenge + streak card.
8. Subscription + paywall moment (rails via Paystack/Flutterwave).

## 11. Open questions

- Diagnostic length vs. completion on low-end devices (20 vs 30).
- Percentile bootstrap source + confidence wording before cohort data exists.
- Exact free-topic allowance; test 3 vs 5.
- Price A/B: ₦1,200 vs ₦1,500 vs till-exam bundle.
- Native wrapper needed, or PWA sufficient for target devices?
