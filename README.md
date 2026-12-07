# LessonPlay

> **Bilingual (Vietnamese / English) interactive learning-resource platform** — Nền tảng tạo học liệu tương tác song ngữ (Tiếng Việt / Tiếng Anh) dành cho giáo viên và học sinh.

LessonPlay enables teachers to create interactive classroom activities once and seamlessly play, switch templates, assign to students with zero-PII links, print worksheets, embed into LMS pages, and analyze student results in real time.

---

## 1. Architecture & Technology Stack

- **Framework & Language:** Next.js 16 (App Router), React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4, Radix UI / shadcn-style primitives (`src/components/ui/`).
- **Internationalization (`next-intl`):** Bilingual Vietnamese (`vi`, default at `/` with `localePrefix: 'as-needed'`) and English (`/en/...`), split across modular namespaces (`messages/{vi,en}/{common,player,community,editor,activities,results}.json`).
- **Database, Auth, Storage & Realtime (Supabase):**
  - Idempotent SQL migrations (`supabase/migrations/0001..0004.sql`) with **Row-Level Security (RLS)** enabled on every table.
  - Postgres `BEFORE INSERT` quota trigger enforcing the Basic 3-activity limit (`42501 BASIC_QUOTA_EXCEEDED`) with `FOR UPDATE` row locking.
  - Accent-insensitive full-text search (`tsvector` + GIN + `unaccent`) for both Vietnamese and English.
  - COPPA/FERPA-safe `submissions` table (no student emails, user IDs, or IP addresses) + `SECURITY DEFINER` leaderboard RPCs.
  - Supabase Storage (`activity-media` bucket, SVG blocked) and Supabase Realtime live updates on `/myresults/[id]`.
- **Template & Switch Compatibility Engine:**
  - 7 canonical content schemas (`QUESTION_SET`, `PAIR_SET`, `GROUP_SET`, `ITEM_LIST`, `CLOZE_TEXT`, `SENTENCE_LIST`, `WORD_LIST`) validated with Zod (`src/features/templates/schemas.ts`).
  - **12 active Standard templates** (`match-up`, `quiz`, `flash-cards`, `speaking-cards`, `group-sort`, `complete-the-sentence`, `spin-the-wheel`, `unjumble`, `find-the-match`, `anagram`, `gameshow-quiz`, `open-the-box`) + **22 Pro templates** displayed with Upgrade/Pro badges in the picker and `Show all` switcher.
  - Pure compatibility & lossless/safe adaptation engine (`src/features/templates/compatibility.ts`, `src/features/templates/adapters/`) supporting one-click template switching and `Set as default`.
- **Interactive GameShell & Audio:**
  - Shared `GameShell` state machine (`Loading -> Start -> Playing -> End`) inside a 16:9 stage (`958x556` desktop, full-bleed mobile), `next/dynamic` template loading, Settings engine (timer, pace, mastery, tab-blur anti-cheat, layouts, lives), 3 Visual styles (`Classic`, `Clouds`, `Underwater`), `Default` / Vietnamese-safe `Primary` (`Andika`) fonts, keyboard/tap alternatives for all drag-and-drop interactions, and Web Audio API synthesized SFX (`src/lib/audio/synth.ts`).
- **AI Activity Generator (NVIDIA NIM, OpenAI-compatible):**
  - `POST /api/v1/ai/generate` (Standard+ gated, rate-limited) supports topic/age/language/template prompts or TXT/PDF/DOCX uploads (<= 4 MB, sanitized as untrusted data) using NVIDIA (`NVIDIA_MODEL`, default `nvidia/nemotron-3.5-bolt-e4b`, endpoint `NVIDIA_API_URL`) with Zod-enforced JSON output (reasoning `<think>` blocks are stripped) and an automatic deterministic bilingual mock fallback when `NVIDIA_API_KEY` is unset.
- **Analytics & Printable Worksheets:**
  - `recharts` score distribution chart, per-question accuracy, per-student results, CSV export, QR code sharing (`qrcode`), oEmbed 1.0 (`/api/oembed`), `/embed/[id]`, and `@media print` worksheets (`/resource/[id]/print`).
- **Testing & Quality Gates:**
  - Vitest + React Testing Library (unit & integration suites under `src/**/__tests__` and `tests/integration/`) + Playwright E2E (`tests/e2e/`).

---

## 2. Prerequisites

- **Node.js** `>= 22` (verified on `v26.12.1`)
- **pnpm** `>= 10` (`pnpm 10.34.9`)
- **Docker** + **Supabase CLI** (`pnpm dlx supabase`) — required only if running a full local Postgres/Auth/Storage stack.
  - *Note:* When Supabase env vars are unset, public SSR pages (`/`, `/community`, `/about/*`, `/resource/[id]/[slug]`, `/embed/[id]`, `/teacher/[id]`) and public read APIs gracefully fall back to the deterministic in-repo sample catalog (`src/features/templates/sample-activities.ts`). Authenticated writes and private endpoints return strict HTTP `503` Problem Details until Supabase is configured.

---

## 3. Local Quickstart

### 3.1 Install Dependencies & Configure Environment

```bash
pnpm install
cp .env.example .env.local
```

> On Windows PowerShell: `Copy-Item .env.example .env.local`

### 3.2 Run With Local Supabase (Full Auth, DB, Storage & Realtime)

Ensure Docker Desktop is running, then initialize local Supabase, apply all migrations, and run the idempotent seed script:

```bash
pnpm dlx supabase start
pnpm dlx supabase db reset
pnpm seed
```

Copy the local API URL, `anon` key, and `service_role` key printed by `supabase start` into `.env.local`:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<local-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<local-service-role-key>
```

### 3.3 Start Development Server & Verify

```bash
pnpm dev        # Start Next.js dev server on http://localhost:3000
pnpm check      # Run ESLint (--max-warnings 0), TypeScript strict check, Vitest, and Next.js production build
pnpm test:e2e   # Run Playwright end-to-end tests against production server
```

### 3.4 Available Scripts (`package.json`)

| Script | Purpose |
| :--- | :--- |
| `pnpm dev` | Start Next.js dev server (`--turbopack`) |
| `pnpm build` | Build production Next.js bundle |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint with `--max-warnings 0` |
| `pnpm typecheck` | Run `tsc --noEmit` (strict mode) |
| `pnpm test` | Run Vitest unit + integration tests (`src/` + `tests/integration/`) |
| `pnpm test:e2e` | Run Playwright browser tests (`tests/e2e/`) |
| `pnpm check` | Run `lint` -> `typecheck` -> `test` -> `build` |
| `pnpm seed` | Run idempotent `supabase/seed.ts` |

---

## 4. Demo Accounts & `NEXT_PUBLIC_DEMO_MODE`

Running `pnpm seed` creates 3 pre-confirmed demo teacher accounts, 40+ bilingual public activities across all 12 Standard templates, and 2 sample assignments (`DEMO1001`, `DEMO1002`) with 12+ student submissions:

| Tier | Email | Password | Seeded State |
| :--- | :--- | :--- | :--- |
| **Basic** | `basic@demo.local` | `DemoBasic123!` | `Cô Lan (Basic)` — 2/3 activities used (ready to test quota limit on the 4th) |
| **Standard** | `standard@demo.local` | `DemoStandard123!` | `Thầy Minh (Standard)` — unlimited activities, AI generator, printables, Community search |
| **Pro** | `pro@demo.local` | `DemoPro123!` | `Cô Hương (Pro)` — verified creator, all Standard + Pro entitlements |

### `NEXT_PUBLIC_DEMO_MODE` Behavior
- Set `NEXT_PUBLIC_DEMO_MODE=true` **only in local or staging demos** to reveal the header **Demo Plan Switcher** UI and enable `POST /api/v1/demo/plan`.
- Set `NEXT_PUBLIC_DEMO_MODE=false` (the default) in **production**. When not `"true"`, the demo UI is hidden and `/api/v1/demo/plan` strictly returns HTTP `404` RFC 9457 Problem Details (`DEMO_MODE_DISABLED`).

---

## 5. 5-Minute Demo Walkthrough

1. **Public Site & Bilingual Routing (`0:00 – 0:45`)**
   - Visit `/` (Vietnamese default) and switch to `/en` via the header/footer locale switcher.
   - Explore `/features`, `/about` (COPPA/FERPA trust badges), `/about/template/quiz`, and `/price-plans/school` (interactive teacher-count slider).
2. **Community & Player + Switch Engine (`0:45 – 2:00`)**
   - Open `/community`, browse by localized Age/Subject/Topic tags, and open a sample activity (`/resource/30000000-0000-4000-8000-000000000001/prepositions-of-place-in-on-under`).
   - Play through `Start -> Playing -> End`, toggle Visual Styles (`Classic`, `Clouds`, `Underwater`) & Sound SFX, then click **Gameshow quiz** in the right-hand **Switch template** sidebar to see instant live content adaptation, and click **Show all** to inspect locked Pro templates.
   - Inspect **Share**, **Embed** (`/embed/[id]`), and **Printable** (`/resource/[id]/print`, Standard+ gated).
3. **Basic Quota & Studio Creation (`2:00 – 3:15`)**
   - Log in at `/account/login` as `basic@demo.local` / `DemoBasic123!`.
   - Open `/myactivities` to observe the `2 / 3` quota bar, create a 3rd activity at `/create` (using drag-and-drop or keyboard/tap item reordering), and confirm creating a 4th triggers the Basic quota upgrade gate (enforced both in `src/lib/entitlements.ts` and the Postgres trigger).
4. **AI Generator & Standard Features (`3:15 – 4:15`)**
   - Switch to `standard@demo.local` / `DemoStandard123!` (or use the Demo Plan Switcher when `NEXT_PUBLIC_DEMO_MODE=true`).
   - On `/create`, click **Generate with AI**, enter a bilingual topic or upload a `.txt`/`.pdf`/`.docx` (<= 4 MB), preview the generated draft, apply it to the editor, and publish via **Make Public** with required tags.
5. **Student Assignment & Real-time Analytics (`4:15 – 5:00`)**
   - From an activity's player page, click **Set Assignment** -> share `/play/<code>` (or test seeded `/play/DEMO1001` / `/play/DEMO1002` in an incognito window without logging in).
   - Submit a student attempt and inspect `/myresults` -> `/myresults/[id]` to view KPIs, the Recharts score distribution chart, per-question accuracy, per-student scores, CSV export, and live Supabase Realtime submission updates.

---

## 6. Security & Compliance Highlights

- **Security Headers (`next.config.ts`):**
  - All standard routes enforce `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy` with `frame-ancestors 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and restrictive `Permissions-Policy`.
  - Embed routes (`/embed/:path*` and `/:locale/embed/:path*`) omit `X-Frame-Options` and set `frame-ancestors *` so teachers can embed activities cleanly into external LMS pages.
- **No-PII Student Submissions:** Student play routes (`/play/[code]`) require no account and never collect emails or user IDs.
- **Error Format:** API routes return standardized RFC 9457 `application/problem+json` errors (`src/lib/problem-details.ts`).

---

## 7. Key Documentation

- `docs/PLAN.md` — Milestone tracker (M0–M10)
- `docs/DECISIONS.md` — Architectural & environment decisions log
- `docs/HANDOFF.md` — Deployment checklist & remaining human setup steps
- `docs/design.md` — UI/UX & visual design specification
