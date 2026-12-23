# PrepKit — Data Pipeline

**Version:** 0.1 · **Status:** Planning · **Goal:** turn past questions into the Marks Map + learn/drill/simulator content.

---

## 1. Principle

The **official JAMB syllabus is the source of truth** for what can be tested; **past questions are the weighting** (what actually repeats). Do not derive the syllabus from questions alone — that misses newly added topics. Hybrid = accurate + insight-rich.

## 2. Assets produced

- **Marks Map** — topic × year concentration, yield %, recency-weighted score, trend.
- **Learn nodes** — syllabus topics with concept content, diagrams, checkpoints.
- **Question bank** — structured, tagged, answer-verified items for drills + simulator.
- **Content packs** — offline bundles (lite / full) per subject.

## 3. Source hierarchy

| Layer | Source | Role |
|---|---|---|
| Syllabus | Official JAMB syllabus (per subject, current edition) | Authoritative topic tree |
| Past questions | JAMB past papers, licensed/scan corpora | Frequency + practice |
| Statistics | JAMB/published score distributions | Percentile bootstrap, score bands |
| Explanations | Generated from Atlas units + human review | Review engine content |
| Supplements | Textbooks/NERDC where needed | Accuracy checks |

Record source + edition/date for every claim and every question.

## 4. Pipeline stages

```
Acquire → Extract/OCR → Normalize → Verify answers → Map to syllabus
        → Generate explanations → Build Marks Map → Package offline
```

1. **Acquire** — collect syllabus PDFs and past-question PDFs/scans per subject/year. Track provenance and license.
2. **Extract / OCR** — text PDFs via extraction; scans via OCR; structure into question blocks.
3. **Normalize** — split into `stem`, `options[4]`, `answer`, `year`, `subject`; clean typography; dedupe near-identical items (similarity threshold).
4. **Verify answers** — answer keys are the #1 quality risk. Combine source keys + expert/crowd check; flag conflicts; never ship unverified keys.
5. **Map to syllabus** — LLM-assist (reuse `AcePadi/CMS_PIPELINE_V2` tagging patterns) → topic/subtopic, plus human spot-review. Store confidence.
6. **Generate explanations** — LLM drafts grounded in Atlas units; human review before publish.
7. **Build Marks Map** — aggregate counts per topic/year; compute yield, recency weight, trend, difficulty proxy.
8. **Package** — compress into lite/full offline packs with versioned manifests.

## 5. Schemas

### Question record
```jsonc
{
  "id": "PK-BIO-Q-000123",
  "subject": "BIO",
  "year": 2019,
  "stem": "…",
  "options": { "A": "…", "B": "…", "C": "…", "D": "…" },
  "answer": "C",
  "answerConfidence": 0.98,
  "topicId": "PK-BIO-T-014",
  "subtopicId": "PK-BIO-T-014-02",
  "mappingConfidence": 0.91,
  "difficulty": 0.42,
  "explanationId": "PK-BIO-E-000123",
  "source": { "doc": "bio_2019.pdf", "page": 12 },
  "status": "verified"
}
```

### Topic record
```jsonc
{
  "id": "PK-BIO-T-014",
  "subject": "BIO",
  "name": "Cell division",
  "subtopics": ["mitosis", "meiosis", "significance"],
  "prerequisites": ["PK-BIO-T-010"],
  "syllabusRef": { "edition": "2026", "section": "…" }
}
```

### Marks Map cell
```jsonc
{
  "topicId": "PK-BIO-T-014",
  "year": 2019,
  "questionCount": 4,
  "marks": 4,
  "yieldPct": 0.087,
  "recencyWeighted": 0.092,
  "trend": "rising" // rising | stable | declining | retired
}
```

### Content pack manifest
```jsonc
{
  "subject": "BIO",
  "edition": "2027.1",
  "tier": "lite", // lite | full
  "bytes": 10485760,
  "topics": ["PK-BIO-T-014"],
  "questionIds": ["PK-BIO-Q-000123"],
  "checksum": "sha256:…"
}
```

## 6. Marks Map math

- `yieldPct(topic) = questions(topic) / questions(subject)` over window.
- `recencyWeighted` = weighted sum with recent years weighted higher (e.g., linear or exponential decay).
- `trend` = compare recent-k-year share vs prior-k-year share.
- **Headline insight:** "20% of topics ≈ 62% of marks" (compute per subject; don't hardcode).
- **Gap overlay:** `studentMastery(topic)` from drill/simulator performance vs `yieldPct` → prioritised study plan.

## 7. Quality controls

- Answer-key conflict log; block publish until resolved.
- Mapping confidence thresholds; queue low-confidence for human review.
- Dedupe threshold to avoid inflated frequency counts.
- Version every pack; change to syllabus/edition triggers impact review.
- Spot-audit sample of questions + explanations each release.

## 8. Legal / copyright

- Past questions are exam material with unclear redistribution rights. **Primary use: analytics** (counts, frequency) and **original practice items** generated from concepts.
- Keep verbatim review behind a "past paper" framing or paraphrase stems; avoid mass verbatim republication.
- Respect source-site terms when acquiring; prefer licensed/official corpora.
- Publish a clear "not affiliated with JAMB" notice.

## 9. Outputs → product surfaces

- Marks Map → **Map** screen + share cards + SEO pages.
- Question bank → **topic drills** + **simulator** + **review queue**.
- Explanations → **review** + **learn** checkpoints.
- Content packs → **offline** lite/full downloads.

## 10. Implementation notes

- Reuse the existing CMS/LLM tagging pipeline for syllabus mapping + explanation drafts.
- Store authoritative data in Postgres/Supabase online; ship compressed JSON packs to clients (IndexedDB).
- Version and diff packs for delta updates to conserve data.
- Start with **Biology** end-to-end as the vertical slice; replicate to English, then sciences.
