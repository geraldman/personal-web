# Portfolio CMS v2 Correlation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task in branch `feat/cms`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align `apps/dashboard` (Portfolio CMS) and the Supabase schema with the Apple Pro Kinetic v2 redesign in `apps/web` — expanding Selected Builds to Top 6, adding CMS-managed Core Stack domain categories, moving Hero roles/portrait/stats and Engineering Principles to match the live layout, tightening icon upload presets, and wiring the new fields into `apps/web`.

**Architecture:** One backwards-compatible Supabase migration (`20261223110000_correlate_cms_with_web_v2.sql`) expands `projects.featured_order` to `1..6`, adds `skills.category` (backfilled from the existing key map), and adds `site_profile.hero_roles`. Four parallel `helium-executor` subagents update disjoint slices of `apps/dashboard` in Wave 2, followed by a single isolated `apps/web` consumer task in Wave 3 so concurrent edits in the user's web checkout remain conflict-free.

**Tech Stack:** Next.js 16.2.9 (App Router, Server Actions), React 19, TypeScript 5 (strict), Supabase Postgres + Storage, Node built-in test runner (`node --experimental-strip-types --test`).

**Spec:** Correlates live `apps/web` v2 (`docs/superpowers/specs/2026-12-22-apple-pro-kinetic-redesign-design.md`, commits `14764f4..d893791` on `master`) with `apps/dashboard` (`master` @ `d893791`).

## Global Constraints

- **Branch isolation:** Base `feat/cms` on `master` (`d893791`) inside an isolated worktree or branch workspace so the primary workspace (where the user edits `apps/web`) stays untouched.
- **No root npm commands:** Never run `npm` at repo root; each app has its own `package.json`.
- **Remote CI by default:** Do not run local full builds, `next start`, or Playwright locally unless explicitly requested; remote `.github/workflows/ci.yml` verifies tests, `tsc --noEmit`, ESLint, builds, and E2E on branch push.
- **No automatic push or destructive DB resets:** Migrations must be strictly additive/backwards-compatible (`IF NOT EXISTS`, safe defaults, backfill existing rows) and never drop data.
- **No AI attribution:** Zero assistant/AI attribution in commits, comments, SQL, or UI copy.
- **Preserve existing E2E & unit contracts:** Keep `show_in_marquee` column name in DB for zero-downtime compatibility; keep `"Title — Description"` string storage in `site_profile.security_values` so existing rows render without migration.

## Review Focus

1. **Legacy plain-text `security_values` without `" — "`:** Existing or hand-entered principles without an em-dash separator must load cleanly into the structured Title/Description editor (as Title with empty Description, or Description-only without losing text) and never emit dangling `" — "` suffixes when saved.
2. **Duplicate or sparse Top-6 featured slots:** Selecting the same project in slots 1 and 6 must fail validation before any DB write; leaving slots 2 and 5 empty must assign exact `featured_order` values (`1, 3, 4, 6`) without triggering `projects_featured_order_unique` (PG `23505`).
3. **Empty or whitespace-only `hero_roles`:** Saving an empty roles list or blank lines must either reject cleanly or fall back to `["Software Engineer", "Security Engineer"]` so `RoleTypewriter` on `apps/web` never renders a blank `<h1>` line or throws on modulo zero.
4. **Unmigrated or unknown `skills.category`:** If `apps/web` reads a row before the migration runs (or receives an unexpected category string), `resolveSkillCategory` must gracefully fall back to the key map and then `"other"` without hiding the skill.
5. **Portrait asset orphan cleanup after moving uploader to Hero:** Replacing a Supabase Storage portrait from `HeroProfileForm` (`updateHeroAndContactProfile`) must call `deleteReplacedStorageAsset` on the previous `portrait_url` (never deleting local `/assets/...` paths) and revalidate both `["profile", "about"]`.

---

## Execution Topology (Subagent-Driven in `feat/cms`)

```text
Pre-flight: Rebase/reset feat/cms onto master (d893791) in isolated worktree
   │
   ▼
Wave 1 (Foundation — 1 subagent)
   └── Task 1: Supabase migration, DB types, seed, shared category & principle helpers
   │
   ▼
Wave 2 (4 parallel helium-executor subagents — strictly disjoint files in apps/dashboard)
   ├── Task 2: Selected Builds Top-6 (featured-order, projects action, FeaturedPanel, Overview)
   ├── Task 3: Core Stack Categories & Copy (skills action, SkillModal, SkillsManager, /skills)
   ├── Task 4: Hero Roles, Portrait & Stats (links action, HeroProfileForm, /links, Sidebar)
   └── Task 5: About Bento, Structured Principles & 128px Icon Preset (about action, AboutProfileForm, SecurityValuesEditor, /about, presets)
   │
   ▼
Wave 3 (Web Consumer Wiring — 1 subagent, coordinate with user's concurrent web edits)
   └── Task 6: Wire hero_roles, skills.category, and show_in_marquee filter in apps/web
   │
   ▼
Wave 4 (Verification & PR)
   └── Whole-branch ponytail-review → user review → push feat/cms → remote CI + apply Supabase migration
```

---

### Task 1: Supabase Schema Migration, Types, Seed & Shared Helpers

**Files:**
- Create: `apps/dashboard/supabase/migrations/20261223110000_correlate_cms_with_web_v2.sql`
- Modify: `apps/dashboard/supabase/database.types.ts`
- Modify: `apps/dashboard/supabase/seed.sql`
- Modify: `apps/dashboard/src/lib/cms-types.ts`
- Create: `apps/dashboard/src/lib/skill-categories.ts`
- Create: `apps/dashboard/src/lib/security-values.ts`
- Test: `apps/dashboard/tests/skill-categories.test.ts`
- Test: `apps/dashboard/tests/security-values.test.ts`

**Interfaces:**
- Consumes: Existing `public.projects`, `public.skills`, `public.site_profile` schema (`20261130120100_portfolio_cms_schema.sql`).
- Produces:
  - `apps/dashboard/src/lib/cms-types.ts`:
    - `export type SkillCategorySlug = "languages" | "web-frameworks" | "data-streaming" | "infrastructure" | "security" | "other";`
    - `export type FeaturedSlotOrder = 1 | 2 | 3 | 4 | 5 | 6;`
    - `export type FeaturedSlots = [string | null, string | null, string | null, string | null, string | null, string | null];`
  - `apps/dashboard/src/lib/skill-categories.ts`:
    - `export const SKILL_CATEGORY_OPTIONS: ReadonlyArray<{ value: SkillCategorySlug; label: string }>`
    - `export function isSkillCategory(value: unknown): value is SkillCategorySlug`
    - `export function resolveDefaultSkillCategory(key: string): SkillCategorySlug`
    - `export function getSkillCategoryLabel(slug: string): string`
  - `apps/dashboard/src/lib/security-values.ts`:
    - `export interface PrincipleDraft { title: string; detail: string }`
    - `export function parsePrinciple(raw: string): PrincipleDraft`
    - `export function serializePrinciple(draft: PrincipleDraft): string`
    - `export function normalizeSecurityValues(values: string[]): string[]`

- [ ] **Step 1: Write unit tests for `skill-categories.ts` and `security-values.ts`**

Create `apps/dashboard/tests/skill-categories.test.ts` pinning:
- `isSkillCategory("security") === true` and `isSkillCategory("unknown") === false`.
- `resolveDefaultSkillCategory("typescript") === "languages"`, `resolveDefaultSkillCategory("nextjs") === "web-frameworks"`, `resolveDefaultSkillCategory("redpanda") === "data-streaming"`, `resolveDefaultSkillCategory("docker") === "infrastructure"`, `resolveDefaultSkillCategory("wazuh") === "security"`, `resolveDefaultSkillCategory("custom-tool") === "other"`.
- `getSkillCategoryLabel("data-streaming") === "Data & Streaming"` and unknown falls back to `"Other"`.

Create `apps/dashboard/tests/security-values.test.ts` pinning Review Focus #1:
- `parsePrinciple("Secure by default — enforce least privilege")` → `{ title: "Secure by default", detail: "enforce least privilege" }`.
- `parsePrinciple("Plain principle without separator")` → `{ title: "Plain principle without separator", detail: "" }`.
- `serializePrinciple({ title: "Secure by default", detail: "enforce least privilege" })` → `"Secure by default — enforce least privilege"`.
- `serializePrinciple({ title: "Only title", detail: "   " })` → `"Only title"` (no dangling `" — "`).
- `serializePrinciple({ title: "  ", detail: "Only detail" })` → `"Only detail"`.
- `normalizeSecurityValues(["  ", "A — B", "C"])` → `["A — B", "C"]`.

- [ ] **Step 2: Create migration `apps/dashboard/supabase/migrations/20261223110000_correlate_cms_with_web_v2.sql`**

SQL must be idempotent and strictly additive:
1. Replace `projects.featured_order` CHECK constraint (`between 1 and 3` → `between 1 and 6`) by dropping the existing constraint safely (`alter table public.projects drop constraint if exists projects_featured_order_check;`) and adding `constraint projects_featured_order_check check (featured_order between 1 and 6)`.
2. Add `category text not null default 'other'` to `public.skills` (`add column if not exists`) with `constraint skills_category_check check (category in ('languages', 'web-frameworks', 'data-streaming', 'infrastructure', 'security', 'other'))`, then run idempotent `UPDATE public.skills SET category = ... WHERE category = 'other'` backfilling all known keys matching `apps/web/src/lib/skill-categories.ts`.
3. Add `hero_roles text[] not null default array['Software Engineer', 'Security Engineer']` to `public.site_profile` (`add column if not exists`).
4. Update `public.site_profile` portrait fallback in `seed.sql` to `'/assets/gerald-potrait.webp'`.

- [ ] **Step 3: Implement `skill-categories.ts`, `security-values.ts`, and update `cms-types.ts`, `database.types.ts`, and `seed.sql`**

- Update `apps/dashboard/supabase/database.types.ts` adding `category: string` (Row/Insert?/Update?) on `skills` and `hero_roles: string[]` (Row/Insert?/Update?) on `site_profile`.
- Add `SkillCategorySlug`, `FeaturedSlotOrder`, `FeaturedSlots` to `apps/dashboard/src/lib/cms-types.ts`.
- Implement `skill-categories.ts` and `security-values.ts` matching the exact signatures above.
- Update `apps/dashboard/supabase/seed.sql` so local resets seed `hero_roles`, `portrait_url = '/assets/gerald-potrait.webp'`, and `skills.category`.

- [ ] **Step 4: Commit Task 1**

```bash
git add apps/dashboard/supabase/ apps/dashboard/src/lib/cms-types.ts apps/dashboard/src/lib/skill-categories.ts apps/dashboard/src/lib/security-values.ts apps/dashboard/tests/skill-categories.test.ts apps/dashboard/tests/security-values.test.ts
git commit -m "feat(dashboard): add v2 schema migration, skill categories, and principle helpers"
```

---

### Task 2: Selected Builds Top-6 Featured Slots (Wave 2 — Parallel Subagent A)

**Files:**
- Modify: `apps/dashboard/src/lib/actions/featured-order.ts`
- Modify: `apps/dashboard/src/lib/actions/projects.ts` (`saveFeaturedProjects` signature & phase 2 comment)
- Modify: `apps/dashboard/src/components/projects/FeaturedPanel.tsx`
- Modify: `apps/dashboard/src/app/(admin)/page.tsx`
- Test: `apps/dashboard/tests/featured-order.test.ts`

**Interfaces:**
- Consumes: `FeaturedSlotOrder`, `FeaturedSlots` from `apps/dashboard/src/lib/cms-types.ts` (Task 1).
- Produces:
  - `buildFeaturedUpdatePlan(selectedIds: FeaturedSlots): FeaturedUpdatePlan` (supports slots `1..6`).
  - `saveFeaturedProjects(slotIds: FeaturedSlots): Promise<ActionResult>`.

- [ ] **Step 1: Update `apps/dashboard/tests/featured-order.test.ts`**

Update existing tests to 6-slot tuples and add tests pinning Review Focus #2:
- Rejects duplicate project selected in slot 1 and slot 6 (`error` matches `/1[–-]6|once|duplicate/i`).
- Produces clear-then-assign assignments for 6 distinct projects (`featured_order: 1..6`).
- Preserves explicit slot numbers for sparse selections (`["a", null, "b", null, null, "c"]` → orders `1, 3, 6`).

- [ ] **Step 2: Expand `featured-order.ts` and `saveFeaturedProjects` to 6 slots**

- In `apps/dashboard/src/lib/actions/featured-order.ts`: change `featured_order` to `FeaturedSlotOrder` (`1 | 2 | 3 | 4 | 5 | 6`), accept `FeaturedSlots`, loop `i = 0..5`, and update error copy to `"Each project can only be selected once across Featured Slots 1–6."`.
- In `apps/dashboard/src/lib/actions/projects.ts`: update `saveFeaturedProjects` parameter type from 3-tuple to `FeaturedSlots`.

- [ ] **Step 3: Update `FeaturedPanel.tsx` and Overview `(admin)/page.tsx`**

- In `apps/dashboard/src/components/projects/FeaturedPanel.tsx`:
  - Build 6-element `initialSlots` for `featured_order` `1..6` and sync state cleanly on `projects` prop refresh.
  - Render 6 slots in `grid gap-3 sm:grid-cols-2 lg:grid-cols-3`.
  - Update heading to `"Selected Builds (Homepage Top 6)"` and saved toast to `"Featured Top-6 saved."`.
- In `apps/dashboard/src/app/(admin)/page.tsx`:
  - Update section heading from `"Selected Builds (Homepage Top 3)"` to `"Selected Builds (Homepage Top 6)"`.

- [ ] **Step 4: Commit Task 2**

```bash
git add apps/dashboard/src/lib/actions/featured-order.ts apps/dashboard/src/lib/actions/projects.ts apps/dashboard/src/components/projects/FeaturedPanel.tsx "apps/dashboard/src/app/(admin)/page.tsx" apps/dashboard/tests/featured-order.test.ts
git commit -m "feat(dashboard): expand Selected Builds featured slots from top 3 to top 6"
```

---

### Task 3: Core Stack Domain Categories & Copy Alignment (Wave 2 — Parallel Subagent B)

**Files:**
- Modify: `apps/dashboard/src/lib/actions/skills.ts`
- Modify: `apps/dashboard/src/components/skills/SkillModal.tsx`
- Modify: `apps/dashboard/src/components/skills/SkillsManager.tsx`
- Modify: `apps/dashboard/src/app/(admin)/skills/page.tsx`

**Interfaces:**
- Consumes: `SkillCategorySlug` from `apps/dashboard/src/lib/cms-types.ts`; `SKILL_CATEGORY_OPTIONS`, `isSkillCategory`, `resolveDefaultSkillCategory`, `getSkillCategoryLabel` from `apps/dashboard/src/lib/skill-categories.ts` (Task 1).
- Produces: `UpsertSkillInput` with optional `category?: SkillCategorySlug` persisted to `skills.category`.

- [ ] **Step 1: Wire `category` in `apps/dashboard/src/lib/actions/skills.ts`**

- Extend `UpsertSkillInput` with `category?: SkillCategorySlug`.
- In `upsertSkill`: resolve `const category = isSkillCategory(input.category) ? input.category : resolveDefaultSkillCategory(key);` and include `category` in both `insert` and `update` payloads (respecting the existing duplicate-key guard from `83ac729`).
- Revalidate `["skills", "projects"]` on published changes.

- [ ] **Step 2: Add Domain Category selector and Core Stack copy in `SkillModal.tsx`**

- Add `category` state initialized from `initialSkill?.category` (validated via `isSkillCategory`, defaulting via `resolveDefaultSkillCategory(initialSkill?.key ?? "")`).
- When creating a new skill and the user hasn't manually changed category, auto-suggest category via `resolveDefaultSkillCategory(nextKey)` when key changes.
- Add Domain Category `<Select>` using `SKILL_CATEGORY_OPTIONS`.
- Update uploaded logo helper label to `"Logo File (SVG <= 512 KB, or PNG/JPG -> 128px WebP)"` and checkbox label from `"Show in homepage marquee"` to `"Show in homepage Core Stack"`.

- [ ] **Step 3: Add Category column + filter pills & rename Marquee copy in `SkillsManager.tsx` and `/skills/page.tsx`**

- In `apps/dashboard/src/components/skills/SkillsManager.tsx`:
  - Update subtitle from `"Manage icons for The Architecture marquee and project tech stacks."` to `"Manage icons, domain categories, and visibility for the Core Stack cluster and project stacks."`.
  - Add lightweight client-side category filter pills (`All` + `SKILL_CATEGORY_OPTIONS` with counts) above the table.
  - Add a `Category` column displaying `getSkillCategoryLabel(skill.category)`.
  - Rename `Marquee` column header & badge text to `Core Stack` (`"Visible"` / `"Hidden"`).
- In `apps/dashboard/src/app/(admin)/skills/page.tsx`:
  - Rename `<h1>` from `"The Architecture — Skills & Logos"` to `"Core Stack — Skills & Logos"`.
  - Remove `SecurityValuesEditor` import/render and the `site_profile` query (Engineering Principles move to `/about` in Task 5).

- [ ] **Step 4: Commit Task 3**

```bash
git add apps/dashboard/src/lib/actions/skills.ts apps/dashboard/src/components/skills/SkillModal.tsx apps/dashboard/src/components/skills/SkillsManager.tsx "apps/dashboard/src/app/(admin)/skills/page.tsx"
git commit -m "feat(dashboard): add Core Stack domain categories and remove legacy marquee copy"
```

---

### Task 4: Hero Roles, Portrait & Stat Bar Consolidation (Wave 2 — Parallel Subagent C)

**Files:**
- Modify: `apps/dashboard/src/lib/actions/links.ts`
- Modify: `apps/dashboard/src/components/links/HeroProfileForm.tsx`
- Modify: `apps/dashboard/src/app/(admin)/links/page.tsx`
- Modify: `apps/dashboard/src/components/layout/Sidebar.tsx`
- Test: `apps/dashboard/tests/hero-profile.test.ts` (create helper unit test for `normalizeHeroRoles`)

**Interfaces:**
- Consumes: `StaticStats` from `apps/dashboard/src/lib/cms-types.ts`, `deleteReplacedStorageAsset` from `apps/dashboard/src/lib/storage-cleanup.ts`, `validateExternalOrRelativeUrl` from `apps/dashboard/src/lib/url-validation.ts`.
- Produces:
  - `export function normalizeHeroRoles(raw: string[]): string[]` (extracted into `apps/dashboard/src/lib/hero-roles.ts` so unit tests can import without `"use server"` boundary).
  - Updated `HeroAndContactInput` in `apps/dashboard/src/lib/actions/links.ts` accepting `hero_roles: string[]`, `portrait_url: string`, and `static_stats: StaticStats`.

- [ ] **Step 1: Write unit test `apps/dashboard/tests/hero-profile.test.ts` and helper `apps/dashboard/src/lib/hero-roles.ts`**

Pin Review Focus #3:
- `normalizeHeroRoles([" Software Engineer ", "", "Security Engineer", "Software Engineer"])` → `["Software Engineer", "Security Engineer"]` (trims, drops empties, deduplicates case-insensitively while preserving order).
- `normalizeHeroRoles(["", "   "])` → `["Software Engineer", "Security Engineer"]` (safe non-empty fallback).

- [ ] **Step 2: Update `updateHeroAndContactProfile` in `apps/dashboard/src/lib/actions/links.ts`**

- Add `hero_roles: string[]`, `portrait_url: string`, and `static_stats: StaticStats` to `HeroAndContactInput`.
- Validate `portrait_url` with the existing URL validator (same rule as `about.ts`), normalize `hero_roles` via `normalizeHeroRoles`, and normalize `static_stats` (`projects_label || "7+"`, finite `years_count`, `uptime_label || "99%"`).
- Fetch existing `cv_url, portrait_url` before update; after update, clean up BOTH replaced `cv_url` and replaced `portrait_url` via `deleteReplacedStorageAsset` (pinning Review Focus #5).
- Revalidate `/links`, `/about`, `/` and call `triggerRevalidate(["profile", "about"])`.

- [ ] **Step 3: Upgrade `HeroProfileForm.tsx`, `/links/page.tsx`, and `Sidebar.tsx`**

- In `apps/dashboard/src/components/links/HeroProfileForm.tsx`:
  - Add `MediaUploader` for `slot="profile-portrait"` (`label="Hero Portrait Image (1200px WebP)"`) alongside the CV uploader.
  - Add **Hero Rotating Roles (Typewriter)** dynamic list editor (add / remove / reorder inputs) right under `Hero Headline`, with helper note `"Typed live in the Hero headline (minimum 1 role)."`
  - Add helper note under `Hero Subtitle`: `"Text after '·' displays as the credential line below the rotating role."`
  - Add **Hero Stat Bar Counters** (`Projects Stat Label`, `Years Count`, `Uptime Stat Label` — noting GitHub commits are fetched automatically).
  - Rename `"Contact Terminal Availability"` → `"Contact Availability Badge"` and `"Contact Terminal Focus"` → `"Contact Focus Line"`.
- In `apps/dashboard/src/app/(admin)/links/page.tsx`:
  - Update heading to `"Hero, Links & Contact"` and description to `"Manage your hero headline, rotating roles, portrait, stat counters, downloadable CV, social links, and contact copy."`.
- In `apps/dashboard/src/components/layout/Sidebar.tsx`:
  - Rename nav item `"/links"` label from `"Links & Profile"` to `"Hero, Links & Contact"`.

- [ ] **Step 4: Commit Task 4**

```bash
git add apps/dashboard/src/lib/hero-roles.ts apps/dashboard/tests/hero-profile.test.ts apps/dashboard/src/lib/actions/links.ts apps/dashboard/src/components/links/HeroProfileForm.tsx "apps/dashboard/src/app/(admin)/links/page.tsx" apps/dashboard/src/components/layout/Sidebar.tsx
git commit -m "feat(dashboard): consolidate hero roles, portrait, and stat counters into Hero & Contact form"
```

---

### Task 5: Home About Bento, Structured Engineering Principles & 128px Icon Preset (Wave 2 — Parallel Subagent D)

**Files:**
- Modify: `apps/dashboard/src/lib/actions/about.ts`
- Modify: `apps/dashboard/src/components/about/AboutProfileForm.tsx`
- Modify: `apps/dashboard/src/components/skills/SecurityValuesEditor.tsx`
- Modify: `apps/dashboard/src/app/(admin)/about/page.tsx`
- Modify: `apps/dashboard/src/lib/media/presets.ts`
- Test: `apps/dashboard/tests/media-presets.test.ts`

**Interfaces:**
- Consumes: `parsePrinciple`, `serializePrinciple`, `normalizeSecurityValues` from `apps/dashboard/src/lib/security-values.ts` (Task 1); `updateSecurityValues` from `apps/dashboard/src/lib/actions/skills.ts` (already exists, no signature change).
- Produces:
  - Structured two-field `SecurityValuesEditor` rendered on `/about` (persisting `"Title — Description"` strings).
  - `MEDIA_PRESETS["skill-logo"].maxEdge === 128` and `MEDIA_PRESETS["link-icon"].maxEdge === 128` (`quality: 0.85`).

- [ ] **Step 1: Update `apps/dashboard/src/lib/actions/about.ts` and `AboutProfileForm.tsx`**

- In `apps/dashboard/src/lib/actions/about.ts`: make `portrait_url` and `static_stats` optional on `AboutProfileInput` so `AboutProfileForm` updates only `home_about_title`, `home_about_paragraphs`, `detailed_about_title`, and `detailed_about_paragraphs` without clobbering Hero portrait/stats (while staying backwards-compatible if passed).
- In `apps/dashboard/src/components/about/AboutProfileForm.tsx`: remove the duplicate Portrait `MediaUploader` and Static Stats grid (now owned by `HeroProfileForm`), and add a subtle note linking to `/links` for Hero portrait & stat counters. Update saved toast to `"About copy saved."`.

- [ ] **Step 2: Upgrade `SecurityValuesEditor.tsx` and mount it on `/about/page.tsx`**

- In `apps/dashboard/src/components/skills/SecurityValuesEditor.tsx`:
  - Parse `initialValues` via `parsePrinciple` into `PrincipleDraft[]` (`{ title, detail }`).
  - Render each principle with a **Principle Title** input (e.g. `"Secure by default"`) and a **Description** input (e.g. `"enforce least privilege and safe defaults"`), plus ↑ / ↓ / Remove buttons.
  - On save, serialize via `serializePrinciple` + `normalizeSecurityValues` before calling `updateSecurityValues`.
  - Update heading to `"Engineering Principles (Home About Bento)"` and subtitle to `"Displayed as stacked cards beside your Home About intro (4 principles fill the 50/50 Bento column cleanly)."`
- In `apps/dashboard/src/app/(admin)/about/page.tsx`:
  - Update subtitle to `"Edit your Home About Bento copy, engineering principles, /about bio, and custom sections."`.
  - Render `<SecurityValuesEditor initialValues={profile.security_values ?? []} />` directly below `<AboutProfileForm profile={profile} />` and above `<AboutSectionsList />`.

- [ ] **Step 3: Tighten `skill-logo` and `link-icon` presets in `apps/dashboard/src/lib/media/presets.ts` & test**

- Set `maxEdge: 128` and `quality: 0.85` on both `MEDIA_PRESETS["skill-logo"]` and `MEDIA_PRESETS["link-icon"]`.
- Add assertion in `apps/dashboard/tests/media-presets.test.ts` verifying `MEDIA_PRESETS["skill-logo"].maxEdge === 128` and `MEDIA_PRESETS["link-icon"].maxEdge === 128`.

- [ ] **Step 4: Commit Task 5**

```bash
git add apps/dashboard/src/lib/actions/about.ts apps/dashboard/src/components/about/AboutProfileForm.tsx apps/dashboard/src/components/skills/SecurityValuesEditor.tsx "apps/dashboard/src/app/(admin)/about/page.tsx" apps/dashboard/src/lib/media/presets.ts apps/dashboard/tests/media-presets.test.ts
git commit -m "feat(dashboard): move structured principles to About Bento and optimize icon upload preset"
```

---

### Task 6: Wire New CMS Fields in `apps/web` (Wave 3 — Coordinate with User's Web Edits)

> **Coordination note:** Only run Task 6 in `feat/cms` after checking whether the user's concurrent edits in `apps/web` touch any of the 5 files below; if they do, either merge/rebase first or keep Task 6 as a tiny follow-up commit after their web changes land.

**Files:**
- Modify: `apps/web/src/types/index.ts`
- Modify: `apps/web/src/lib/cms.ts`
- Modify: `apps/web/src/lib/skill-categories.ts`
- Modify: `apps/web/src/components/sections/HeroSection.tsx`
- Modify: `apps/web/src/components/sections/SkillsSection.tsx`
- Test: `apps/web/tests/skill-categories.test.ts`

**Interfaces:**
- Consumes: `site_profile.hero_roles` and `skills.category` from Supabase (Task 1).
- Produces:
  - `CmsSiteProfile.hero_roles?: string[]`
  - `CmsSkillItem.category?: Exclude<SkillCategorySlug, "all">`
  - `resolveSkillCategory(key: string, explicitCategory?: string | null): Exclude<SkillCategorySlug, "all">`

- [ ] **Step 1: Write `apps/web/tests/skill-categories.test.ts`**

Pin Review Focus #4:
- `resolveSkillCategory("custom-tool", "security") === "security"` (explicit CMS category wins).
- `resolveSkillCategory("typescript", null) === "languages"` (fallback to key map when DB column is null/unmigrated).
- `resolveSkillCategory("typescript", "bogus") === "languages"` (invalid category falls back cleanly to key map).
- `resolveSkillCategory("brand-new-lib", undefined) === "other"`.
- `buildSkillFilterOptions` groups by `skill.category` first, then `resolveSkillCategory(skill.key)`.

- [ ] **Step 2: Update `types/index.ts`, `lib/cms.ts`, and `lib/skill-categories.ts`**

- In `apps/web/src/types/index.ts`: add `hero_roles?: string[]` on `CmsSiteProfile` and `category?: string` on `CmsSkillItem`.
- In `apps/web/src/lib/cms.ts`:
  - Add `hero_roles: ["Software Engineer", "Security Engineer"]` to `FALLBACK_SITE_PROFILE` and map `row.hero_roles` in `mapProfileRow` (filtering empty strings and falling back when empty).
  - Include `category: typeof s.category === "string" ? s.category : undefined` in `fetchPublishedSkillsAndValuesCached` and `FALLBACK_SKILLS`.
- In `apps/web/src/lib/skill-categories.ts`: update `resolveSkillCategory(key, explicitCategory?)` and `buildSkillFilterOptions` to honor valid explicit `skill.category` before falling back to `SKILL_CATEGORY_MAP`.

- [ ] **Step 3: Wire `HeroSection.tsx` and `SkillsSection.tsx`**

- In `apps/web/src/components/sections/HeroSection.tsx`: compute `heroRoles = profile?.hero_roles && profile.hero_roles.length > 0 ? profile.hero_roles : HERO_ROLES;` and pass `roles={heroRoles}` and `srText={heroRoles.join(" & ")}` to `<RoleTypewriter />`.
- In `apps/web/src/components/sections/SkillsSection.tsx`:
  - Filter `visibleSkills = skills.filter((s) => s.show_in_marquee !== false)` so the CMS Core Stack visibility toggle hides skills from the home cluster while keeping them on project cards.
  - Pass `skill.category` into `resolveSkillCategory(skill.key, skill.category)` when filtering by active category.

- [ ] **Step 4: Commit Task 6**

```bash
git add apps/web/src/types/index.ts apps/web/src/lib/cms.ts apps/web/src/lib/skill-categories.ts apps/web/src/components/sections/HeroSection.tsx apps/web/src/components/sections/SkillsSection.tsx apps/web/tests/skill-categories.test.ts
git commit -m "feat(web): read CMS hero roles, skill categories, and Core Stack visibility"
```

---

### Wave 4: Whole-Branch Review, Live Migration & Remote CI

- [ ] **Step 1: Run single-pass `ponytail-review` across the full `master..feat/cms` diff**
  - Verify zero overlapping unintended edits, strict TypeScript alignment across `database.types.ts` / actions / components, safe fallbacks before migration runs, and zero AI attribution.
- [ ] **Step 2: Apply `20261223110000_correlate_cms_with_web_v2.sql` to live Supabase (with user approval) and push `feat/cms`**
  - Remote `.github/workflows/ci.yml` executes Repo Hygiene, `apps/dashboard` unit tests + `tsc` + `eslint` + `next build`, and `apps/web` unit tests + `tsc` + `eslint` + `next build` + Playwright E2E.
