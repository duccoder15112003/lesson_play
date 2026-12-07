# LessonPlay — Autonomous & Environment Decisions Log

## 2026-12-07 — M0: Environment, Git & Skills Setup

### 1. Environment Facts
- **OS / Shell:** Windows (`PowerShell 5.1` for tool execution).
- **Runtime & Package Manager:** `node v26.12.1`, `pnpm 10.34.9`, `git 2.55.0.windows.5`, `docker 29.8.2` (daemon stopped during M0), `pnpm dlx supabase 3.5.0`.
- **Git Isolation:** Parent directory (`Desktop`) contained an unrelated `.git` folder. Executed `git init -b main` directly inside `c:\Users\ADMIN\Desktop\workwall` so all commits and `.gitignore` rules are strictly scoped to this project.
- **Design Doc Sync:** Preserved original `design.md` at repository root and copied it to `docs/design.md`.

### 2. Workspace Skills Verification
1. **`ui-ux-pro-max`**:
   - Command run: `npx --yes skills add nextlevelbuilder/ui-ux-pro-max-skill --agent antigravity --yes`
   - Outcome: Exited `0`. The CLI placed skills into `.agents\skills\ui-ux-pro-max\` (along with 6 sibling skills from the repo). Copied `ui-ux-pro-max` into `.agent/skills/ui-ux-pro-max/` per `SPEC.md` §1.2 and removed the 6 unused sibling skills (`banner-design`, `brand`, `design`, `design-system`, `slides`, `ui-styling`) to keep the skills directory minimal and avoid Snyk-flagged unused artifacts.
   - Verified path: `.agent/skills/ui-ux-pro-max/SKILL.md` (18,364 bytes, valid frontmatter + design intelligence rules).
2. **`clean-code`**:
   - Created `.agent/skills/clean-code/SKILL.md` encoding the project's mandatory clean-code standards: pure domain separation (zero `react`/`next`/`@supabase/*` imports in domain modules), TypeScript `strict: true` + `noUncheckedIndexedAccess: true` + zero `any`, Zod validation at all boundaries, constants/enums over magic literals, RFC 9457 Problem Details + structured JSON logging (`src/lib/logger.ts`), WCAG 2.2 AA compliance, and Conventional Commits after green `pnpm check`.
   - Verified path: `.agent/skills/clean-code/SKILL.md`.

### 3. Autonomous Technical Decisions (M0)
- **Tailwind CSS Setup:** Configured Tailwind CSS with `@tailwindcss/postcss` and CSS design tokens in `src/app/globals.css` matching `design.md` §2.2 verbatim, plus `@media print` utility rules for worksheet printing.
- **Root Layout & i18n Routing:** `src/app/layout.tsx` acts as a minimal passthrough (`children`) while `src/app/[locale]/layout.tsx` owns `<html lang={locale}>`, `<body>`, `NextIntlClientProvider`, and font classes (`Nunito` + `Andika` for Vietnamese-safe Primary font). `next-intl` uses `localePrefix: 'as-needed'` with `defaultLocale: 'vi'` and `locales: ['vi', 'en']`, merging split namespace files `messages/{locale}/{common,player,community,editor,activities,results}.json`.
- **Security Headers (`next.config.ts`):** Configured negative-lookahead source `'/((?!embed|vi/embed|en/embed).*)'` with `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'`, while `/embed/:path*` and `/:locale/embed/:path*` omit `X-Frame-Options` and use `frame-ancestors *;`.


## 2026-12-07 — M2: Database Schema, RLS, Auth, Core Activity Service & Seed

### 1. Local Docker / Supabase CLI Check
- **Command run:** `docker info`
- **Outcome:** Exited `1` (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.`). Docker Desktop Linux engine daemon is stopped in this environment, so `supabase start` / `supabase db reset` / `pnpm seed` could not be executed against a local container during M2.
- **Mitigation & Verification:**
  - All 4 idempotent SQL migrations (`supabase/migrations/0001..0004.sql`), `supabase/config.toml`, and `supabase/seed.ts` were authored and verified against `src/features/templates/{registry,sample-activities}.ts` and `src/lib/supabase/types.ts`.
  - `tests/integration/rls.test.ts` automatically probes Supabase reachability and skips with an explicit diagnostic warning when Postgres is unreachable (never faking a pass), while exercising real multi-user RLS, Basic 3-activity quota trigger, profile escalation blocking, and `SECURITY DEFINER` leaderboard RPCs as soon as a live/local Supabase instance is configured.
  - `src/lib/public-env.ts` & `src/lib/env.ts` support unconfigured local builds and offline unit testing cleanly while preserving strict `503` Problem Details on authenticated mutations/private reads when Supabase is unconfigured.

### 2. Autonomous Technical Decisions (M2)
- **Client vs Server Env Split:** Split `getPublicEnv()` / `isSupabaseConfigured()` / `isDemoMode()` into `src/lib/public-env.ts` (browser- and middleware-safe) and re-exported them alongside `getServerEnv()` in `src/lib/env.ts` (`import 'server-only'`), preventing Next.js bundler/Vitest `server-only` errors in client components and standalone CLI `tsx supabase/seed.ts`.
- **Idempotent Seed & Basic Quota Trigger:** Because Postgres executes `BEFORE INSERT` triggers before `ON CONFLICT DO UPDATE`, `supabase/seed.ts` checks existing activity IDs and updates existing rows rather than running `INSERT ... ON CONFLICT`, ensuring `pnpm seed` remains idempotent even if `basic@demo.local` reaches its 3-activity limit.
- **Open-Redirect Hardening:** Extracted `sanitizeInternalRedirectPath` into `src/features/auth/redirect.ts` (shared by `/auth/callback` and `/account/login`) so Next.js `route.ts` exports remain strictly HTTP handlers and external/protocol-relative redirects are rejected.

## 2026-12-07 — M10: Integration Tests, Playwright Chromium & Deployment Preparation

### 1. Playwright Browser Verification & Installation
- **Check Command:** `pnpm exec playwright --version` (`Version 1.65.2`). Local `%LOCALAPPDATA%\ms-playwright` cache was absent.
- **Install Command:** `pnpm exec playwright install chromium`
- **Outcome:** Exited `0`. Installed Chrome for Testing `159.0.8154.6` (`chromium-1255`), `chromium_headless_shell-1255`, `ffmpeg-1013`, and `winldd-1007` into `C:\Users\ADMIN\AppData\Local\ms-playwright`.

### 2. Test & CSP Decisions
- **Vitest Integration Inclusion (`vitest.config.ts`):** Added `tests/integration/**/*.test.{ts,tsx}` to `test.include` so `pnpm test` and `pnpm check` automatically execute `tests/integration/api-public.test.ts` and `tests/integration/rls.test.ts` (with `rls.test.ts` gracefully skipping when Docker/Supabase is unreachable).
- **Local Supabase CSP Support (`next.config.ts`):** Preserved the strict `SPEC.md` §5.3 production CSP (`frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN` everywhere except `/embed/:path*` and `/:locale/embed/:path*` with `frame-ancestors *`), while dynamically appending local `http://localhost:*` / `http://127.0.0.1:*` Supabase origins only when `NEXT_PUBLIC_SUPABASE_URL` explicitly targets localhost/loopback.


## Subscription Removal (All Features Free)
- **Decision:** Removed all subscription tiers, paywalls, Basic 3-activity quota, promo banner, pricing pages, and demo plan switcher so every user has unrestricted access to all implemented features.
- **Guest vs. Authenticated:** Guests can browse, search Community, play activities, switch templates, customize Visual Styles/Fonts/Activity Settings while playing, embed, and print worksheets (`/resource/[id]/print`). Write actions (`Create`, `Fork`, `Like/Bookmark`, `Set Assignment`, `Generate With AI`) still require a free signed-in account for ownership and API rate-limit protection.
- **Unimplemented 22 Pro Templates:** Hidden from `TemplatePicker` and `SwitchTemplateSidebar` so users only see the 12 fully playable templates without locked/upgrade prompts.
- **Database Migration:** Added `supabase/migrations/0005_remove_basic_quota.sql` to drop `trg_activities_enforce_basic_quota` and `enforce_basic_activity_quota()`. Rollback by re-applying lines 115–155 of `0003_rls_and_quota.sql`.
