# Portfolio CMS — Revised PRD & Design Specification

**Target:** `dashboard.geraldmanurung.site` (`apps/dashboard`) managing `geraldmanurung.site` (`apps/web`)
**Status:** Draft for approval
**Date:** 2026-11-30
**Supersedes:** `docs/planning/MASTER-PLAN.md`, `docs/planning/EXECUTION-PLAN.md`, `docs/planning/RECORD-MODEL.md`, `docs/planning/TRACKER-EXPANSION-PLAN.md`, `docs/planning/WORKER-A-PLAN.md`, `docs/planning/WORKER-B-PLAN.md`, `docs/planning/WORKER-A-RECORDS.md`, `docs/planning/WORKER-B-RECORDS.md`

---

## 1. Intent & Why

`apps/dashboard` was originally built as a multi-domain learning and challenge tracker (`ctf`, `skill`, `competition`, `blog_post`, `resource`, `review`), with Portfolio CMS deferred to a distant Phase 9. In practice, every table holds zero user rows and the immediate, recurring pain is maintaining `geraldmanurung.site` (`apps/web`):

- Adding or editing projects, featured builds, certificates, bio copy, timeline items, or personal links requires editing TypeScript files (`apps/web/src/data/*.ts`, `apps/web/src/lib/constants.ts`) and redeploying `apps/web`.
- Adding a new technology logo to **The Architecture** or a project's stack requires editing `apps/web/src/lib/techIcons.tsx` and deploying code.
- Adding screenshots, portraits, or certificate previews requires manually converting images to `.webp` before adding them.

This redesign pivots `apps/dashboard` into a **100% private Portfolio CMS** that owns all portfolio content, converts uploaded images into lightweight WebP locally in the browser, stores media in Supabase Storage, and updates `geraldmanurung.site` on demand when items are published. All non-CMS tracker features are removed cleanly now and will only be reconsidered later if needed.

---

## 2. Scope: Goals, Non-Goals, Anti-Goals & Phase Boundary

### Phase 1 — Core Portfolio CMS + `apps/web` Integration

1. **Projects & Featured ("Selected builds and security work")**
   - Full CRUD: `id` (slug), `title`, `description`, `category` (`web-development | security | ctf`), `status` (`live | in-progress | archived`), `preview_image` (cover), `preview_images` (gallery carousel), `preview_gif`, `preview_video`, `project_skills` (tech stack), `github_url`, `live_url`, `writeup_url`, `devpost_url`, `sort_order`, `is_published`.
   - Dedicated **Selected Builds** control to pick up to 3 published projects for the homepage (`featured = true`, `featured_order = 1..3`) with explicit ordering.
2. **The Architecture (Skills & Tech Logos)**
   - Full CRUD on `skills`: `key`, `label`, `icon_kind` (`builtin | uploaded | badge`), `icon_ref`, `color`, `show_in_marquee`, `sort_order`, `is_published`.
   - Upload custom SVG or raster logos directly from the dashboard (raster logos auto-converted to WebP in browser; SVGs sanitized server-side) with zero code deploys.
   - Manage `security_values` bullet points (`site_profile.security_values`) shown in the Skills sidebar aside.
   - Explicit `project_skills` join table replacing the fragile `matchKeys` string matching between `techItems.ts` and `projects.ts`.
3. **Certificates ("Achievements")**
   - Full CRUD on `certificates`: `id` (slug), `title`, `issuer`, `category` (`web | security | community`), `status` (`completed | in-progress | planned`), `summary`, `date_label`, `preview_image`, `credential_url`, `sort_order`, `is_published`.
4. **About Page**
   - Edit homepage About title & paragraphs, `/about` detailed bio paragraphs, portrait image, and static stat card values (while keeping GitHub total commits live-fetched on `apps/web`).
   - Manage **About Sections** on `/about` only — seeded with *Community & Leadership Impact* as the first Timeline section — plus creating, editing, reordering, and publishing/unpublishing new custom sections using **3 structured templates**:
     - `timeline` (matching the existing horizontal/vertical node timeline with `ExperienceDetailsOverlay`)
     - `cards` (structured card/bullet list with title, subtitle/org, period, highlights, optional link)
     - `markdown` (heading + narrative Markdown block)
5. **Personal Links & Profile**
   - Social links CRUD (`social_links`): `label`, `href`, `description`, `icon_kind`, `icon_ref`, `sort_order`, `is_published` — powering both the Contact aside and Footer (plus JSON-LD `sameAs`).
   - Upload/replace CV PDF (`site_profile.cv_url`) used by the Hero "Download CV" button.
   - Edit Hero copy (`hero_headline`, `hero_subtitle`, `hero_bio`), rotating `hero_status_messages`, and Contact terminal lines (`contact_availability_text`, `contact_focus_text`).
6. **Local In-Browser WebP Image Converter**
   - Automatic client-side conversion of uploaded raster images (`PNG`, `JPEG`, `WebP`, `BMP`) into sized, quality-tuned `.webp` files prior to upload, displaying original vs. converted size savings.
7. **Complete Removal of Old Tracker**
   - Remove all tracker tables, views, RPCs, cron jobs, Edge Functions, dashboard routes, tracker components, and `recharts`.
   - Remove the dashboard's unauthenticated public view (`(public)/`). `dashboard.geraldmanurung.site` becomes strictly private.

### Phase 2 — Blog Management (Explicitly Deferred)

- Blog authoring, editing, and publishing via the dashboard will be designed and built **only after Phase 1 is deployed and verified**.
- In Phase 1, `apps/web`'s existing file-based MDX blog (`apps/web/src/lib/blog.ts`, `apps/web/src/content/blog/*.md`, `apps/web/src/mdx-components.tsx`) stays completely untouched. No blog tables, routes, or renderers are created in Phase 1.

### Non-Goals & Anti-Goals

- **No public visitor surface on `dashboard.geraldmanurung.site`.** Unauthenticated requests redirect to `/auth/login`. `robots.ts` disallows all crawling (`Disallow: /`); `sitemap.ts` is removed.
- **No Next.js Draft Mode / cross-domain live preview on `apps/web`.** Draft previews (image thumbnails, gallery order, logo rendering, live Markdown preview) happen inside the dashboard editor.
- **No CTF, competition, review, resource, stats, LLM, or platform-sync features** in Phase 1.
- **No automatic `git commit` or `git push`**, and no AI attribution anywhere in repo-visible files.

---

## 3. Constraints & Technical Context

1. **Monorepo isolation:** `apps/web` (`geraldmanurung.site`) and `apps/dashboard` (`dashboard.geraldmanurung.site`) have separate `package.json` files (no npm workspaces) and separate Vercel projects with Ignored Build Steps (`git diff --quiet HEAD^ HEAD -- .`).
2. **Database access constraint:** Outbound ports `5432` and `6543` are blocked on the development machine. All SQL migrations run via the **Supabase Management API** (`POST /v1/projects/{ref}/database/query`), TypeScript types regenerate via `GET /v1/projects/{ref}/types/typescript?included_schemas=public`, and applied migrations are recorded in `supabase_migrations.schema_migrations`.
3. **Auth & security spine:** Preserve the audited single-owner boundary from `20260917150600_owner_security.sql`:
   - `private.app_config` (`owner_github_id`) with zero grants to `anon` or `authenticated`.
   - `public.is_owner()` (`security definer`, `stable`, `set search_path = public, pg_temp`) matching `auth.identities` (`provider = 'github'`, never `user_metadata`), wrapped in `coalesce(..., false)`.
   - App-layer defense-in-depth in `src/app/auth/callback/route.ts`, `src/app/(admin)/layout.tsx`, and every `"use server"` action via `isOwner(user)`.
   - Note: `src/app/auth/callback/route.ts` and `src/app/auth/login/page.tsx` currently redirect to `/entries` — update both to redirect to `/`.
4. **Design system:** Dark-only monochrome matching the 17 `--color-*` tokens in `apps/web/src/app/globals.css` and `apps/dashboard/src/app/globals.css`. Clean up existing references to undefined tokens (`--color-text-tertiary`, `--color-border-strong` -> `--color-text-muted`, `--color-border-hover`) as screens are rebuilt.
5. **Supabase free tier budget:** 1 GB Storage and 5 GB monthly egress — directly mitigated by client-side WebP conversion + resolution caps + file size limits.
6. **Next.js 16 conventions:** `apps/dashboard` uses `src/proxy.ts` exporting `proxy()` (not `middleware.ts`), Node.js runtime only. `apps/web` uses `next@16.2.9` — verify the exact `revalidateTag` signature in `apps/web/node_modules/next/dist/docs/` before implementing `/api/revalidate`.

---

## 4. Approaches Considered & Decision

| Approach | Summary | Tradeoff | Decision |
|---|---|---|---|
| **1. Purpose-Built Relational Supabase + Supabase Storage + On-Demand ISR** | Dedicated relational CMS tables (`projects`, `skills`, `project_skills`, `certificates`, `about_sections`, `about_section_items`, `social_links`, `site_profile`), `portfolio-media` Storage bucket with local WebP conversion, and `POST /api/revalidate` on `apps/web`. | Clean schema, strong typing, zero new vendors/accounts, fast cached portfolio reads. Storage free tier (1 GB / 5 GB egress) requires keeping videos compact. | **Selected** |
| **2. Relational Supabase + Cloudflare R2** | Same Postgres schema and ISR, but media uploads go to Cloudflare R2 via presigned URLs under a custom domain. | Higher video/egress headroom, but adds R2 bucket setup, S3 creds, CORS, and DNS work now. Easy to swap later since Postgres only stores URLs. | Deferred |
| **3. Repurpose `records` / `record_kinds` JSONB Engine** | Keep existing generic tracker schema and seed portfolio entities as kinds. | Avoids new tables, but fights multi-image galleries, Featured-3 ordering, structured About templates, and `project_skills` joins. | Rejected |

---

## 5. Business Processes & Core Flows

### 5.1 Authentication & Private Dashboard Access

1. Every route in `apps/dashboard` except `/auth/login` and `/auth/callback` is wrapped inside `(admin)/layout.tsx`.
2. `src/proxy.ts` refreshes the Supabase session cookie on requests.
3. `(admin)/layout.tsx` checks `getAuthedUser()` + `isOwner(user)`. Unauthenticated or non-owner requests redirect to `/auth/login`.
4. `auth/callback/route.ts` exchanges the GitHub OAuth PKCE code, verifies `isOwner(user)`, signs out non-owners with `?error=not_authorized`, and redirects the owner to `/`.
5. Every `"use server"` mutation and upload route handler re-runs `requireOwnerClient()` (checks `supabase.auth.getUser()` + `isOwner(user)`), and Postgres RLS enforces `public.is_owner()` on all writes and Storage mutations.

### 5.2 Draft / Publish & Live Site Sync Flow

1. **Draft state:** Every publishable entity (`projects`, `skills`, `certificates`, `about_sections`, `about_section_items`, `social_links`) has `is_published boolean not null default false`.
   - When `is_published = false`, the row is visible only to the owner in `apps/dashboard`. Database RLS blocks `anon` from reading it, so `apps/web` never receives draft rows.
   - Saving or editing an unpublished draft does **not** call `/api/revalidate`.
2. **Publishing / editing live content:**
   - Creating a record with `is_published = true`, toggling `is_published` (`false <-> true`), editing/reordering any published record, deleting a published record, or saving `site_profile` triggers a server-side call from `apps/dashboard` to `POST ${WEB_SITE_URL}/api/revalidate` with header `Authorization: Bearer ${REVALIDATE_SECRET}` and JSON body `{ "tags": [...] }`.
   - Tag mapping:
     - `projects`, `project_skills` -> `["projects", "skills"]` (because skills hover tooltips show linked projects)
     - `skills` -> `["skills", "projects"]` (because project cards render skill icons/labels)
     - `certificates` -> `["certificates"]`
     - `about_sections`, `about_section_items` -> `["about"]`
     - `social_links`, `site_profile` -> `["profile"]`
3. **Failure handling & manual sync:**
   - The database write always commits first. Revalidation is triggered immediately afterward.
   - If `POST /api/revalidate` returns non-2xx or times out (5s timeout), the server action returns `{ ok: true, revalidateWarning: "..." }` so edits are never lost. The dashboard shows a persistent warning banner/toast with a **"Retry Sync"** button, plus an always-available **"Sync Live Site"** button on Overview that revalidates all 5 tags (`["projects", "skills", "certificates", "about", "profile"]`).
4. **No cross-app Draft Mode:** Previewing happens inside `apps/dashboard` (image previews, card/logo previews, `react-markdown` live preview) before flipping `is_published = true`.

### 5.3 Local In-Browser WebP Image Converter & Media Upload Flow

All image, logo, video, and PDF inputs use a shared client component (`MediaUploader`) backed by a **two-path upload design** (to avoid Vercel's 4.5 MB Route Handler body limit on 10–20 MB GIFs/videos/PDFs while still enforcing server-side SVG sanitization):

1. **Client-side WebP conversion (browser, before network upload):**
   - For raster images (`image/png`, `image/jpeg`, `image/webp`, `image/bmp`):
     - Decode with `createImageBitmap(file)`.
     - Compute target dimensions preserving aspect ratio, never upscaling (`scale = min(1, maxEdge / max(w, h))`).
     - Draw onto an `OffscreenCanvas` (fallback to HTML `<canvas>`) with transparent background preserved (so PNG logos keep alpha transparency) and encode via `convertToBlob` / `toBlob("image/webp", quality)`.
     - Presets by slot:
       - **Project cover / gallery:** max `1920px` longest edge, quality `0.82`
       - **Certificate preview:** max `1600px` longest edge, quality `0.85`
       - **Profile portrait:** max `1200px` longest edge, quality `0.85`
       - **Raster tech / social logo:** max `256px` longest edge, quality `0.90`
     - Display immediate thumbnail preview + conversion badge (e.g., `2.4 MB PNG -> 142 KB WebP (-94%)`).
     - Safety check: if browser WebP encoding produces an empty/unsupported blob or is larger than an already-small `.webp` input, keep the original `.webp` (if `<= maxBytes`) or surface a clear error.
2. **Pass-through & size limits (not rasterized):**
   - **SVG logos (`image/svg+xml`):** max `512 KB`.
   - **Project hover GIF (`image/gif`):** max `10 MB`, uploaded raw.
   - **Project hover video (`video/mp4`, `video/webm`):** max `20 MB`, uploaded raw.
   - **CV PDF (`application/pdf`):** max `10 MB`, uploaded raw.
3. **Two-path upload transport (Vercel-safe):**
   - **Path A — Binary & media (`WebP`, `GIF`, `MP4/WebM`, `PDF`):** Client requests a short-lived signed upload URL from `POST /api/upload/sign` (owner-authenticated, validates slot, MIME type, and size limit, and generates the canonical bucket path), then uploads the file directly from the browser to Supabase Storage `portfolio-media` (gated by `public.is_owner()` Storage RLS). This bypasses Vercel's 4.5 MB payload cap cleanly.
   - **Path B — SVG logos (`image/svg+xml`, `<= 512 KB`):** Uploaded to `POST /api/upload/svg` (owner-authenticated), where a server-side SVG sanitizer rejects or strips `<script>`, `on*` event attributes, `javascript:`/`data:text/html` URIs, `<foreignObject>`, and external `<image>`/`<use>` references before writing to `portfolio-media`.
4. **Storage structure & cleanup:**
   - Single public bucket `portfolio-media` (public `SELECT` on `storage.objects`, `INSERT`/`UPDATE`/`DELETE` restricted to `public.is_owner()`).
   - Object keys:
     - `projects/{projectId}/{uuid}.webp` (or `.gif` / `.mp4` / `.webm`)
     - `skills/{skillKey}-{uuid}.{webp|svg}`
     - `certificates/{certId}-{uuid}.webp`
     - `profile/portrait-{uuid}.webp`
     - `profile/cv-{uuid}.pdf`
     - `links/{uuid}.{webp|svg}`
   - **Best-effort orphan cleanup:** When an existing item's image/logo/CV URL is replaced or deleted, if the previous URL belongs to this project's `portfolio-media` bucket, the server deletes the old Storage object after the DB mutation succeeds.
5. **URL fallback input:** Every media slot also accepts pasting a URL or existing repo-relative `/images/...` or `/assets/...` path so seeded items work immediately and can be replaced incrementally.

---

## 6. Data Model & Security Architecture

### 6.1 Tables

All tables live in `public`, enable RLS, revoke default writes from `anon`, and use `set_updated_at` triggers where `updated_at` exists.

#### `site_profile` (singleton)
| Column | Type | Notes |
|---|---|---|
| `id` | `text primary key default 'main' check (id = 'main')` | Enforces single row |
| `owner_name` | `text not null` | Default `'Gerald'` |
| `hero_headline` | `text not null` | e.g. `"Hi, I'm Gerald"` |
| `hero_subtitle` | `text not null` | |
| `hero_bio` | `text not null` | |
| `hero_status_messages` | `text[] not null default '{}'` | Rotating pill badges in Hero |
| `cv_url` | `text not null` | Public URL or `/assets/cv/GeraldManurung.pdf` |
| `home_about_title` | `text not null` | e.g. `'Engineer first. Security always.'` |
| `home_about_paragraphs` | `text[] not null default '{}'` | Shown in homepage `AboutSection` |
| `detailed_about_title` | `text not null` | e.g. `'About Gerald'` |
| `detailed_about_paragraphs` | `text[] not null default '{}'` | Shown in `/about` `DetailedAboutSection` |
| `portrait_url` | `text not null` | Shared across homepage & `/about` |
| `static_stats` | `jsonb not null` | `{ "projects_label": "7+", "years_count": 2, "uptime_label": "99%" }` |
| `security_values` | `text[] not null default '{}'` | Sidebar bullets on `SkillsSection` |
| `contact_availability_text` | `text not null` | e.g. `'available · replies ~24h'` |
| `contact_focus_text` | `text not null` | e.g. `'currently building Assetra'` |
| `updated_at` | `timestamptz not null default now()` | |

#### `social_links`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid primary key default gen_random_uuid()` | |
| `label` | `text not null` | e.g. `'GitHub'`, `'LinkedIn'`, `'Email'` |
| `href` | `text not null` | `https://...` or `mailto:...` |
| `description` | `text not null default ''` | Shown in Contact aside |
| `icon_kind` | `text not null check (icon_kind in ('builtin', 'uploaded'))` | |
| `icon_ref` | `text not null` | Builtin key (`github`, `linkedin`, `mail`, `globe`, `twitter`, `youtube`, `shield`) or Storage URL |
| `sort_order` | `int not null default 0` | |
| `is_published` | `boolean not null default false` | |
| `created_at` / `updated_at` | `timestamptz not null default now()` | |

#### `skills`
| Column | Type | Notes |
|---|---|---|
| `key` | `text primary key check (key ~ '^[a-z0-9-]+$')` | Canonical lowercase tech key (used by `project_skills` and `TechIcon`) |
| `label` | `text not null` | Display name (e.g. `'PostgreSQL'`) |
| `icon_kind` | `text not null check (icon_kind in ('builtin', 'uploaded', 'badge'))` | `builtin` = `react-icons` map; `uploaded` = Storage WebP/SVG; `badge` = text pill |
| `icon_ref` | `text not null` | Symbol/registry key (e.g. `'SiPostgresql'`), Storage URL, or badge text (e.g. `'WZ'`) |
| `color` | `text not null default 'var(--color-accent)'` | CSS var (`var(--brand-...)` / `var(--color-accent)`) or hex string |
| `show_in_marquee` | `boolean not null default true` | Controls whether it renders in **The Architecture** marquee |
| `sort_order` | `int not null default 0` | Marquee display order |
| `is_published` | `boolean not null default false` | |
| `created_at` / `updated_at` | `timestamptz not null default now()` | |

#### `projects`
| Column | Type | Notes |
|---|---|---|
| `id` | `text primary key check (id ~ '^[a-z0-9-]+$')` | URL-safe slug (`whispxr`, `panen-pas`, etc.) |
| `title` | `text not null` | |
| `description` | `text not null` | Multi-paragraph description |
| `category` | `text not null check (category in ('web-development', 'security', 'ctf'))` | |
| `status` | `text not null check (status in ('live', 'in-progress', 'archived'))` | |
| `preview_image` | `text` | Optional primary cover URL |
| `preview_images` | `text[] not null default '{}'` | Ordered gallery URLs |
| `preview_gif` | `text` | Optional hover GIF URL |
| `preview_video` | `text` | Optional hover MP4/WebM URL |
| `featured` | `boolean not null default false` | Homepage "Selected builds and security work" |
| `featured_order` | `smallint check (featured_order between 1 and 3)` | Explicit slot 1–3 when featured; partial unique index on `featured_order` where `featured = true and featured_order is not null` |
| `github_url` | `text` | |
| `live_url` | `text` | |
| `writeup_url` | `text` | |
| `devpost_url` | `text` | |
| `sort_order` | `int not null default 0` | Order on `/projects` |
| `is_published` | `boolean not null default false` | |
| `created_at` / `updated_at` | `timestamptz not null default now()` | |

#### `project_skills`
| Column | Type | Notes |
|---|---|---|
| `project_id` | `text not null references projects(id) on delete cascade` | |
| `skill_key` | `text not null references skills(key) on delete restrict` | Prevents deleting a skill still used by a project |
| `sort_order` | `int not null default 0` | Stack badge order on cards & detail overlay |
| `primary key` | `(project_id, skill_key)` | |

#### `certificates`
| Column | Type | Notes |
|---|---|---|
| `id` | `text primary key check (id ~ '^[a-z0-9-]+$')` | |
| `title` | `text not null` | |
| `issuer` | `text not null` | |
| `category` | `text not null check (category in ('web', 'security', 'community'))` | |
| `status` | `text not null check (status in ('completed', 'in-progress', 'planned'))` | |
| `summary` | `text not null` | |
| `date_label` | `text not null` | Preserves free-text year/date labels like `'2025'` |
| `preview_image` | `text` | |
| `credential_url` | `text` | |
| `sort_order` | `int not null default 0` | |
| `is_published` | `boolean not null default false` | |
| `created_at` / `updated_at` | `timestamptz not null default now()` | |

#### `about_sections` & `about_section_items`
```sql
about_sections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  eyebrow_label text not null,
  title text not null,
  description text,
  layout_type text not null check (layout_type in ('timeline', 'cards', 'markdown')),
  body_markdown text,                 -- used when layout_type = 'markdown'
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
)

about_section_items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references about_sections(id) on delete cascade,
  title text not null,
  subtitle text,                      -- e.g. org / role / issuer
  period text,                        -- e.g. '2026 - Present'
  highlights text[] not null default '{}',
  link_url text,
  link_label text,
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
)
```

### 6.2 RLS Policies & Security Verification

- **Owner policies (all 8 tables):** `for all to authenticated using (public.is_owner()) with check (public.is_owner())`.
- **Public read policies (`for select to anon, authenticated`):**
  - `site_profile`: `using (true)`
  - `social_links`, `skills`, `projects`, `certificates`, `about_sections`: `using (is_published = true)`
  - `about_section_items`: `using (is_published = true and exists (select 1 from about_sections s where s.id = section_id and s.is_published = true))`
  - `project_skills`: `using (exists (select 1 from projects p where p.id = project_id and p.is_published = true) and exists (select 1 from skills s where s.key = skill_key and s.is_published = true))`
- **Storage (`storage.objects` in `portfolio-media`):**
  - Public `SELECT` where `bucket_id = 'portfolio-media'`.
  - Owner `INSERT`, `UPDATE`, `DELETE` where `bucket_id = 'portfolio-media' and public.is_owner()`.
- **Verification discipline:** Before declaring the DB migration complete, run live HTTP probes against PostgREST + Storage with both the `anon` key (verifying drafts cannot be read and writes fail) and a throwaway non-owner authenticated user (verifying all writes and draft reads fail).

### 6.3 Initial Seed Data

- Seed `site_profile`, `social_links` (3 items), `skills` (all existing `techItems` + stack-only keys like `firebase`, `vercel`, `googlecloud`, `opensearch`, `redpanda`, `r2`, `midtrans`, `psycopg`, `python-telegram-bot`, `markdown`, `linux`, normalizing duplicate aliases like `postgres`/`postgresql` -> `postgresql` and `tailwind`/`tailwindcss` -> `tailwindcss`), `projects` (all 7 active projects from `apps/web/src/data/projects.ts`, normalizing `WHISPXR` id to `'whispxr'` or keeping `'whispxr'`/`'WHISPXR'` consistently — normalize to `'whispxr'` and keep `featured = true` + `featured_order = 1, 2, 3` on the exact top 3 currently rendered on the homepage: `assetra`, `panen-pas`, `bebas-qc`), `project_skills`, `certificates` (`cert-slot-1`, `cert-slot-2`), and `about_sections` (`community-and-leadership` as a `timeline` section with the 4 rows from `experiences.ts`), all with `is_published = true`.

---

## 7. Dashboard Information Architecture & Screen Flows

### Navigation Shell
Persistent sidebar (dark monochrome, 17 tokens, zero undefined token names):
- `Overview` (`/`)
- `Projects` (`/projects`)
- `Skills & Logos` (`/skills`)
- `Certificates` (`/certificates`)
- `About` (`/about`)
- `Links & Profile` (`/links`)
- Footer actions: `Sync Live Site` button, `View Live Site` (`geraldmanurung.site` in new tab), `Sign out`.

### Screen Sketches

#### `/` — Overview
```text
+-------------------------------------------------------------------+
| Overview                                     [Sync Live Site]     |
+-------------------------------------------------------------------+
| Projects (6 live / 1 draft)  | Skills (36 live / 0 draft)         |
| Certs    (2 live / 0 draft)  | About Sections (1 live)            |
+-------------------------------------------------------------------+
| Selected Builds (Homepage Top 3)                    [Manage ->]   |
|  1. Assetra       [Security]   [In Progress]                      |
|  2. Panen Pas     [Web Dev]    [Archived]                         |
|  3. Bebas QC      [Web Dev]    [Archived]                         |
+-------------------------------------------------------------------+
| Unpublished Drafts                                                |
|  • <list of draft projects, certs, sections, or "All caught up">  |
+-------------------------------------------------------------------+
```

#### `/projects`, `/projects/new`, `/projects/[id]`
```text
+-------------------------------------------------------------------+
| Projects                                          [+ New Project] |
+-------------------------------------------------------------------+
| Selected Builds & Security Work (Homepage Top 3)                  |
|  Slot 1: [Assetra v]   Slot 2: [Panen Pas v]   Slot 3: [Bebas QC] |
|  (Only published projects selectable)              [Save Featured]|
+-------------------------------------------------------------------+
| Filter: [All] [Web Dev] [Security] [CTF]  [Status v] [Search...]  |
| Order | Title      | Category | Status | Featured | State         |
|  ^ v  | Assetra    | Security | InProg | Slot 1   | [Published]   |
|  ^ v  | CrowdFlow  | Web Dev  | InProg | —        | [Published]   |
+-------------------------------------------------------------------+
```
Project Form (`/projects/new` & `/projects/[id]`):
- **Core Details:** Title, Slug (`id`, locked or warn-on-rename after creation), Category, Status, Sort Order, Published toggle.
- **Description:** Multi-line editor (kept compatible with `apps/web`'s display).
- **Media (with Local WebP Converter):**
  - Cover Image (`MediaUploader` preset `1920px` WebP + URL input).
  - Gallery Images (multi-file dropzone -> local WebP conversion -> ordered list with up/down/remove).
  - Hover GIF (`image/gif`) & Hover Video (`video/mp4` / `video/webm`).
- **Tech Stack (`project_skills`):** Searchable multi-select showing each skill's rendered logo + inline **"+ Quick Add Skill/Logo"** drawer so missing logos never block project creation.
- **Links:** GitHub URL, Live URL, Writeup URL, Devpost URL.

#### `/skills` — The Architecture & Tech Logos
```text
+-------------------------------------------------------------------+
| The Architecture — Skills & Tech Logos           [+ Add Skill]    |
+-------------------------------------------------------------------+
| Tab / Section 1: Tech Stack & Logos                               |
|  [Icon] Key         Label         Kind     Marquee  Order  State  |
|  [img]  postgresql  PostgreSQL    builtin  [x]      1      [Live] |
|  [svg]  redpanda    Redpanda      uploaded [ ]      31     [Live] |
+-------------------------------------------------------------------+
| Add / Edit Skill Drawer / Modal:                                  |
|  Key · Label · Icon Kind (Built-in | Upload Logo | Text Badge)    |
|  Upload Logo -> PNG/JPG auto-converts to 256px WebP; SVG sanitized|
|  Color picker / CSS var · Show in Marquee · Sort Order · Published|
+-------------------------------------------------------------------+
| Section 2: Security Values (Sidebar Bullets)                      |
|  • Cryptography                           [Edit] [Up/Down] [Del]  |
|  [+ Add value]                                       [Save]       |
+-------------------------------------------------------------------+
```

#### `/certificates`, `/certificates/new`, `/certificates/[id]`
- Filterable table by category (`web | security | community`), status, and Draft/Published state, with sort ordering (`^ v`).
- Form: Title, Slug (`id`), Issuer, Category, Status, Date Label, Summary, Preview Image (`MediaUploader` preset `1600px` WebP), Credential URL, Sort Order, Published toggle.

#### `/about` — Bio, Portrait, Stats & Custom Sections
```text
+-------------------------------------------------------------------+
| About Page                                                        |
+-------------------------------------------------------------------+
| [Profile & Bio]   [About Sections]                                |
+-------------------------------------------------------------------+
| Profile & Bio:                                                    |
|  • Homepage About Title & Paragraphs                              |
|  • /about Detailed Bio Paragraphs                                 |
|  • Portrait Image (MediaUploader -> 1200px WebP)                  |
|  • Static Stat Cards (Projects label, Years, Uptime; GitHub live) |
|                                                    [Save Profile] |
+-------------------------------------------------------------------+
| About Sections (/about):                        [+ Add Section]   |
|  1. Community & Leadership Impact [timeline] [4 items] [Live]     |
|  2. <Custom Section>              [cards]    [2 items] [Draft]    |
|  Choose template on "+ Add Section":                              |
|   ( ) Timeline   ( ) Card / Bullet List   ( ) Markdown Block      |
+-------------------------------------------------------------------+
```
Clicking a section opens `/about/sections/[id]`:
- Edit Eyebrow Label, Title, Description, Sort Order, Published toggle.
- If `layout_type = 'markdown'`: live side-by-side `MarkdownEditor` (`react-markdown`).
- If `layout_type = 'timeline' | 'cards'`: ordered CRUD list of `about_section_items` (Title, Subtitle/Org, Period, Highlights bullet list, Optional Link URL + Label, Published toggle).

#### `/links` — Personal Links, CV & Hero Status
- **Social Links:** Ordered CRUD table (Label, URL, Description, Icon (`builtin` or uploaded WebP/SVG logo), Sort Order, Published toggle).
- **CV / Resume:** PDF `MediaUploader` (`application/pdf`, max 10 MB) + current download URL.
- **Hero & Contact Copy:** Hero Headline, Subtitle, Bio, Rotating Status Messages list, Contact availability & focus strings.

---

## 8. `apps/web` Integration Contract

1. **Dependencies & Config:**
   - Install `@supabase/supabase-js` in `apps/web` (for anon read queries) and `react-markdown` (for rendering `markdown`-layout `about_sections`, matching `apps/dashboard` without `dangerouslySetInnerHTML`).
   - Configure `apps/web/next.config.ts` `images.remotePatterns` to allow the Supabase Storage hostname (`<project-ref>.supabase.co/storage/v1/object/public/**`).
   - Add env vars to `apps/web`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `REVALIDATE_SECRET`.
   - Add env vars to `apps/dashboard`: `WEB_SITE_URL`, `REVALIDATE_SECRET`.
2. **Cached Server Queries (`apps/web/src/lib/cms.ts`):**
   - Server-only fetchers wrapped in `unstable_cache` with tags:
     - `getPublishedProjects()` (`tags: ["projects", "skills"]`)
     - `getPublishedSkillsAndValues()` (`tags: ["skills", "projects"]`)
     - `getPublishedCertificates()` (`tags: ["certificates"]`)
     - `getPublishedAboutData()` (`tags: ["about", "profile"]`)
     - `getSiteProfileAndLinks()` (`tags: ["profile"]`)
   - Graceful fallback: if Supabase env vars are missing (e.g., local CI/preview without secrets) or a query errors, log and fall back to the existing static TypeScript defaults so `geraldmanurung.site` never 500s.
3. **On-Demand Revalidation Endpoint (`apps/web/src/app/api/revalidate/route.ts`):**
   - `POST` handler checks `Authorization: Bearer ${REVALIDATE_SECRET}` using timing-safe comparison.
   - Validates `tags` against allowlist `["projects", "skills", "certificates", "about", "profile"]`.
   - Calls `revalidateTag(...)` for each requested tag (verifying exact Next 16 signature against `apps/web/node_modules/next/dist/docs/`).
4. **Component Wiring in `apps/web`:**
   - Server page/section wrappers fetch CMS data and pass props into existing client components (`ProjectsPreviewSection`, `ProjectsGrid`, `SkillsSection`, `LongSkillSection`, `CertificatesSection`, `CertificatesPage`, `HeroSection`, `ContactSection`, `Footer`, `DetailedAboutSection`, `AboutSection`), preserving existing Framer Motion animations, overlays, and visual design verbatim.
   - `TechIcon.tsx` accepts resolved skill icon metadata (`icon_kind: 'builtin' | 'uploaded' | 'badge'`) so uploaded logos render cleanly at icon size with fallback to badge text.
   - `SkillsSection` & `LongSkillSection` split `show_in_marquee` skills evenly across 2 marquee rows (`Math.ceil(items.length / 2)`) and compute tooltip `relatedProjects` directly from `project_skills`.
   - `DetailedAboutSection` renders `about_sections` in `sort_order`: `timeline` uses the existing 4-column/vertical timeline + `ExperienceDetailsOverlay`; `cards` renders a glass card grid; `markdown` renders via `react-markdown`.
   - **Unchanged in Phase 1:** Blog MDX routes/files, Contact form (Resend + Turnstile + Upstash), and live GitHub commit counter (`fetchGithubCommit()`).

---

## 9. Old Tracker Removal Checklist

### Supabase Database & Functions
- Drop cron job `weekly-analysis` and function `private.trigger_weekly_analysis()`.
- Drop old tracker tables, views, triggers, and functions cleanly via a single reset migration (preserving `private.app_config`, `public.owner_id()`, and `public.is_owner()`):
  - Views: `public_entries`, `public_records`, `tag_usage`, `time_rollup`.
  - Tables: `record_links`, `records`, `record_kinds`, `import_batches`, `sync_runs`, `platform_accounts`, `analyses`, `platforms`.
  - Functions: `stats_kpis`, `stats_activity`, `stats_by_rank`, `stats_by_platform`, `stats_by_tag`, `stats_by_field`, `review_prefill`, `compute_stats_snapshot`, `private.*` helpers, `private.validate_record`.
- Delete/undeploy Edge Functions:
  - Remove `apps/dashboard/supabase/functions/analyze/`, `generate-writeup/`, `parse-import/`, `_shared/llm/`, `_shared/adapters/`, `_shared/supabase.ts` (and delete deployed functions in Supabase).

### `apps/dashboard` Code & Dependencies
- Remove routes: `src/app/(public)/`, `src/app/(admin)/entries/`, `src/app/(admin)/records/`, `src/app/(admin)/stats/`.
- Remove components: `src/components/records/`, `src/components/stats/`, `DifficultyBadge.tsx`, `PlatformIcon.tsx`, `TagInput.tsx`, `FilterBar.tsx`, `DataTable.tsx` (or replace with CMS-specific list/table helpers).
- Remove libs: `src/lib/kinds.ts`, `src/lib/types.ts` (replace with CMS types), `src/lib/actions/records.ts`, `src/lib/json.ts`.
- Remove unused npm dependency: `recharts` from `apps/dashboard/package.json`.
- Update `src/app/robots.ts` to `disallow: "/"` and delete `src/app/sitemap.ts`.
- Update `src/app/auth/callback/route.ts` and `src/app/auth/login/page.tsx` redirect target from `/entries` to `/`.

---

## 10. Left to the Builder

- Exact SQL migration numbering and file split under `apps/dashboard/supabase/migrations/` (preserving `supabase_migrations.schema_migrations` tracking via Management API).
- Exact drag-and-drop vs. up/down button controls for `sort_order` and gallery image ordering.
- Exact UI layout spacing and toast/notification component within the 17 `--color-*` monochrome tokens in `apps/dashboard/src/app/globals.css`.
- Verifying Next.js 16 `revalidateTag` argument signature against `apps/web/node_modules/next/dist/docs/` during implementation.
- Mapping `apps/web/public/assets/icons/*` and existing `/images/*` paths cleanly in the initial seed migration.
