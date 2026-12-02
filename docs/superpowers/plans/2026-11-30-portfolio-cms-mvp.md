# Portfolio CMS MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the unused multi-domain challenge tracker in `apps/dashboard` (`dashboard.geraldmanurung.site`) with a 100% private Portfolio CMS featuring in-browser WebP conversion, Supabase Storage uploads, Draft/Publish workflows, and on-demand ISR updates to `apps/web` (`geraldmanurung.site`).

**Architecture:** Purpose-built relational Postgres tables (`site_profile`, `social_links`, `skills`, `projects`, `project_skills`, `certificates`, `about_sections`, `about_section_items`) protected by single-owner `is_owner()` RLS policies, paired with a public `portfolio-media` Supabase Storage bucket. `apps/dashboard` converts raster images to WebP locally in the browser, uses a two-path upload flow (signed URLs for binary media up to 20 MB, server-side sanitization for SVGs up to 512 KB), and triggers `POST /api/revalidate` on `apps/web` whenever published content changes.

**Tech Stack:** Next.js 16.2.9 (App Router), React 19, TypeScript strict, Tailwind CSS v4, Supabase Postgres / Auth / Storage (`@supabase/ssr`, `@supabase/supabase-js`), `react-markdown`, `node:test` (`node --experimental-strip-types --test` on Node v22).

**Spec:** [`docs/superpowers/specs/2026-11-30-portfolio-cms-design.md`](../specs/2026-11-30-portfolio-cms-design.md)

---

## Global Constraints

- Two independent Next.js apps (`apps/web`, `apps/dashboard`), **no npm workspaces**: run `npm` commands from inside the respective app directory only.
- Outbound Postgres ports `5432`/`6543` are blocked: apply SQL migrations via the **Supabase Management API** (`POST https://api.supabase.com/v1/projects/{ref}/database/query`), record versions in `supabase_migrations.schema_migrations`, and regenerate types via `GET https://api.supabase.com/v1/projects/{ref}/types/typescript?included_schemas=public`.
- Dark-only monochrome design system using only the 17 `--color-*` tokens in `globals.css`; never use undefined `--color-text-tertiary` or `--color-border-strong` (use `--color-text-muted` and `--color-border-hover`).
- MVP-first functional UI: plain tables/forms and up/down ordering buttons rather than bespoke animations or drag-and-drop polish.
- Single-owner security boundary: preserve `private.app_config` (`owner_github_id`), `public.owner_id()`, and `public.is_owner()` (`coalesce(..., false)`), re-check `isOwner(user)` in `(admin)/layout.tsx` and every Server Action / Route Handler; never trust `user_metadata`.
- `apps/dashboard` is 100% private: no `(public)/` route group, `robots.ts` disallows `/`, no `sitemap.ts`.
- Next.js 16 conventions: `apps/dashboard/src/proxy.ts` exports `proxy()` (Node runtime); `apps/web/src/app/api/revalidate/route.ts` uses `revalidateTag(tag, { expire: 0 })` for immediate webhook cache expiration.
- Phase 2 (Blog) is out of scope: leave `apps/web/src/lib/blog.ts`, `apps/web/src/content/blog/`, and `apps/web/src/mdx-components.tsx` untouched.
- Never run `git commit` or `git push`; no AI attribution anywhere in repo-visible files.

## Review Focus

1. **Malicious SVG upload XSS:** Uploading an SVG containing `<script>`, `onload=`, `javascript:` URIs, `<foreignObject>`, or external `<image>`/`<use>` references must be rejected or stripped cleanly — pinned in Task 3 (`apps/dashboard/tests/sanitize-svg.test.ts`).
2. **Partial unique index collision (`23505`) on Featured Top-3 slots:** Swapping Slot 1 and Slot 2 (or replacing featured projects) in `projects` must not collide on `projects_featured_order_unique` — pinned in Task 5 (`apps/dashboard/tests/featured-order.test.ts`).
3. **Vercel 4.5 MB Route Handler body cap vs. 10–20 MB GIF/video/PDF uploads:** Non-SVG media uses signed direct uploads (`POST /api/upload/sign`) while SVGs (`<= 512 KB`) go through `POST /api/upload/svg`, with preset dimension/size caps enforced — pinned in Task 3 (`apps/dashboard/tests/media-presets.test.ts`).
4. **Revalidation webhook failure, timeout, or invalid secret/tags:** Dashboard edits must still succeed with a non-blocking `revalidateWarning` if `apps/web` is unreachable, and `apps/web/api/revalidate` must reject bad secrets (`401`) or invalid tags (`400`) — pinned in Task 2 (`apps/dashboard/tests/revalidate.test.ts`) and Task 9 (`apps/web/tests/revalidate-route.test.ts`).
5. **Supabase unreachable or missing env vars in `apps/web`:** `apps/web` must never crash with HTTP 500 during build or request if CMS env vars are absent or Supabase errors; it must fall back to static defaults — pinned in Task 9 (`apps/web/tests/cms-fallback.test.ts`).

---

## File Structure

### Supabase (`apps/dashboard/supabase/`)
- **Delete:** `functions/**` (and undeploy `analyze`, `generate-writeup`, `parse-import` remotely)
- **Create migrations:**
  - `migrations/20261130120000_drop_tracker.sql` — unschedules cron, drops old tracker tables/views/functions, preserves `private.app_config`, `public.owner_id()`, `public.is_owner()`, `set_updated_at()`
  - `migrations/20261130120100_portfolio_cms_schema.sql` — creates the 8 CMS tables, constraints, partial unique index, triggers
  - `migrations/20261130120200_portfolio_cms_rls_and_storage.sql` — enables RLS, creates owner + public-read policies, creates `portfolio-media` bucket + Storage RLS
  - `migrations/20261130120300_portfolio_cms_seed.sql` — seeds live portfolio content from `apps/web` with `is_published = true`
- **Update:** `database.types.ts` (regenerated via Management API)

### Dashboard (`apps/dashboard/`)
- **Delete:** `src/app/(public)/`, `src/app/(admin)/entries/`, `src/app/(admin)/records/`, `src/app/(admin)/stats/`, `src/app/sitemap.ts`, `src/components/records/`, `src/components/stats/`, `src/components/shared/DataTable.tsx`, `src/components/shared/DifficultyBadge.tsx`, `src/components/shared/FilterBar.tsx`, `src/components/shared/PlatformIcon.tsx`, `src/components/shared/TagInput.tsx`, `src/lib/kinds.ts`, `src/lib/actions/records.ts`, `src/lib/json.ts`, `src/lib/types.ts`
- **Modify:** `package.json` (remove `recharts`, add `"test"` script), `tsconfig.json` (exclude `tests`), `next.config.ts`, `.env.example`, `src/app/robots.ts`, `src/app/auth/callback/route.ts`, `src/app/auth/login/page.tsx`, `src/app/(admin)/layout.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/shared/MarkdownEditor.tsx`, `src/components/shared/EmptyState.tsx`
- **Create libs & API:**
  - `src/lib/cms-types.ts`, `src/lib/supabase/require-owner.ts`, `src/lib/revalidate.ts`, `src/lib/storage-cleanup.ts`, `src/lib/builtin-icons.ts`
  - `src/lib/media/presets.ts`, `src/lib/media/sanitize-svg.ts`, `src/lib/media/convert-webp.ts`
  - `src/app/api/upload/sign/route.ts`, `src/app/api/upload/svg/route.ts`
  - `src/lib/actions/sync.ts`, `src/lib/actions/skills.ts`, `src/lib/actions/projects.ts`, `src/lib/actions/featured-order.ts`, `src/lib/actions/certificates.ts`, `src/lib/actions/about.ts`, `src/lib/actions/links.ts`
- **Create UI routes & components:**
  - `src/components/shared/RevalidateBanner.tsx`, `src/components/shared/MediaUploader.tsx`
  - `src/app/(admin)/page.tsx` (Overview)
  - `src/app/(admin)/skills/page.tsx`, `src/components/skills/{SkillsManager,SkillModal,SecurityValuesEditor}.tsx`
  - `src/app/(admin)/projects/{page,new/page,[id]/page}.tsx`, `src/components/projects/{FeaturedPanel,ProjectsTable,ProjectForm,GalleryUploader,StackPicker}.tsx`
  - `src/app/(admin)/certificates/{page,new/page,[id]/page}.tsx`, `src/components/certificates/{CertificatesTable,CertificateForm}.tsx`
  - `src/app/(admin)/about/{page,sections/[id]/page}.tsx`, `src/components/about/{AboutProfileForm,AboutSectionsList,AboutSectionEditor,AboutSectionItemsEditor}.tsx`
  - `src/app/(admin)/links/page.tsx`, `src/components/links/{SocialLinksManager,HeroProfileForm}.tsx`
- **Create tests:** `tests/{revalidate,storage-cleanup,media-presets,sanitize-svg,featured-order}.test.ts`

### Portfolio Web (`apps/web/`)
- **Modify:** `package.json` (add `@supabase/supabase-js`, `react-markdown`, `"test"` script), `tsconfig.json` (exclude `tests`), `next.config.ts`, `src/types/index.ts`, `src/lib/constants.ts`, `src/components/ui/TechIcon.tsx`, `src/components/sections/{ProjectsPreviewSection,ProjectsGrid,SkillsSection,LongSkillSection,CertificatesSection,HeroSection,AboutSection,DetailedAboutSection,ContactSection}.tsx`, `src/components/layout/Footer.tsx`, `src/app/{layout,page,projects/page,about/page,certificates/page}.tsx`
- **Create:** `src/lib/cms.ts`, `src/lib/cms-fallback.ts`, `src/lib/revalidate-handler.ts`, `src/app/api/revalidate/route.ts`, `src/components/sections/CertificatesGrid.tsx`, `tests/{revalidate-route,cms-fallback}.test.ts`

---

### Task 1: Supabase Reset, Portfolio CMS Schema, Storage Bucket, RLS, Seed & Live Security Probes

**Files:**
- Delete: `apps/dashboard/supabase/functions/**`
- Create: `apps/dashboard/supabase/migrations/20261130120000_drop_tracker.sql`
- Create: `apps/dashboard/supabase/migrations/20261130120100_portfolio_cms_schema.sql`
- Create: `apps/dashboard/supabase/migrations/20261130120200_portfolio_cms_rls_and_storage.sql`
- Create: `apps/dashboard/supabase/migrations/20261130120300_portfolio_cms_seed.sql`
- Modify: `apps/dashboard/supabase/database.types.ts`

**Interfaces:**
- Produces: 8 RLS-protected Postgres tables (`site_profile`, `social_links`, `skills`, `projects`, `project_skills`, `certificates`, `about_sections`, `about_section_items`), `portfolio-media` public Storage bucket with `is_owner()` write RLS, and regenerated `apps/dashboard/supabase/database.types.ts`.

- [ ] **Step 1: Delete old Edge Functions locally and undeploy remotely**

Remove `apps/dashboard/supabase/functions/` from the repo, then run `npx supabase functions delete` (with `SUPABASE_ACCESS_TOKEN` from `apps/dashboard/.env`) for `analyze`, `generate-writeup`, and `parse-import`.

- [ ] **Step 2: Write `20261130120000_drop_tracker.sql`**

Unschedule `weekly-analysis` via `cron.unschedule('weekly-analysis')` (guarded with `if exists` in `cron.job`), drop `private.trigger_weekly_analysis()`, drop old views (`public_entries`, `public_records`, `tag_usage`, `time_rollup`), drop old tables (`record_links`, `records`, `record_kinds`, `import_batches`, `sync_runs`, `platform_accounts`, `analyses`, `platforms`), and drop old tracker/stats functions (`stats_kpis`, `stats_activity`, `stats_by_rank`, `stats_by_platform`, `stats_by_tag`, `stats_by_field`, `review_prefill`, `compute_stats_snapshot`, `private.stats_*`, `private.review_prefill`, `private.validate_record`, `private.owner_id`, etc.). Keep `private.app_config`, `public.owner_id()`, `public.is_owner()`, and create/keep a clean `public.set_updated_at()` trigger function (revoking execute from `anon, authenticated`).

- [ ] **Step 3: Write `20261130120100_portfolio_cms_schema.sql`**

Create the 8 tables specified in Design Spec §6.1:
- `site_profile` (`id text primary key default 'main' check (id = 'main')`, hero fields, `cv_url`, home & detailed about titles/paragraphs, `portrait_url`, `static_stats jsonb`, `security_values text[]`, contact strings, `updated_at`)
- `social_links` (`id uuid pk`, `label`, `href`, `description`, `icon_kind in ('builtin','uploaded')`, `icon_ref`, `sort_order`, `is_published`, timestamps)
- `skills` (`key text pk check (key ~ '^[a-z0-9-]+$')`, `label`, `icon_kind in ('builtin','uploaded','badge')`, `icon_ref`, `color`, `show_in_marquee`, `sort_order`, `is_published`, timestamps)
- `projects` (`id text pk check (id ~ '^[a-z0-9-]+$')`, `title`, `description`, `category in ('web-development','security','ctf')`, `status in ('live','in-progress','archived')`, media URLs, `featured`, `featured_order smallint check (featured_order between 1 and 3)`, external URLs, `sort_order`, `is_published`, timestamps) + partial unique index `create unique index projects_featured_order_unique on projects (featured_order) where featured = true and featured_order is not null;`
- `project_skills` (`project_id -> projects(id) on delete cascade`, `skill_key -> skills(key) on delete restrict`, `sort_order`, PK `(project_id, skill_key)`)
- `certificates` (`id text pk check (id ~ '^[a-z0-9-]+$')`, `title`, `issuer`, `category in ('web','security','community')`, `status in ('completed','in-progress','planned')`, `summary`, `date_label`, `preview_image`, `credential_url`, `sort_order`, `is_published`, timestamps)
- `about_sections` (`id uuid pk`, `slug unique check (slug ~ '^[a-z0-9-]+$')`, `eyebrow_label`, `title`, `description`, `layout_type in ('timeline','cards','markdown')`, `body_markdown`, `sort_order`, `is_published`, timestamps)
- `about_section_items` (`id uuid pk`, `section_id -> about_sections(id) on delete cascade`, `title`, `subtitle`, `period`, `highlights text[]`, `link_url`, `link_label`, `sort_order`, `is_published`, timestamps)
Attach `set_updated_at` triggers to all tables carrying `updated_at`.

- [ ] **Step 4: Write `20261130120200_portfolio_cms_rls_and_storage.sql`**

Enable RLS on all 8 tables, `revoke all` from `anon` on write privileges, grant `select` to `anon, authenticated` (subject to RLS), grant `all` to `authenticated` (subject to owner RLS):
- Owner policy on all 8 tables: `for all to authenticated using (public.is_owner()) with check (public.is_owner())`
- Public `select` policies per Design Spec §6.2 (`site_profile` true; `social_links`/`skills`/`projects`/`certificates`/`about_sections` `is_published = true`; `about_section_items` and `project_skills` checking parent/linked `is_published = true`).
- Insert public bucket `'portfolio-media'` into `storage.buckets` (`on conflict (id) do update set public = true`), add `storage.objects` policies allowing public `SELECT` on `bucket_id = 'portfolio-media'` and `INSERT`/`UPDATE`/`DELETE` to `authenticated` only when `bucket_id = 'portfolio-media' and public.is_owner()`.

- [ ] **Step 5: Write `20261130120300_portfolio_cms_seed.sql`**

Seed idempotently (`on conflict do update` for singletons/natural keys, `where not exists` for UUID-keyed `about_sections`):
- `site_profile` (`'main'`) from `apps/web/src/lib/constants.ts`, `HeroSection.tsx`, `AboutSection.tsx`, `DetailedAboutSection.tsx`, `ContactSection.tsx`, `techItems.ts` (`securityValues`).
- `social_links`: GitHub, LinkedIn, Email (`is_published = true`).
- `skills`: all 29 `techItems` + stack-only keys (`firebase`, `vercel`, `googlecloud`, `opensearch`, `redpanda`, `r2`, `midtrans`, `psycopg`, `python-telegram-bot`, `markdown`, `linux`, `elastic`), using canonical keys `postgresql` and `tailwindcss`, with existing `createImageIcon` paths (`/assets/icons/*.svg|.png`) using `icon_kind = 'uploaded'` and `react-icons` items using `icon_kind = 'builtin'`.
- `projects`: all 7 active projects from `apps/web/src/data/projects.ts` (lowercase slug `'whispxr'`; `featured = true` + `featured_order = 1, 2, 3` on `assetra`, `panen-pas`, `bebas-qc`; `featured = false` on the remaining 4 so Top-3 is unambiguous), plus `project_skills` rows mapping `postgres` -> `postgresql`, `tailwind` -> `tailwindcss`, `docker-compose` -> `docker` (or dedicated skill `docker-compose`).
- `certificates`: `cert-slot-1`, `cert-slot-2`.
- `about_sections`: `'community-and-leadership'` (`layout_type = 'timeline'`) + the 4 rows from `apps/web/src/data/experiences.ts`.

- [ ] **Step 6: Dry-run, apply migrations via Management API, record versions, and regenerate types**

Using a temporary helper (never committed, deleted after) or inline Node script reading `apps/dashboard/.env`:
1. Dry-run each migration wrapped in `BEGIN; ... ROLLBACK;` against `POST /v1/projects/{ref}/database/query`.
2. Apply each migration in sequence and insert rows into `supabase_migrations.schema_migrations (version, name)`.
3. Fetch `GET /v1/projects/{ref}/types/typescript?included_schemas=public` and write `apps/dashboard/supabase/database.types.ts`.

- [ ] **Step 7: Run live HTTP security probes against PostgREST & Storage**

Run a verification script using `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`:
1. Insert a temporary draft project (`is_published = false`) via `service_role`.
2. Request with `anon` key: assert `GET /rest/v1/projects?id=eq.<draft>` returns `[]`; `POST /rest/v1/projects` returns `401`/`403`; `GET /rest/v1/projects?is_published=eq.true` returns 7 seeded rows; `POST /storage/v1/object/portfolio-media/test.txt` fails with `401`/`403`.
3. Create a throwaway email/password user via Auth Admin API, sign in, and with their JWT assert `GET` on the draft returns `[]`, `POST /rest/v1/projects` returns `403`, and Storage `POST` returns `403`.
4. Clean up the throwaway user and temporary draft project.
Expected: All assertions pass with `200`/`401`/`403` as specified.

---

### Task 2: Dashboard Tracker Removal, Private Shell, Core Types, Revalidation & Storage Cleanup

**Files:**
- Delete: `apps/dashboard/src/app/(public)/`, `apps/dashboard/src/app/(admin)/entries/`, `apps/dashboard/src/app/(admin)/records/`, `apps/dashboard/src/app/(admin)/stats/`, `apps/dashboard/src/app/sitemap.ts`, `apps/dashboard/src/components/records/`, `apps/dashboard/src/components/stats/`, `apps/dashboard/src/components/shared/DataTable.tsx`, `apps/dashboard/src/components/shared/DifficultyBadge.tsx`, `apps/dashboard/src/components/shared/FilterBar.tsx`, `apps/dashboard/src/components/shared/PlatformIcon.tsx`, `apps/dashboard/src/components/shared/TagInput.tsx`, `apps/dashboard/src/lib/kinds.ts`, `apps/dashboard/src/lib/actions/records.ts`, `apps/dashboard/src/lib/json.ts`, `apps/dashboard/src/lib/types.ts`
- Modify: `apps/dashboard/package.json`, `apps/dashboard/tsconfig.json`, `apps/dashboard/next.config.ts`, `apps/dashboard/.env.example`, `apps/dashboard/src/app/robots.ts`, `apps/dashboard/src/app/auth/callback/route.ts`, `apps/dashboard/src/app/auth/login/page.tsx`, `apps/dashboard/src/app/(admin)/layout.tsx`, `apps/dashboard/src/components/layout/Sidebar.tsx`, `apps/dashboard/src/components/shared/MarkdownEditor.tsx`, `apps/dashboard/src/components/shared/EmptyState.tsx`
- Create: `apps/dashboard/src/lib/cms-types.ts`, `apps/dashboard/src/lib/supabase/require-owner.ts`, `apps/dashboard/src/lib/revalidate.ts`, `apps/dashboard/src/lib/storage-cleanup.ts`, `apps/dashboard/src/lib/actions/sync.ts`, `apps/dashboard/src/components/shared/RevalidateBanner.tsx`
- Test: `apps/dashboard/tests/revalidate.test.ts`, `apps/dashboard/tests/storage-cleanup.test.ts`

**Interfaces:**
- Produces:
  - `requireOwnerClient()` in `src/lib/supabase/require-owner.ts` -> `{ supabase, user }` (redirects or throws 401/403 in route handlers via `requireOwnerApi()`).
  - `triggerRevalidate(tags: RevalidateTag[], deps?: { fetchImpl, webSiteUrl, secret, timeoutMs }): Promise<{ ok: boolean; warning?: string }>` in `src/lib/revalidate.ts`.
  - `extractBucketObjectPath(url: string | null | undefined, supabaseUrl: string, bucket?: string): string | null` and `deleteReplacedStorageAsset(supabase, oldUrl, newUrl): Promise<void>` in `src/lib/storage-cleanup.ts`.
  - `RevalidateBanner` component and `syncAllLiveSite()` server action in `src/lib/actions/sync.ts`.
  - Shared CMS row/input TypeScript types in `src/lib/cms-types.ts`.

- [ ] **Step 1: Write failing unit tests for revalidation and storage cleanup**

Create `apps/dashboard/tests/revalidate.test.ts` testing `triggerRevalidate`:
- returns `{ ok: true }` when `fetchImpl` responds `200` and sends `Authorization: Bearer <secret>` + JSON `{ tags }`
- returns `{ ok: false, warning }` without throwing when `fetchImpl` rejects or returns `500`
- returns `{ ok: false, warning }` when `webSiteUrl` or `secret` is missing

Create `apps/dashboard/tests/storage-cleanup.test.ts` testing `extractBucketObjectPath`:
- extracts `"projects/whispxr/abc.webp"` from `"https://xyz.supabase.co/storage/v1/object/public/portfolio-media/projects/whispxr/abc.webp"`
- returns `null` for `"/images/whispxr/whispxr1.png"`, `"https://example.com/foo.png"`, or `null`

- [ ] **Step 2: Run tests to verify they fail**

Run (from `apps/dashboard`): `node --experimental-strip-types --test tests/revalidate.test.ts tests/storage-cleanup.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Delete old tracker files and remove `recharts` from `apps/dashboard`**

Delete all tracker routes, components, and libs listed in `Files`, update `apps/dashboard/package.json` (`npm uninstall recharts` inside `apps/dashboard`, add `"test": "node --experimental-strip-types --test tests/*.test.ts"`), and exclude `"tests"` in `apps/dashboard/tsconfig.json`.

- [ ] **Step 4: Implement core CMS helpers & fix auth/env/token config**

- Implement `src/lib/revalidate.ts` (`triggerRevalidate`, 5s `AbortSignal.timeout(timeoutMs)`), `src/lib/storage-cleanup.ts` (`extractBucketObjectPath`, `deleteReplacedStorageAsset`), `src/lib/supabase/require-owner.ts` (`requireOwnerClient` for Server Actions, `requireOwnerApi` returning `{ supabase, user } | NextResponse(401/403)` for Route Handlers), `src/lib/cms-types.ts`, and `src/lib/actions/sync.ts` (`syncAllLiveSite`).
- Update `src/app/robots.ts` (`rules: [{ userAgent: "*", disallow: "/" }]`, no sitemap), `src/app/auth/callback/route.ts` & `src/app/auth/login/page.tsx` (redirect to `"/"`), `apps/dashboard/next.config.ts` (allow `*.supabase.co` `/storage/v1/object/public/**` in `images.remotePatterns`), and `apps/dashboard/.env.example` (remove `GEMINI_API_KEY`/`LLM_PROVIDER`; add `WEB_SITE_URL`, `REVALIDATE_SECRET`).
- Update `src/app/(admin)/layout.tsx` (drop `getKinds()`), `src/components/layout/Sidebar.tsx` (links for `/`, `/projects`, `/skills`, `/certificates`, `/about`, `/links`, Sync Live Site button, View Live Site external link, Sign out), `src/components/shared/RevalidateBanner.tsx`, and replace `--color-text-tertiary` / `--color-border-strong` in `MarkdownEditor.tsx` & `EmptyState.tsx`.

- [ ] **Step 5: Run tests, build, and lint**

Run (from `apps/dashboard`):
`npm test && npm run build && npm run lint`
Expected: All unit tests pass, `next build` and `eslint` pass with 0 errors. *(Temporarily keep a minimal placeholder `src/app/(admin)/page.tsx` if needed for build until Task 8 replaces it.)*

---

### Task 3: Local In-Browser WebP Image Converter, SVG Sanitizer & Two-Path Upload Pipeline

**Files:**
- Create: `apps/dashboard/src/lib/media/presets.ts`
- Create: `apps/dashboard/src/lib/media/sanitize-svg.ts`
- Create: `apps/dashboard/src/lib/media/convert-webp.ts`
- Create: `apps/dashboard/src/app/api/upload/sign/route.ts`
- Create: `apps/dashboard/src/app/api/upload/svg/route.ts`
- Create: `apps/dashboard/src/components/shared/MediaUploader.tsx`
- Test: `apps/dashboard/tests/media-presets.test.ts`, `apps/dashboard/tests/sanitize-svg.test.ts`

**Interfaces:**
- Consumes: `requireOwnerApi()` from `src/lib/supabase/require-owner.ts`.
- Produces:
  - `MediaSlot = "project-image" | "project-gif" | "project-video" | "skill-logo" | "certificate-image" | "profile-portrait" | "profile-cv" | "link-icon"`
  - `MEDIA_PRESETS`, `computeTargetDimensions(width, height, maxEdge)`, `validateUploadMeta(slot, mimeType, sizeBytes)`, `buildStoragePath(slot, entitySlug, ext)` in `src/lib/media/presets.ts`
  - `sanitizeSvg(raw: string): { ok: true; svg: string } | { ok: false; error: string }` in `src/lib/media/sanitize-svg.ts`
  - `convertImageToWebp(file: File, maxEdge: number, quality: number): Promise<{ blob: Blob; originalBytes: number; convertedBytes: number; width: number; height: number }>` in `src/lib/media/convert-webp.ts`
  - `<MediaUploader slot={...} entitySlug={...} value={...} onChange={...} label={...} />`

- [ ] **Step 1: Write failing tests for presets/dimensions and SVG sanitization**

Create `apps/dashboard/tests/media-presets.test.ts`:
- `computeTargetDimensions(3840, 2160, 1920)` -> `{ width: 1920, height: 1080 }`
- `computeTargetDimensions(800, 600, 1920)` -> `{ width: 800, height: 600 }` (never upscales)
- `validateUploadMeta("project-video", "video/mp4", 21 * 1024 * 1024)` -> rejects `> 20 MB`
- `validateUploadMeta("project-gif", "image/gif", 11 * 1024 * 1024)` -> rejects `> 10 MB`
- `validateUploadMeta("skill-logo", "image/svg+xml", 600 * 1024)` -> rejects `> 512 KB`
- `buildStoragePath("skill-logo", "redpanda", "webp")` -> matches `^skills/redpanda-[0-9a-f-]+\.webp$`

Create `apps/dashboard/tests/sanitize-svg.test.ts` (Review Focus #1):
- rejects non-SVG input
- rejects/strips `<script>alert(1)</script>`, `onload="alert(1)"`, `href="javascript:alert(1)"`, `<foreignObject>`, and `<image href="https://evil.test/x.png"/>` / `<use href="https://evil.test/a.svg#x"/>`
- accepts clean `<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>`

- [ ] **Step 2: Run tests to verify they fail**

Run (from `apps/dashboard`): `node --experimental-strip-types --test tests/media-presets.test.ts tests/sanitize-svg.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `presets.ts`, `sanitize-svg.ts`, and `convert-webp.ts`**

- `presets.ts`: exact preset dimensions (`project-image`: 1920px / 0.82, `certificate-image`: 1600px / 0.85, `profile-portrait`: 1200px / 0.85, `skill-logo` & `link-icon`: 256px / 0.90), MIME allowlists, byte caps (WebP 5 MB post-conversion, SVG 512 KB, GIF 10 MB, MP4/WebM 20 MB, PDF 10 MB), `buildStoragePath`.
- `sanitize-svg.ts`: rejects `<script`, `<foreignObject`, `javascript:`, `data:text/html`, `on[a-z]+\s*=`, and external `http(s)://` / `//` `href`/`xlink:href` references, returning `{ ok: false, error }` cleanly if dangerous constructs are found (fail-closed on upload).
- `convert-webp.ts`: client-side `createImageBitmap` + `OffscreenCanvas` (or fallback `<canvas>`) preserving alpha transparency, encoding `image/webp`, keeping original `.webp` if already smaller and within cap.

- [ ] **Step 4: Implement upload route handlers & `MediaUploader.tsx`**

- `POST /api/upload/sign`: checks `requireOwnerApi()`, validates `{ slot, entitySlug, mimeType, sizeBytes, ext }` with `validateUploadMeta`, calls `supabase.storage.from("portfolio-media").createSignedUploadUrl(path)`, returns `{ path, signedUrl, token, publicUrl }`.
- `POST /api/upload/svg`: checks `requireOwnerApi()`, reads `FormData` (`file`, `slot`, `entitySlug`), verifies size `<= 512 KB`, runs `sanitizeSvg(text)`, uploads sanitized SVG bytes to `portfolio-media` with `contentType: "image/svg+xml"`, returns `{ path, publicUrl }`.
- `MediaUploader.tsx`: dropzone + file input + manual URL/path input; automatically converts raster images via `convertImageToWebp`, shows size savings badge (`original -> webp (-X%)`), routes SVGs to `/api/upload/svg` and other files through `/api/upload/sign` + `supabase.storage.from("portfolio-media").uploadToSignedUrl(path, token, file)`, and invokes `onChange(publicUrl)`.

- [ ] **Step 5: Run tests, build, and lint**

Run (from `apps/dashboard`):
`npm test && npm run build && npm run lint`
Expected: PASS.

---

### Task 4: Skills & Tech Logos ("The Architecture") + Security Values CRUD (`/skills`)

**Files:**
- Create: `apps/dashboard/src/lib/builtin-icons.ts`
- Create: `apps/dashboard/src/lib/actions/skills.ts`
- Create: `apps/dashboard/src/app/(admin)/skills/page.tsx`
- Create: `apps/dashboard/src/components/skills/SkillsManager.tsx`
- Create: `apps/dashboard/src/components/skills/SkillModal.tsx`
- Create: `apps/dashboard/src/components/skills/SecurityValuesEditor.tsx`

**Interfaces:**
- Consumes: `requireOwnerClient`, `triggerRevalidate`, `deleteReplacedStorageAsset`, `MediaUploader`.
- Produces:
  - `upsertSkill(input)`, `deleteSkill(key)`, `toggleSkillPublished(key, isPublished)`, `toggleSkillMarquee(key, showInMarquee)`, `reorderSkill(key, direction: "up" | "down")`, `updateSecurityValues(values: string[])`
  - Reusable `<SkillModal />` exported for Task 5's inline "+ Quick Add Skill/Logo" in `StackPicker`.

- [ ] **Step 1: Implement `builtin-icons.ts` and `src/lib/actions/skills.ts`**

- `builtin-icons.ts`: maps the existing `react-icons` symbol names (`SiTypescript`, `SiPostgresql`, `SiDocker`, etc.) so the dashboard renders accurate previews of `builtin` skills alongside `uploaded` and `badge` skills.
- `actions/skills.ts`: owner-checked mutations against `skills` and `site_profile.security_values`. On `upsertSkill` with an updated `icon_ref`, call `deleteReplacedStorageAsset` if the old skill had an `uploaded` Storage URL. On `deleteSkill`, surface a clear friendly error if Postgres `23503` (still referenced in `project_skills`) occurs. Trigger `triggerRevalidate(["skills", "projects"])` when live skills change, and `triggerRevalidate(["profile"])` on `updateSecurityValues`.

- [ ] **Step 2: Implement `/skills` page, `SkillsManager.tsx`, `SkillModal.tsx`, `SecurityValuesEditor.tsx`**

- `SkillsManager.tsx`: table showing rendered icon preview, `key`, `label`, `icon_kind`, linked project count, `show_in_marquee` toggle, up/down `sort_order` buttons, Draft/Published toggle, Edit, and Delete.
- `SkillModal.tsx`: form for `key` (slug-validated, readonly on edit), `label`, `icon_kind` (`builtin | uploaded | badge`), conditional builtin picker / `MediaUploader` (`slot="skill-logo"`) / badge text input, `color`, `show_in_marquee`, `is_published`.
- `SecurityValuesEditor.tsx`: add/edit/reorder/remove `site_profile.security_values` bullets + Save.

- [ ] **Step 3: Verify build and lint**

Run (from `apps/dashboard`): `npm run build && npm run lint`
Expected: PASS.

---

### Task 5: Projects & Featured Top-3 ("Selected Builds") CRUD (`/projects`)

**Files:**
- Create: `apps/dashboard/src/lib/actions/featured-order.ts`
- Create: `apps/dashboard/src/lib/actions/projects.ts`
- Create: `apps/dashboard/src/app/(admin)/projects/page.tsx`
- Create: `apps/dashboard/src/app/(admin)/projects/new/page.tsx`
- Create: `apps/dashboard/src/app/(admin)/projects/[id]/page.tsx`
- Create: `apps/dashboard/src/components/projects/FeaturedPanel.tsx`
- Create: `apps/dashboard/src/components/projects/ProjectsTable.tsx`
- Create: `apps/dashboard/src/components/projects/ProjectForm.tsx`
- Create: `apps/dashboard/src/components/projects/GalleryUploader.tsx`
- Create: `apps/dashboard/src/components/projects/StackPicker.tsx`
- Test: `apps/dashboard/tests/featured-order.test.ts`

**Interfaces:**
- Consumes: `requireOwnerClient`, `triggerRevalidate`, `deleteReplacedStorageAsset`, `MediaUploader`, `SkillModal`.
- Produces:
  - `buildFeaturedUpdatePlan(selectedIds: [string | null, string | null, string | null])` in `src/lib/actions/featured-order.ts`
  - `createProject`, `updateProject`, `deleteProject`, `toggleProjectPublished`, `reorderProject`, `saveFeaturedProjects` in `src/lib/actions/projects.ts`

- [ ] **Step 1: Write failing unit test for featured slot ordering**

Create `apps/dashboard/tests/featured-order.test.ts` (Review Focus #2):
- Given `["panen-pas", "assetra", "panen-pas"]` (duplicate selection), `buildFeaturedUpdatePlan` rejects with a clear validation error.
- Given `["panen-pas", "assetra", "bebas-qc"]`, returns two ordered phases: phase 1 clears `featured = false, featured_order = null` on currently featured rows, phase 2 assigns `{ id, featured: true, featured_order: 1..3 }`, preventing `23505` partial unique index collisions when swapping slots.

- [ ] **Step 2: Run test to verify it fails**

Run (from `apps/dashboard`): `node --experimental-strip-types --test tests/featured-order.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `featured-order.ts` and `src/lib/actions/projects.ts`**

- `createProject` / `updateProject`: writes `projects` row and replaces `project_skills` rows in `sort_order`. Cleans up replaced Storage cover/gallery/gif/video objects best-effort. Revalidates `["projects", "skills"]` whenever published state is affected.
- `saveFeaturedProjects(slotIds)`: validates all non-null slots are distinct and `is_published = true`, executes clear-then-assign using `buildFeaturedUpdatePlan`, revalidates `["projects", "skills"]`.

- [ ] **Step 4: Implement `/projects` routes and components**

- `FeaturedPanel.tsx`: 3 dropdown slots (Slot 1, Slot 2, Slot 3) populated from published projects + Save Featured button.
- `ProjectsTable.tsx`: filter by category (`all | web-development | security | ctf`), status, and search query; up/down `sort_order` buttons, Featured badge, Draft/Published toggle, Edit link.
- `ProjectForm.tsx`: title, slug (`id`, auto-slugged on create, locked on edit), category, status, description, cover `MediaUploader` (`project-image`), `GalleryUploader` (multi-file WebP conversion + up/down/remove), GIF `MediaUploader` (`project-gif`), Video `MediaUploader` (`project-video`), `StackPicker` (searchable skill multi-select with rendered icon + inline `+ Quick Add Skill` opening `SkillModal`), external URLs, `is_published`, Delete.

- [ ] **Step 5: Run tests, build, and lint**

Run (from `apps/dashboard`): `npm test && npm run build && npm run lint`
Expected: PASS.

---

### Task 6: Certificates ("Achievements") CRUD (`/certificates`)

**Files:**
- Create: `apps/dashboard/src/lib/actions/certificates.ts`
- Create: `apps/dashboard/src/app/(admin)/certificates/page.tsx`
- Create: `apps/dashboard/src/app/(admin)/certificates/new/page.tsx`
- Create: `apps/dashboard/src/app/(admin)/certificates/[id]/page.tsx`
- Create: `apps/dashboard/src/components/certificates/CertificatesTable.tsx`
- Create: `apps/dashboard/src/components/certificates/CertificateForm.tsx`

**Interfaces:**
- Consumes: `requireOwnerClient`, `triggerRevalidate`, `deleteReplacedStorageAsset`, `MediaUploader`.
- Produces: `createCertificate`, `updateCertificate`, `deleteCertificate`, `toggleCertificatePublished`, `reorderCertificate`.

- [ ] **Step 1: Implement `src/lib/actions/certificates.ts`**

Owner-checked CRUD + `toggleCertificatePublished` + `reorderCertificate` with Storage cleanup on replaced/deleted `preview_image` and `triggerRevalidate(["certificates"])` when published rows are touched.

- [ ] **Step 2: Implement `/certificates` pages, `CertificatesTable.tsx`, and `CertificateForm.tsx`**

Table with category/status filters, Draft/Published toggle, up/down `sort_order`, and form with `MediaUploader` (`slot="certificate-image"`, 1600px WebP).

- [ ] **Step 3: Verify build and lint**

Run (from `apps/dashboard`): `npm run build && npm run lint`
Expected: PASS.

---

### Task 7: About Page Bio/Portrait/Stats & Dynamic About Sections CRUD (`/about`)

**Files:**
- Create: `apps/dashboard/src/lib/actions/about.ts`
- Create: `apps/dashboard/src/app/(admin)/about/page.tsx`
- Create: `apps/dashboard/src/app/(admin)/about/sections/[id]/page.tsx`
- Create: `apps/dashboard/src/components/about/AboutProfileForm.tsx`
- Create: `apps/dashboard/src/components/about/AboutSectionsList.tsx`
- Create: `apps/dashboard/src/components/about/AboutSectionEditor.tsx`
- Create: `apps/dashboard/src/components/about/AboutSectionItemsEditor.tsx`

**Interfaces:**
- Consumes: `requireOwnerClient`, `triggerRevalidate`, `deleteReplacedStorageAsset`, `MediaUploader`, `MarkdownEditor`.
- Produces: `updateAboutProfile`, `createAboutSection`, `updateAboutSection`, `deleteAboutSection`, `toggleAboutSectionPublished`, `reorderAboutSection`, `createAboutSectionItem`, `updateAboutSectionItem`, `deleteAboutSectionItem`, `toggleAboutSectionItemPublished`, `reorderAboutSectionItem`.

- [ ] **Step 1: Implement `src/lib/actions/about.ts`**

- `updateAboutProfile`: updates `home_about_title`, `home_about_paragraphs`, `detailed_about_title`, `detailed_about_paragraphs`, `portrait_url` (cleaning up replaced Storage portrait), and `static_stats` (`{ projects_label, years_count, uptime_label }`), then calls `triggerRevalidate(["about", "profile"])`.
- Section + item actions: enforce `layout_type in ('timeline', 'cards', 'markdown')`, cascade deletes cleanly, revalidate `["about"]` whenever published sections/items change.

- [ ] **Step 2: Implement `/about` and `/about/sections/[id]` UI**

- `/about`: Tabbed or stacked `AboutProfileForm` (with `MediaUploader` `profile-portrait` 1200px WebP, dynamic paragraph list, static stat inputs) and `AboutSectionsList` (ordered sections list + "+ Add Section" form choosing `timeline` / `cards` / `markdown`).
- `/about/sections/[id]`: `AboutSectionEditor` (eyebrow label, title, description, `is_published`, plus `MarkdownEditor` when `layout_type === "markdown"`) and `AboutSectionItemsEditor` (when `timeline | cards`: add/edit/reorder/publish items with `title`, `subtitle`, `period`, `highlights[]`, `link_url`, `link_label`).

- [ ] **Step 3: Verify build and lint**

Run (from `apps/dashboard`): `npm run build && npm run lint`
Expected: PASS.

---

### Task 8: Personal Links, CV, Hero Copy (`/links`) & Dashboard Overview (`/`)

**Files:**
- Create: `apps/dashboard/src/lib/actions/links.ts`
- Create: `apps/dashboard/src/app/(admin)/links/page.tsx`
- Create: `apps/dashboard/src/components/links/SocialLinksManager.tsx`
- Create: `apps/dashboard/src/components/links/HeroProfileForm.tsx`
- Create: `apps/dashboard/src/app/(admin)/page.tsx`

**Interfaces:**
- Consumes: `requireOwnerClient`, `triggerRevalidate`, `deleteReplacedStorageAsset`, `MediaUploader`, `syncAllLiveSite`.
- Produces: `upsertSocialLink`, `deleteSocialLink`, `toggleSocialLinkPublished`, `reorderSocialLink`, `updateHeroAndContactProfile`, and CMS Overview at `/`.

- [ ] **Step 1: Implement `src/lib/actions/links.ts`**

Social links CRUD + ordering + publish toggle (supports `icon_kind = 'builtin' | 'uploaded'`, cleaning up replaced Storage icons) and `updateHeroAndContactProfile` (updates `owner_name`, `hero_headline`, `hero_subtitle`, `hero_bio`, `hero_status_messages`, `cv_url`, `contact_availability_text`, `contact_focus_text`, cleaning up replaced CV PDFs). Revalidate `["profile"]`.

- [ ] **Step 2: Implement `/links` and `/` Overview**

- `/links`: `SocialLinksManager` (ordered links table + add/edit form with builtin icon selector or `MediaUploader` `link-icon`) + `HeroProfileForm` (CV PDF `MediaUploader` `profile-cv`, hero text, rotating status messages list, contact copy).
- `/` Overview: queries live vs. draft counts across projects, skills, certificates, about sections, and social links; displays current Top-3 Selected Builds, a Drafts Queue linking directly to each unpublished item, and a "Sync Live Site" button calling `syncAllLiveSite`.

- [ ] **Step 3: Verify build and lint**

Run (from `apps/dashboard`): `npm run build && npm run lint`
Expected: PASS.

---

### Task 9: `apps/web` CMS Integration, On-Demand Revalidation Endpoint & End-to-End Verification

**Files:**
- Modify: `apps/web/package.json`, `apps/web/tsconfig.json`, `apps/web/next.config.ts`, `apps/web/.env.example` (create if absent)
- Create: `apps/web/src/lib/revalidate-handler.ts`, `apps/web/src/app/api/revalidate/route.ts`, `apps/web/src/lib/cms-fallback.ts`, `apps/web/src/lib/cms.ts`, `apps/web/src/components/sections/CertificatesGrid.tsx`
- Modify: `apps/web/src/types/index.ts`, `apps/web/src/lib/constants.ts`, `apps/web/src/components/ui/TechIcon.tsx`, `apps/web/src/components/sections/{ProjectsPreviewSection,ProjectsGrid,SkillsSection,LongSkillSection,CertificatesSection,HeroSection,AboutSection,DetailedAboutSection,ContactSection}.tsx`, `apps/web/src/components/layout/Footer.tsx`, `apps/web/src/app/{layout,page,projects/page,about/page,certificates/page}.tsx`
- Test: `apps/web/tests/revalidate-route.test.ts`, `apps/web/tests/cms-fallback.test.ts`

**Interfaces:**
- Consumes: Published Supabase tables (`site_profile`, `social_links`, `skills`, `projects`, `project_skills`, `certificates`, `about_sections`, `about_section_items`) via anon key + Storage URLs.
- Produces:
  - `handleRevalidateRequest(request: Request, deps: { secret, revalidateTagFn })` in `src/lib/revalidate-handler.ts` -> `POST /api/revalidate`
  - `getPublishedProjects()`, `getPublishedSkillsAndValues()`, `getPublishedCertificates()`, `getPublishedAboutData()`, `getSiteProfileAndLinks()` in `src/lib/cms.ts`

- [ ] **Step 1: Write failing unit tests for `/api/revalidate` and CMS fallback**

Create `apps/web/tests/revalidate-route.test.ts` (Review Focus #4):
- rejects missing/wrong `Authorization` header with `401`
- rejects empty or unknown tags (e.g. `["unknown"]`) with `400`
- accepts valid secret + `["projects", "skills"]`, calls `revalidateTagFn` with `("projects", { expire: 0 })` and `("skills", { expire: 0 })`, returns `200 { revalidated: ["projects", "skills"] }`

Create `apps/web/tests/cms-fallback.test.ts` (Review Focus #5):
- `resolveWithFallback(fetcher, fallbackData)` returns `fallbackData` when `hasSupabaseEnv` is `false` or when `fetcher()` throws/rejects, never throwing an uncaught error.

- [ ] **Step 2: Run `apps/web` tests to verify they fail**

Run (from `apps/web`): `node --experimental-strip-types --test tests/revalidate-route.test.ts tests/cms-fallback.test.ts`
Expected: FAIL.

- [ ] **Step 3: Install `apps/web` dependencies and update config**

From `apps/web`: `npm install @supabase/supabase-js react-markdown`, add `"test": "node --experimental-strip-types --test tests/*.test.ts"` to `apps/web/package.json`, exclude `"tests"` in `apps/web/tsconfig.json`, and add `<project-ref>.supabase.co` `/storage/v1/object/public/**` (derived from `NEXT_PUBLIC_SUPABASE_URL` or `*.supabase.co`) to `images.remotePatterns` in `apps/web/next.config.ts`. Document `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `REVALIDATE_SECRET` in `apps/web/.env.example`.

- [ ] **Step 4: Implement `revalidate-handler.ts`, `api/revalidate/route.ts`, `cms-fallback.ts`, and `cms.ts`**

- `revalidate-handler.ts`: timing-safe Bearer comparison (`crypto.timingSafeEqual`), validates `tags` subset of `["projects", "skills", "certificates", "about", "profile"]`, calls `revalidateTagFn(tag, { expire: 0 })`.
- `cms.ts`: `unstable_cache`-tagged fetchers using anon `@supabase/supabase-js` client (`{ next: ... }` / `unstable_cache`), mapping relational `project_skills` onto each project's `stack` and each skill's `relatedProjects`, and wrapping every query in `resolveWithFallback` backed by `cms-fallback.ts` (re-exporting the existing static arrays in `src/data/*`).

- [ ] **Step 5: Wire `apps/web` components to CMS props**

- Update `TechIcon.tsx` to render `builtin` (`techIcons` map), `uploaded` (`<img>` at icon size), or `badge` (pill text).
- Convert `app/certificates/page.tsx` into a Server Component passing published certificates to client `CertificatesGrid.tsx`.
- Update `ProjectsPreviewSection` (selects `featured` ordered by `featured_order nulls last, sort_order`, slice 3), `ProjectsGrid`, `SkillsSection` & `LongSkillSection` (balanced 2-row marquee `Math.ceil(n / 2)` + `relatedProjects` from `project_skills`), `CertificatesSection`, `HeroSection`, `AboutSection` (keeps `fetchGithubCommit()` live), `DetailedAboutSection` (renders dynamic `about_sections`: `timeline` using existing node timeline + `ExperienceDetailsOverlay`, `cards` glass card grid, `markdown` via `react-markdown`), `ContactSection`, `Footer`, and `app/layout.tsx` (JSON-LD `sameAs` + `portrait_url`).
- Verify `src/lib/blog.ts`, `src/content/blog/*`, and `src/mdx-components.tsx` are untouched.

- [ ] **Step 6: Run tests, build, and lint across both apps + manual local smoke checklist**

1. Run (from `apps/dashboard`): `npm test && npm run build && npm run lint` -> Expected: PASS.
2. Run (from `apps/web`): `npm test && npm run build && npm run lint` -> Expected: PASS.
3. Manual smoke check (documented for the user/verifier with both dev servers running — `:3000` for `apps/web`, `:3001` for `apps/dashboard`):
   - Visit `http://localhost:3001` signed out -> redirects to `/auth/login`.
   - Sign in as owner -> `/` Overview loads; `/records`, `/stats`, `/entries` return 404.
   - Upload a PNG logo in `/skills` -> converts locally to WebP, displays size savings, saves, appears in `apps/web` Skills marquee after publish.
   - Create a Draft project -> verify `apps/web` does NOT show it; toggle Published + assign Featured Slot 1 -> verify `apps/web` updates immediately via `/api/revalidate`.
   - Add a custom `cards` or `markdown` section in `/about`, publish -> verify it renders on `http://localhost:3000/about`.

---

## Self-Review Check (Completed)

- **Spec coverage:** Every Phase 1 item in `docs/superpowers/specs/2026-11-30-portfolio-cms-design.md` (§2, §5, §6, §7, §8, §9) maps 1:1 to Tasks 1–9; Phase 2 (Blog) is preserved untouched.
- **Type & signature consistency:** Tag allowlist (`["projects", "skills", "certificates", "about", "profile"]`), MediaSlot names, `revalidateTag(tag, { expire: 0 })`, and table/column names match across spec and all 9 tasks.
- **Review Focus coverage:** All 5 Review Focus items have explicit unit tests in Tasks 2, 3, 5, and 9.
