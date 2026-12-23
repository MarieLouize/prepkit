# PrepKit — Mechanics & UX Plan

**Version:** 1.0 · **Status:** Locked for build · **DS:** `design.md` / `design.html` (v1.0)

The product promise is **direction under anxiety**: *know exactly where the marks are, then prove you can take them.* Everything below serves that, on cheap Android, offline, without shaming the candidate.

---

## 1. Economy

| Resource | Role | Earned by | Spent on |
|---|---|---|---|
| **XP / Points** | Effort + status. Derives **level**, streak, rank. Never spent. | Correct answers, checkpoints, drills, mocks, daily challenge | — |
| **Gems** | The **only** purchasing-power currency | Milestones, mock completions, daily bonuses, referrals | Extra materials/packs, **Clash** challenges, squad perks |
| **Streak** | Habit | Daily activity; protected by freezes | — |
| **Mastery** | Per-topic truth state | Drill accuracy, not time-on-page | — |

- No economy sink is built in MVP except **Gems → Clash / extra packs**.
- Levels from XP are cosmetic status only.
- A wrong answer never deducts. A missed day rests the streak; it does not shame.

## 2. Navigation — 4 tabs + centre menu

The bottom bar has four destinations with a **centre Menu** button between Learn and Practice:

| Slot | One job | Primary action | Holds |
|---|---|---|---|
| **Home** | What do I do right now? | Continue today's path | Daily challenge, streak, subjects, progress teaser |
| **Learn** | Map → subject → depth | Open an active subject | All active subjects (English + 3 electives), subject path, lesson, checkpoint, drill, Repeated Topics |
| **Menu** | Reach everything else | Search or jump | Search, Squads, Clash, Leaderboard, Achievements, Referrals, Profile, Notifications, Premium, Settings, Help |
| **Practice** | Prove it | Start/resume mock or diagnostic | Diagnostic (20–30 Q), simulator, results, review, mock history |
| **Progress** | Am I improving / ready? | Clear review queue | Readiness, score trend, mastery, leaderboard, achievements, review queue |

- **Squads is no longer a tab** — it lives in the Menu. Leaderboard and Achievements live under **Progress** and the Menu.
- A persistent **adaptive top nav** shows the current page title plus live user stats (XP · Gems · streak) with bell and profile, across tab pages and Learn.
- **Search moved off the dashboard** into the Menu; the dashboard keeps the greeting and today's plan.

## 3. Screens & mechanics

### Welcome → Onboarding
Promise → setup: identity → subjects → target & daily goal → ready. Sticky-note goal sticker on target step. End on **Start prepping** + free diagnostic offer. One primary action per step.

### Home
Hero **daily challenge** (10 Q, resets midnight) → **subject selector** → continue card (one primary CTA) → **3 stat cards** (time · routine · points) → **weekly streak** + goal sticky note → squad-session event card (time sticker only within 24 h) → Repeated Topics teaser. Max two stickers. Every fear trigger pairs with an immediate win.

### Learn
- `/learn` = **Today's Path**: 3 nodes ordered by `yield × weakness`; prerequisites gate.
- Lesson: Concept → worked example → **How JAMB tests this** → misconception → **inline checkpoint** (1–2 Q; misses auto-enter review) → **topic drill**.
- Drill: 5 tagged past questions, instant feedback, `+POINTS` sticker, updates mastery.
- Repeated Topics: full and free (never gated) — the acquisition insight.

### Practice / Test
- **Diagnostic** (free, full 20–30 Q): predicted score + percentile + gap → **paywall moment** → share card.
- **Mock**: slide-to-start, timer ring, palette, flag, submit confirm; fully offline.
- **Review**: per-question explanation, error tag (careless / knowledge gap / time), feeds weak queue.
- **Clash** (Gems): challenge another candidate on a topic; winner takes status.

### Progress
Readiness donut (consistency-based, soft decay), predicted-score dotted trend, questions mastered, weak topics, weekly streak, review-queue count, milestone starburst. Leaderboard (national / state / school / squad) and Achievements. Never red for low values.

### Squads
Invite → group leaderboard → challenge → squad session. Host-gated settings. Referral: invite 3 → unlock premium mocks.

## 4. Paywall moments
Never at signup. (1) After diagnostic gap reveal: *"You're 3 high-yield topics from +40 marks. Unlock the fix."* (2) On capped action: 2nd free mock or SRS 20/day.

## 5. Share artifacts
WhatsApp-ready 1080² / 9:16, brand + one big number + percentile + deep link + `ref`: score card, Repeated Topics card, challenge card, streak card, squad invite.

## 6. Gating (tune later)
**Free:** English is fully free — diagnostics, drills, learn/checkpoints, mocks, SRS/review, daily question + streak; Repeated Topics/Marks Map visible; non-English subjects are previews only (5-question preview diagnostic + teasers). **Premium (₦3,000/month):** all subjects, full mocks/SRS/learn, precise score, offline packs, squad creation, parent access. Notifications are in-app only. Parent access uses parent accounts linked to multiple candidates via unique candidate-generated codes.

## 7. DS pairing
Soft pastel = data · Ink outline + lip = tappable · sticker = reward/urgency. Ink 900 text on every pastel. Two stickers max. State always icon + word. Reduced motion + data saver respected.

---

## 8. Locked numeric rules (v1)

Implemented in `packages/shared/src/mechanics.ts` and mirrored in Supabase RPCs; see `docs/backend.md`.

- **XP:** correct drill/checkpoint/review/SRS `+10`; correct diagnostic/mock `+2`; daily challenge complete `+30`; daily goal bonus `+20`. Level `floor(sqrt(xp/100)) + 1` (`100 × (level−1)²` curve).
- **Gems:** daily challenge `+2`; mock complete `+5`; each 7-day streak milestone `+10` + `1` freeze; freeze purchase `20`; hint `5`; reveal `15`. Wrong answers never deduct.
- **Streak:** Africa/Lagos calendar day; gap covered by freezes continues streak, otherwise resets to 1.
- **Mastery:** last 20 attempts; learning `≥1`; practicing `≥5` & `≥50%`; mastered `≥10` & `≥80%`.
- **Readiness:** yield-weighted mastery × consistency (14-day activity, floor 0.5) × soft decay after 3 inactive days (min 0.7).
- **SRS:** miss → 1 day; intervals `1, 3, 7, 16` then `interval × ease`; ease `1.3–2.8`; free cap 20/day.
- **Sessions:** diagnostic 24Q one subject; mock 40Q/subject (English 60), 30 min/subject; free tier 2 mocks/month.
