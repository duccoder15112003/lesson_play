# LessonPlay — Milestone Plan (M0–M10)

> Authoritative specification: `SPEC.md` and `docs/design.md`.

## Milestone Tracker

- [x] **M0 — Foundation, Skills & Repo Bootstrap**
  - Independent `git init -b main`, `.gitignore`, `docs/design.md`, `docs/PLAN.md`, `docs/DECISIONS.md`
  - Workspace skills (`.agent/skills/ui-ux-pro-max/SKILL.md` & `.agent/skills/clean-code/SKILL.md`)
  - Next.js App Router, React 19, TypeScript strict, Tailwind CSS, `next-intl`, shadcn/ui primitives, Vitest, Playwright, ESLint
  - `src/config/brand.ts`, `src/i18n/{routing,request}.ts`, initial `messages/{vi,en}/*.json`, `src/app/globals.css`, `src/lib/utils.ts`, `next.config.ts`
- [x] **M1 — Core Domain Contracts**
  - Content schemas (`schemas.ts`), 34-template registry (`registry.ts`), compatibility & adapters, settings engine, scoring, entitlements (`can`), Web Audio synth, countries, Problem Details, sample bilingual catalog, Vitest unit tests
- [x] **M2 — Database Migrations, RLS, Auth, Core Activity Service & Seed**
  - `supabase/config.toml`, `supabase/migrations/0001..0004.sql`, `supabase/seed.ts`, `src/lib/{env,public-env,logger,rate-limit,supabase/*}`, `src/middleware.ts`, auth callback & `/account/{login,basicsignup,settings}` pages, `src/features/activities/service.ts`, `/api/health`, `/api/v1/tags`, `/api/v1/demo/plan`, RLS integration tests (`tests/integration/rls.test.ts`) & unit tests
- [x] **M3 — Shell Layout, Illustrations, Gating Modals & Public Marketing + Pricing**
  - `SiteHeader`, `PromoBanner`, `CookieConsent`, `SiteFooter`, `DemoPlanSwitcher`, custom SVG illustrations, gating modals, `/`, `/features`, `/about`, `/about/template/[slug]`, `/price-plans`, `/price-plans/school`
- [x] **M4 — Interactive GameShell, Visual Styles & All 12 Standard Templates**
  - `GameShell` (`Loading -> Start -> Playing -> End`), `VisualStyleBackdrop` (`classic`, `clouds`, `underwater`), dynamic-imported 12 Standard templates with keyboard/tap DnD alternatives & `>= 44x44px` targets
- [x] **M5 — Activity Player Page, Switch Sidebar, Share/Embed/Assignment Modals & Printables**
  - `PlayerWorkspace`, `SwitchTemplateSidebar`, `ShareModal`, `EmbedModal`, `SetAssignmentModal`, `QrCodeSvg`, `PrintableSheet`, `/resource/[id]/*`, `/embed/[id]`, `/api/oembed`, like/bookmark/fork/leaderboard routes
- [x] **M6 — Community Discovery, FTS Search & Teacher Public Profile**
  - `/community`, `/teacher/[id]`, `/api/v1/community` (Standard+ search gating, `unaccent` FTS, localized tags)
- [x] **M7 — Creator Studio `/create`, Activity CRUD, Media Upload & AI Generator**
  - `TemplatePicker`, `ActivityEditor`, `AiGenerateModal`, `/create`, `/api/v1/activities/**`, `/api/v1/media/upload`, `/api/v1/ai/generate`
- [x] **M8 — My Activities Workspace & Folders**
  - `MyActivitiesClient`, `MakePublicDialog`, `/myactivities`, `/api/v1/folders/**`
- [x] **M9 — Assignments, Student Play, Submissions, My Results & Realtime Leaderboard**
  - `/play/[code]`, `/myresults`, `/myresults/[id]` (KPIs, Recharts distribution, by-question, by-student, CSV export, Realtime), `/api/v1/assignments/**`, `/api/v1/results/**`
- [x] **M10 — Security Headers, Full E2E, Responsive/A11y Audit & Deployment Handoff**
  - `vitest.config.ts` integration test inclusion, `.env.example` & `next.config.ts` security headers verification, Playwright Chromium setup & E2E verification, `README.md`, `docs/HANDOFF.md`
