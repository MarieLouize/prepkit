# PrepKit — Product Plan

**Version:** 0.1 · **Status:** Planning · **First subject:** Biology (JAMB)

---

## 1. Positioning

Not another past-questions app. The promise is **direction under anxiety**:

> *"Stop guessing what to study. Know exactly where the marks are — and prove you can take them."*

- The **Marks Map** is the hook (where the marks are).
- The **Review engine** is the moat (making it stick).
- The **score card** is the growth engine (shareability).

PrepKit sells *score confidence*; it delivers *understanding* (Atlas philosophy) as the means.

## 2. Target market reality

| Reality | Design consequence |
|---|---|
| High anxiety, low confidence | Calm, clarity, "you can still close this" framing; never shame |
| Result-driven | Lead with predicted score, percentile, readiness; understanding is the how |
| Highly competitive | Rankings, squads, percentile, leaderboards |
| Cheap, low-end Android phones | Lightweight; no heavy animation; SVG not video |
| Expensive/fragmented data | Offline-first; compressed content packs; "works without data" |
| Shared devices | Fast profile switch, easy logout, optional PIN |
| Parents hold the money | Parent-legible outcomes + parent view; transfer/USSD/mobile-money rails |
| Fixed exam calendar | Campaigns ride anxiety peaks (registration → mocks → results) |
| Repeaters are the best customers | Higher intent/willingness to pay; concentrate in tutorial centres |

## 3. The unified mental model

**Map → Path → Test → Memory → Share**

- **Map** — Marks Map: topic × year concentration, yield %, trend, your gap.
- **Path** — Learn: micro-lessons, diagrams, checkpoints, topic drills.
- **Test** — Exam simulator: CBT realism, timed, predicted score.
- **Memory** — Review: error log, spaced repetition, second-chance re-tests.
- **Share** — every step emits a shareable artifact (the distribution loop).

Every topic node shows: `yield % → your mastery → learn → drill → review → share`.

## 4. Learn layer (AcePadi-style mechanics, low-end rendering)

Borrow the *economy of habits* (XP, streaks, mastery, ranks), not AcePadi's heavy visuals.

- **Node path / "Today's Path":** syllabus topics as nodes, ordered by `yield × weakness`; daily path = 3 nodes; prerequisites gate locking.
- **Micro-lessons (5–10 min):** concept → worked example → **"how JAMB tests this"** → common misconception. Text + optimized SVG.
- **Inline retrieval checkpoints:** every concept ends in 1–2 questions; misses auto-enter the review queue.
- **Topic drill:** after a lesson, immediately hit that topic's real past questions — Learn feeds Test.
- **Flashcards / SRS decks:** high-yield facts, definitions, processes.
- **Biology interactions:** label-the-diagram, sequence-the-process (mitosis, photosynthesis, digestion), matching. Lightweight SVG, offline.
- **Mastery states:** Not started → Learning → Practicing → **Mastered** (driven by drill performance, not time-on-page).
- **Habits:** streaks (with freezes), daily goal, XP. Forgiving, because anxiety churns under punishment.

**Share artifacts from Learn:** "Mastered 5 high-yield topics," streak card, "beat my topic score."

## 5. Exam simulator

- JAMB-style CBT UI, real timer, subject combos, 4-option format, no negative marking.
- **Post-exam review:** per-question explanation, topic tag, time spent, error type (careless / knowledge gap / time pressure).
- **Predicted score + confidence band** immediately after.
- **Pressure drills:** harder, timed sets on high-yield topics.
- Fully usable offline; results sync when connected.

## 6. Review engine (the moat)

A mock you don't review is entertainment.

- **Error log** auto-populated from every drill/mock → "weak queue."
- **Spaced repetition** (SM-2 style) resurfaces misses before the exam.
- **Second-chance re-tests** on weak high-yield topics only.
- **Score trajectory** — the graph that brings them back: "your predicted score is climbing."
- **Readiness score** rewards consistency, not cramming.

## 7. Retention & FOMO layer (calibrated, ethical)

- Daily question + streak (with freeze).
- **Percentile rank** ("Top 12% of 2027 candidates"); bootstrap with historical JAMB score distributions until cohort data exists.
- **Leaderboards:** national / state / school / **squad**.
- **Countdown** to exam; **cohort stats** ("3,214 candidates mastered this topic this week").
- **Squad competition** — candidates register and travel to exams in groups; the group is the unit.
- **Status artifacts:** badges for mastering high-yield topics; shareable rank cards.
- **Readiness decay** (soft) to create loss aversion — optional, test carefully.

**Guardrail:** every fear trigger is paired with an immediate win. Shame → churn; challenge → retention.

## 8. Distribution baked in (cluster 4) + free tools

Every output is designed to be screenshotted into WhatsApp.

| Loop output | Share artifact |
|---|---|
| Diagnostic / mock | Predicted-score card with percentile |
| Marks Map | "What actually repeats in JAMB Biology" card |
| Daily question | "Beat my streak / score" challenge |
| Squad | Invite link → group leaderboard |
| Readiness | "Day 47 of 120" progress card |
| Free tool | Aggregate-score / cut-off result card |

**Referral unlocks value, not points:** invite 3 friends → unlock premium mocks.

**Free tools (top of funnel + SEO):**
- Aggregate/score calculator
- Cut-off checker (course × university)
- Subject-combination checker
- "Am I ready?" mini diagnostic
- Marks Map preview (free summary → premium full)
- Past-question browser (sampled)

All embeddable as widgets on education blogs; all emit shareable result cards.

## 9. Monetization — monthly + generous freemium

**Principle:** give away the insight and the first win; paywall depth and volume — **at the moment of demonstrated need**, not at signup.

### Free (genuinely useful)
- Full English access: diagnostics, drills, learn/checkpoints, mocks, SRS/review
- Full Marks Map / Repeated Topics visibility (viral/SEO magnet — do not gate the insight)
- Daily question, streak, leaderboards
- Non-English subjects: teasers/previews only (e.g. 5-question preview diagnostic, syllabus/Marks Map preview)
- Shareable score/percentile cards

### Premium (monthly) — ₦3,000/month
- All subjects: full mocks, SRS/review, learn nodes, diagnostics, drills
- Advanced gap analytics, precise predicted score/confidence
- **Offline content packs**
- Squad creation, parent access, priority explanations
- Parent accounts can link to multiple candidates via unique candidate-generated codes; notifications are in-app only
- Cheaper per-student pricing for schools/centres

### Payment rails
- Bank transfer, USSD, Opay/PalmPay/Moniepoint, card optional. **No card required.**

### Paywall moment
Free diagnostic reveals a specific high-yield gap → *"Unlock the fix."* Converts far better than a generic upgrade banner.

## 10. Offline / low-end architecture (decide now)

- **Installable PWA** first (avoids store friction, reuses React skills); native wrapper later if needed.
- **Local-first:** IndexedDB/Dexie for attempts + content; **append-only outbox** synced when online.
- **Content packs:** compressed JSON per subject; **lite pack** (~10MB, high-yield only) and full pack. Optimized SVG/WebP; no default video.
- **Targets:** usable on 1–2GB RAM, Android 8+, small screens.
- **Offline mocks work fully**; scores sync later.
- **Shared-device friendly:** fast profile switch, easy logout, optional PIN.
- **Low-data messaging:** "Works without data after download."

Implication: choose a lightweight frontend path (e.g., React + service worker + Dexie, or a leaner framework) — avoid Framer Motion/particles. Retrofitting offline later is painful, so it is a day-one constraint.

## 11. MVP phases

**Phase 0 — Foundation (day-one constraints)**
- Repo skeleton, PWA shell, offline content-pack format, auth + sync outbox.

**Phase 1 — Data + hook**
- Biology corpus: parse/tag → official syllabus mapping → Marks Map.
- Free diagnostic → predicted score + percentile **share card**.

**Phase 2 — Learn + test**
- Node path + micro-lessons + inline checkpoints + topic drills (offline).
- Simulator + basic review/error log (offline).

**Phase 3 — Viral + retention**
- Challenge-a-friend + squad invite + streak share.
- Leaderboards, countdown, readiness score.

**Phase 4 — Depth + monetization**
- Full SRS, advanced analytics, parent view.
- Free tools + SEO pages + embeddable widgets.
- School/centre dashboards + partner leaderboards.

## 12. Metrics

- **Acquisition:** share clicks, referral k-factor, invite→signup, partner-attributed signups, CAC ≈ 0.
- **Activation:** first diagnostic completed, first share, first 3 learn nodes.
- **Retention:** D7/D30, streak length, weekly mocks, review-queue clearance.
- **Monetization:** free→premium conversion, paywall-moment conversion, ARPU, churn.
- **Learning:** predicted-score lift over time, mastery per high-yield topic.

## 13. Risks & open questions

- **Brand:** "PrepKit" is generic; verify domains/trademarks; fallback lockup "PrepKit JAMB".
- **Copyright:** reproducing past questions verbatim is risky — use corpus for analytics + original practice; see `data-pipeline.md`.
- **Cold-start social proof:** percentile/leaderboards need data — bootstrap with published JAMB distributions.
- **Heavy gamification vs low-end:** keep mechanics, drop the visual weight.
- **Exam-terminal churn:** plan the post-JAMB → Post-UTME/WAEC bridge.
- **Open:** exact free-tier limits; price A/B plan; English as second subject timing; native wrapper necessity.
