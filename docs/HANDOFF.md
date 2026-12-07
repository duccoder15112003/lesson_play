# LessonPlay — Deployment & Human Handoff Guide

> **Status:** Implementation complete (M0–M10); ready for cloud provisioning and production deployment.

---

## 1. What Is Already Implemented & Locally Verified

All application code, database migrations, seed scripts, security headers, and automated verification suites have been implemented in `c:\Users\ADMIN\Desktop\workwall`:

1. **Core Domain, Templates & Entitlements:**
   - Zod-validated content schemas (`QUESTION_SET`, `PAIR_SET`, `GROUP_SET`, `ITEM_LIST`, `CLOZE_TEXT`, `SENTENCE_LIST`, `WORD_LIST`) in `src/features/templates/schemas.ts` with `SafeMediaUrlSchema` SSRF/XSS URL validation.
   - 34-template registry (`12` active Standard + `22` locked Pro templates) in `src/features/templates/registry.ts`.
   - Pure template compatibility & content adaptation engine (`src/features/templates/compatibility.ts`, `src/features/templates/adapters/*`), scoring & settings engine, and pure entitlements matrix (`src/lib/entitlements.ts`).
2. **Database Schema, RLS, Quota & Seed (`supabase/`):**
   - 4 idempotent SQL migrations (`supabase/migrations/0001_extensions_and_references.sql` through `0004_storage_and_realtime.sql`) covering `templates`, `visual_styles`, `profiles` (+ signup trigger & `public_profiles` view), `folders`, `activities` (+ `unaccent` GIN FTS + `BASIC_QUOTA_EXCEEDED` `BEFORE INSERT` trigger with `FOR UPDATE` lock), `tags`, `activity_tags`, `likes`, `bookmarks`, `assignments`, `submissions` (no PII), `rate_limits` (+ `check_and_increment_rate_limit` RPC), `activity-media` Storage bucket (SVG blocked), and Realtime publication for `submissions`.
   - Idempotent `pnpm seed` script (`supabase/seed.ts`) creating 3 demo teachers, localized tags, 40+ bilingual public activities across all 12 Standard templates, and 2 assignments (`DEMO1001`, `DEMO1002`) with 12+ student submissions.
3. **Interactive Player, Studio, Community, Assignments & AI:**
   - Bilingual `next-intl` routing (`vi` default at `/`, `en` at `/en/...`), marketing & pricing routes (`/`, `/features`, `/about`, `/about/template/[slug]`, `/price-plans`, `/price-plans/school`), auth routes (`/account/login`, `/account/basicsignup`, `/account/settings`, `/auth/callback`).
   - `GameShell` (`Loading -> Start -> Playing -> End`), 12 dynamically loaded Standard templates with keyboard/tap DnD alternatives and `>= 44x44px` touch targets, 3 Visual styles (`Classic`, `Clouds`, `Underwater`), Web Audio synthesized SFX, `SwitchTemplateSidebar`, `ShareModal` (QR + social), `EmbedModal` + `/embed/[id]` + `/api/oembed`, `SetAssignmentModal`, `/resource/[id]/print`.
   - `/community`, `/teacher/[id]`, `/create` (studio editor + `POST /api/v1/ai/generate` with NVIDIA NIM + deterministic mock fallback + 4 MB TXT/PDF/DOCX extraction), `/myactivities` (folders + visibility + Make Public + 3-item Basic quota bar), `/play/[code]`, `/myresults` & `/myresults/[id]` (Recharts distribution, per-question & per-student breakdown, CSV export, Realtime updates).
4. **Security Headers (`next.config.ts`):**
   - Negative-lookahead `/((?!embed|vi/embed|en/embed).*)` enforces `X-Frame-Options: SAMEORIGIN` and `Content-Security-Policy` with `frame-ancestors 'self'`.
   - `/embed/:path*` and `/:locale/embed/:path*` enforce `Content-Security-Policy` with `frame-ancestors *` and omit `X-Frame-Options`.
5. **Local Verification Passed:**
   - `pnpm check` (`eslint . --max-warnings 0`, `tsc --noEmit`, `vitest run` including `src/**/*.test.*` and `tests/integration/**/*.test.*`, and `next build`).
   - Playwright Chromium installed (`pnpm exec playwright install chromium`) and E2E tests verified against local production server (`pnpm test:e2e`).

---

## 2. What Was Skipped Locally Due to Environment Constraints

1. **Local Docker / Live Postgres Execution (`supabase start`, `supabase db reset`, `pnpm seed`, live RLS tests):**
   - The Docker Desktop Linux engine daemon is stopped in the local development machine (`docker info` fails with missing `dockerDesktopLinuxEngine` pipe).
   - Consequently, `tests/integration/rls.test.ts` probes Supabase reachability and explicitly skips live Postgres assertions when `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are unreachable (never faking a pass).
2. **Live Cloud Deployment & OAuth Verification:**
   - No Supabase Cloud project, Vercel project, Google OAuth client credentials, or live `NVIDIA_API_KEY` were provisioned during implementation.
3. **Full Smoke E2E ran in offline-fallback mode only:**
   - Without Supabase, `tests/e2e/smoke-and-a11y.spec.ts` exercises login → create → play → switch → assign → submit → results against intercepted API routes. The live branch (seeded `standard@demo.local`) must be re-run after Step 4 below with real credentials.

## 2b. Late Fix (post-M10 final gate)

- Compatibility engine now dry-runs the adapter and Zod-validates the result before reporting a template as compatible (`ADAPTATION_FAILED` reason). Previously some Pro targets (e.g. `QUESTION_SET → whack-a-mole`, `ITEM_LIST → matching-pairs`, `WORD_LIST → word-magnets`) and too-short `CLOZE_TEXT → unjumble` were offered but would throw. Routing logic moved to `src/features/templates/adapters/schema-routing.ts` to avoid an import cycle.

---

## 3. Environment Variables Reference

Verified against `src/lib/public-env.ts`, `src/lib/env.ts`, and `.env.example`:

| Variable | Scope | Required | Default / Notes |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Public | Yes | `http://localhost:3000` locally; set to production URL (e.g., `https://lessonplay.vercel.app`) |
| `NEXT_PUBLIC_DEMO_MODE` | Public | Yes | **Must be `false` in production.** Set `true` only in local/staging demos to enable Demo Plan Switcher UI & `/api/v1/demo/plan` |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | For live DB/Auth | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | For live DB/Auth | Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | For seed & submissions | Supabase `service_role` secret key (**never** expose to client) |
| `NVIDIA_API_KEY` | **Server-only** | Optional | NVIDIA NIM API key (build.nvidia.com); falls back to deterministic bilingual mock generator when unset |
| `NVIDIA_MODEL` | **Server-only** | Optional | Defaults to `nvidia/nemotron-3.5-bolt-e4b` |
| `NVIDIA_API_URL` | **Server-only** | Optional | Defaults to `https://integrate.api.nvidia.com/v1/chat/completions` (must be https) |

---

## 4. Exact Remaining Human Setup Steps

Follow these steps in order to take LessonPlay live:

### Step 1: Create & Link a Supabase Cloud Project
1. Sign in to [Supabase Dashboard](https://supabase.com/dashboard) and create a new project (recommended region near target users, e.g., Singapore `ap-southeast-1`).
2. Save the **Project Reference ID**, **Project URL**, **`anon` public key**, and **`service_role` secret key**.
3. Link your local CLI to the cloud project:
   ```bash
   pnpm dlx supabase login
   pnpm dlx supabase link --project-ref <your-project-ref>
   ```

### Step 2: Push Database Migrations (`0001..0004.sql`)
Apply all 4 idempotent migrations (`0001_extensions_and_references.sql`, `0002_core_tables.sql`, `0003_rls_and_quota.sql`, `0004_storage_and_realtime.sql`) to your cloud database:
```bash
pnpm dlx supabase db push
```
*(After pushing, you can also run the live RLS integration suite against your staging Supabase project by supplying `.env.local` credentials and running `pnpm test`.)*

### Step 3: Configure Google OAuth & Auth Redirect URLs
1. In Google Cloud Console, create an **OAuth 2.0 Web Client** with authorized redirect URI:
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
2. In Supabase Dashboard -> **Authentication -> Providers -> Google**, enable Google and paste the Client ID & Client Secret.
3. In Supabase Dashboard -> **Authentication -> URL Configuration**:
   - Set **Site URL** to your production domain (e.g., `https://your-domain.vercel.app`).
   - Add **Redirect URLs**:
     - `https://your-domain.vercel.app/auth/callback`
     - `http://localhost:3000/auth/callback` (for local testing)

### Step 4: Seed Initial Bilingual Catalog & Demo Data (Optional / Recommended Once)
Create `.env.local` temporarily with your target Supabase URL and `SUPABASE_SERVICE_ROLE_KEY`, then run the idempotent seed script once:
```bash
pnpm seed
```
This populates the localized tags, 40+ original bilingual activities across all 12 Standard templates, 2 sample assignments (`DEMO1001`, `DEMO1002`), and 3 demo teacher accounts (`basic@demo.local`, `standard@demo.local`, `pro@demo.local`).
> **Security Note:** If seeding a public production database, delete or rotate passwords on the `@demo.local` accounts if you do not want public demo logins enabled in production.

### Step 5: Configure Vercel Project & Environment Variables
1. Import the repository into Vercel (Framework Preset: **Next.js**, Install Command: `pnpm install`, Build Command: `pnpm build`).
2. Add Environment Variables in Vercel (**Production**):
   - `NEXT_PUBLIC_APP_URL` = `https://your-domain.vercel.app`
   - `NEXT_PUBLIC_DEMO_MODE` = `false` (**strictly `false` in production**)
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `<anon-key>`
   - `SUPABASE_SERVICE_ROLE_KEY` = `<service-role-key>` (mark as Sensitive / Server-only)
3. *(Optional)* Add `NEXT_PUBLIC_DEMO_MODE=true` only on **Preview** deployments if stakeholders need the Demo Plan Switcher during QA.

### Step 6: Optionally Enable Live NVIDIA AI Generation
To switch `/api/v1/ai/generate` from the deterministic mock generator to live NVIDIA generation, add in Vercel (mark the key Sensitive, targets Production + Preview):
- `NVIDIA_API_KEY` = `<your-nvidia-api-key>`
- `NVIDIA_MODEL` = `nvidia/nemotron-3.5-bolt-e4b` (optional)
- `NVIDIA_API_URL` = `https://integrate.api.nvidia.com/v1/chat/completions` (optional)

### Step 7: Post-Deploy Smoke & Security Header Verification
After deploying to production, verify live endpoints and headers:

1. **Health check:**
   ```bash
   curl -sS https://your-domain.vercel.app/api/health
   ```
   Confirm `"status":"ok"` and `"supabaseConfigured":true`.
2. **Demo mode lock check (`NEXT_PUBLIC_DEMO_MODE=false`):**
   ```bash
   curl -i -X POST https://your-domain.vercel.app/api/v1/demo/plan -H "Content-Type: application/json" -d '{"planTier":"pro"}'
   ```
   Confirm HTTP `404` (`application/problem+json`).
3. **Clickjacking / Embed security header check:**
   ```bash
   curl -I https://your-domain.vercel.app/
   curl -I https://your-domain.vercel.app/resource/30000000-0000-4000-8000-000000000001/prepositions-of-place-in-on-under
   curl -I https://your-domain.vercel.app/embed/30000000-0000-4000-8000-000000000001
   curl -I https://your-domain.vercel.app/en/embed/30000000-0000-4000-8000-000000000001
   ```
   - Standard routes (`/`, `/resource/...`) MUST return `X-Frame-Options: SAMEORIGIN` and `Content-Security-Policy` containing `frame-ancestors 'self'`.
   - Embed routes (`/embed/...`, `/en/embed/...`) MUST NOT return `X-Frame-Options` and MUST return `Content-Security-Policy` containing `frame-ancestors *`.
4. **Core user flow smoke test:**
   - Sign up / log in with Google OAuth and email/password (`/account/login`).
   - Create an activity in `/create` (test media upload to `activity-media` and AI generator).
   - Open an assignment at `/play/DEMO1001` in an incognito browser, submit a score, and confirm live update on `/myresults`.

---

## 5. Subscription Removal Update

- All subscription paywalls, pricing links, promo banners, `DemoPlanSwitcher`, `/api/v1/demo/plan`, Basic 3-activity quota banners/enforcement, and locked Pro template cards have been removed.
- Legacy `/price-plans` and `/price-plans/school` routes redirect cleanly to `/`.
- Push `supabase/migrations/0005_remove_basic_quota.sql` along with `0001..0004.sql` when provisioning Supabase so the DB trigger matches unlimited activity creation.
