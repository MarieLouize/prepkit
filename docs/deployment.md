# PrepKit — Deployment

## Topology

- **Web/PWA:** Cloudflare Pages (Vite build output `apps/web/dist`)
- **API:** Render Web Service (`render.yaml`)
- **Database/Auth/Storage:** Supabase
- **Payments:** Paystack
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)

## 1. Supabase

1. Create separate Supabase projects for staging and production.
2. Apply migrations in order or use `supabase db push`:
   ```bash
   DATABASE_URL=postgresql://... npm run db:migrate
   ```
3. Seed content and verify:
   ```bash
   npm run seed
   npm run verify:content
   ```
4. Auth settings:
   - Enable Email provider and set the site URL to the web origin.
   - Enable Google provider if used; add `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Add redirect URLs:
     - `https://<web-domain>/auth/callback`
     - `https://<web-domain>/reset-password`
5. Storage: create a public/active `content-packs` bucket or override `SUPABASE_PACKS_BUCKET`; run `npm run build:packs` after seeding to publish packs.

## 2. API on Render

Deploy from `render.yaml` for staging (`develop`) and production (`main`). Set:

| Variable | Required | Notes |
|---|---|---|
| `SUPABASE_URL` | yes | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Server-only secret |
| `CORS_ORIGINS` | yes | Comma-separated web origins, e.g. `https://prepkit.pages.dev` |
| `ENABLE_DOCS` | no | `false` in production |
| `PAYSTACK_SECRET_KEY` | yes for billing | Paystack server secret |
| `PAYSTACK_BASE_URL` | yes | `https://api.paystack.co` |
| `FRONTEND_URL` | yes | Web origin for Paystack callback URLs |
| `PORT` | auto | Render injects this |

Health check: `/v1/health`; readiness check: `/v1/health/ready`.
Paystack webhook URL: `https://<api-domain>/v1/payments/paystack/webhook`.

## 3. Web on Cloudflare Pages

- Build command: `npm run build -w @prepkit/web`
- Output directory: `apps/web/dist`
- Environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_API_URL=https://<api-domain>`

`apps/web/public/_redirects` provides SPA fallback and `_headers` sets asset caching.

## 4. Release checks

```bash
npm ci --include=optional
npm run typecheck
npm run test:mechanics
npm run test:api
npm run build:all
API_BASE_URL=https://<api-domain> npm run smoke:api
```

Expected production readiness: `GET /v1/health/ready` returns `ok: true` with 233 topics and 9,297 questions for the current content set.
