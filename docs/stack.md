# PrepKit — Stack

**Version:** 0.1 · **Constraints:** offline-first, low-end Android (1–2GB RAM, Android 8+), developed on Termux.

---

## 1. TL;DR

| Layer | Choice |
|---|---|
| App | React 19 + TypeScript + Vite |
| PWA / offline | `vite-plugin-pwa` (Workbox) + IndexedDB via **Dexie** |
| Local-first sync | Dexie append-only outbox (upgrade path: PowerSync) |
| UI | Tailwind CSS + CSS transitions; inline SVG/SVGO; no Framer Motion |
| Server state | TanStack Query + Zustand |
| Backend | **Supabase** (Auth, Postgres + RLS, Storage, Edge Functions) |
| Data pipeline | Node/TS reusing the AcePadi CMS tagging pipeline; OCR offloaded |
| Payments | **Paystack** (USSD/transfer/mobile money, Naira) |
| Share cards | Client-side Canvas → PNG; Satori OG images for link previews |
| Hosting | Cloudflare Pages + Supabase |
| CI | GitHub Actions (deploys + pipeline/OCR) |
| Native later | **Capacitor** (same web app → APK) |

Package manager: **npm workspaces** (matches AcePadi). Node 20 LTS.

---

## 2. Why these choices

### PWA over React Native / Flutter
Development happens on Termux. RN needs Android SDK + Gradle; Flutter needs its own SDK. Both are painful there. A PWA is pure Node, installable, and **Capacitor** wraps it into an APK later without a rewrite.

### Dexie + outbox over a sync framework
MVP writes are append-only attempts. A pull-to-sync outbox is the simplest correct thing. **PowerSync** (Postgres ↔ local) is the upgrade path if multi-device sync gets complex — do not start there.

### Supabase over building NestJS now
Auth, Postgres, RLS and Storage in days. Add a small NestJS service only when heavy jobs appear. Caveat: `supabase start` needs Docker, which is poor on Termux — **use a hosted dev project**, not local Supabase.

### Paystack over Flutterwave/Stripe
Best Naira developer experience; supports transfer, USSD and mobile money; no card requirement. Stripe does not serve this market well.

---

## 3. Termux guardrails

- Keep the toolchain **JS-only**: Node 20 + npm. No Android SDK, Gradle, or Docker.
- **Offload OCR/tagging** to GitHub Actions or a cheap VPS. Termux can run `tesseract` for small batches but won't scale a full corpus.
- Skip Playwright locally (browser deps); unit-test with **Vitest**, run e2e in CI.
- Vite dev server works fine; keep `node_modules` lean and avoid native addons.

---

## 4. Performance budgets (non-negotiable)

- Initial JS **≤ 150KB gzip**; route-level code-splitting; lazy-load simulator and review.
- Content packs: **lite ~10MB**, full on demand; gzip/brotli JSON; delta updates.
- No default video; SVG diagrams; WebP only when it wins; offline packs cached in IndexedDB + Cache API.
- Device targets: Android 8+, 1–2GB RAM, 360px width.
- Revisit **Preact** (`@preact/preset-vite`, ~35KB saved) only if profiling on a 1GB device shows jank.

---

## 5. Repo layout

```
prepkit/
  package.json            # npm workspaces
  tsconfig.base.json
  apps/web/               # Vite + React PWA (client)
  packages/shared/        # shared types + constants (schemas)
  packages/pipeline/      # Node scripts: parse → tag → Marks Map → pack
  docs/
```

---

## 6. Key libraries

| Concern | Library |
|---|---|
| Offline DB | `dexie` |
| Service worker | `vite-plugin-pwa` |
| Server data | `@tanstack/react-query` |
| Client state | `zustand` |
| Supabase | `@supabase/supabase-js` |
| OCR (server/CI) | `tesseract.js` or system Tesseract |
| Pack compression | `zlib` (gzip) / brotli |
| Charts | hand-rolled SVG (avoid heavy chart libs) |
| Tests | `vitest` (+ Playwright in CI) |
| Pipeline runner | `tsx` |

---

## 7. What we avoid (and why)

- **React Native / Flutter** — Termux friction, heavier runtime.
- **Framer Motion / particles / bioluminescent effects** — kills cheap phones.
- **RxDB / ElectricSQL / Replicache for v1** — over-engineering.
- **A native app before the PWA proves the loop** — Capacitor later.
- **Heavy analytics SDKs** — batch events, send on Wi-Fi; custom events to Supabase for MVP.

---

## 8. Decision log

| ID | Decision |
|---|---|
| S1 | Installable PWA first; Capacitor wrapper later if needed. |
| S2 | Dexie + append-only outbox; PowerSync only if sync gets hard. |
| S3 | Supabase for backend; NestJS only when justified. |
| S4 | Paystack for payments (transfer/USSD/mobile money). |
| S5 | Cloudflare Pages for hosting; GitHub Actions for pipeline/OCR. |
| S6 | React first (velocity); Preact as a measured fallback. |
| S7 | Shared types live in `packages/shared`; pipeline in `packages/pipeline`. |
