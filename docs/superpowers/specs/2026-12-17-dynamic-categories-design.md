# Dynamic Project & Certificate Categories — Design Specification

**Target:** `apps/dashboard` (`dashboard.geraldmanurung.site`) & `apps/web` (`geraldmanurung.site`)
**Status:** Draft for review
**Date:** 2026-12-17

---

## 1. Intent & Why

Project categories (`web-development`, `security`, `ctf`) and certificate categories (`web`, `security`, `community`) are currently hardcoded in three places: Postgres `CHECK` constraints, TypeScript unions and UI components in `apps/dashboard`, and TypeScript unions plus label maps in `apps/web`. Adding or renaming a category requires writing a SQL migration, editing both apps, and redeploying both Vercel projects.

Moving both category lists into Supabase tables managed directly from `apps/dashboard` lets the owner add, rename, reorder, and delete unused categories for projects and certificates without code edits or redeployments, while keeping `apps/web` filter pills and detail overlays in sync through the existing on-demand ISR webhook.

---

## 2. Scope: Goals, Non-Goals & Anti-Goals

### Goals
1. **Separate, database-backed category tables** for projects (`public.project_categories`) and certificates (`public.certificate_categories`), seeded with all existing slugs and display labels.
2. **Referential integrity at the database level:** replace the hardcoded `CHECK` constraints on `projects.category` and `certificates.category` with foreign keys (`ON UPDATE CASCADE ON DELETE RESTRICT`) so projects and certificates can never reference a missing category or be orphaned by deletion.
3. **In-context dashboard management:** add a reusable `CategoriesManager` panel directly on `/projects` and `/certificates` supporting create, rename label, reorder (`↑`/`↓`), and safe delete (blocked when in use or when only 1 category remains).
4. **Dynamic dashboard forms & filters:** `ProjectForm`, `ProjectsTable`, `FeaturedPanel`, `CertificateForm`, `CertificatesTable`, and Overview read categories and display labels from the database instead of hardcoded arrays.
5. **Dynamic live portfolio rendering with safe fallbacks:** `apps/web` fetches category metadata from Supabase (with static fallbacks if unreachable), orders filter pills by `sort_order`, hides empty categories from public filter tabs (preserving current behavior), and resolves display labels on `ProjectsGrid`, `CertificatesGrid`, and `ProjectDetailsOverlay`.
6. **Zero-downtime cache invalidation:** reuse the existing `"projects"` and `"certificates"` revalidation tags so category edits sync immediately without changing the `/api/revalidate` tag allowlist.

### Non-Goals & Anti-Goals
- **No Blog category changes:** `apps/web` file-based MDX blog (`BlogCategory`) remains untouched (Phase 2).
- **No shared/merged taxonomy between projects and certificates:** their category sets stay independent, matching existing domain boundaries.
- **No slug editing after creation in UI:** slugs remain immutable after creation (matching `projects.id`, `certificates.id`, and `skills.key`); only display `label` and `sort_order` are edited.
- **No draft/publish flag on categories:** categories are lightweight metadata; `apps/web` already shows filter tabs only for categories that have at least one published project or certificate, avoiding broken label lookups on published items.
- **No cascading delete of projects/certificates when deleting a category:** deletion is strictly blocked until items are reassigned.

---

## 3. Constraints & Technical Context

- **Monorepo isolation:** `apps/dashboard` and `apps/web` are independent Next.js 16.2.9 apps with separate `package.json` files (no npm workspaces). Run `npm` commands inside each app directory.
- **Supabase migration channel:** Outbound Postgres ports `5432` and `6543` are blocked; apply SQL via the Supabase Management API (`POST /v1/projects/{ref}/database/query`), record the version in `supabase_migrations.schema_migrations`, and regenerate `apps/dashboard/supabase/database.types.ts` via `GET /v1/projects/{ref}/types/typescript?included_schemas=public`.
- **Single-owner security boundary:** Every new table enables RLS with `public.is_owner()` for writes and `using (true)` for `anon`/`authenticated` `SELECT` (matching `site_profile`). Every `"use server"` action calls `requireOwnerClient()`.
- **Design system:** Dark-only monochrome using only the 17 `--color-*` tokens in `globals.css` (no hex literals, no undefined `--color-text-tertiary` or `--color-border-strong`).
- **Testing:** Both apps use `node --experimental-strip-types --test "tests/*.test.ts"`.
- **Repo rules:** Never run `git commit` or `git push`; no AI attribution anywhere in repo-visible files.

---

## 4. Approaches Considered & Decision

| Approach | Summary | Tradeoff | Decision |
|---|---|---|---|
| **1. Two dedicated tables (`project_categories`, `certificate_categories`) + shared dashboard UI/actions** | Two small tables with identical columns (`slug`, `label`, `sort_order`, timestamps), native single-column FKs from `projects.category` and `certificates.category` (`ON DELETE RESTRICT`), shared `CategoriesManager` component and `categories.ts` actions parameterized by `scope`. | Native single-column Postgres FKs with zero extra columns on `projects`/`certificates`, preserves distinct taxonomies, zero UI duplication. | **Selected** |
| **2. Single `categories` table with `(scope, slug)` primary key** | One table storing both scopes. | Enforcing a DB-level FK requires adding redundant constant `category_scope` columns to `projects` and `certificates` (or dropping DB-level FKs). | Rejected |
| **3. Hardcoded enum update via SQL migration** | Add one fixed value to the `CHECK` constraints and TS unions. | Fast once, but requires a migration and two app deploys every time a new category is needed. | Rejected (user chose dynamic) |

---

## 5. Data Model & Contracts

### 5.1 Database Schema (`20261217120000_dynamic_categories.sql`)

Both `public.project_categories` and `public.certificate_categories` share the same structure:

```sql
slug        text primary key check (slug ~ '^[a-z0-9-]+$')
label       text not null check (length(btrim(label)) > 0)
sort_order  int not null default 0
created_at  timestamptz not null default now()
updated_at  timestamptz not null default now()
```

- Indexes: `(sort_order, slug)` on each table.
- Triggers: `before update` calling `public.set_updated_at()`.
- Seed rows (`ON CONFLICT (slug) DO NOTHING`):
  - `project_categories`: `('web-development', 'Web Development', 1)`, `('security', 'Security', 2)`, `('ctf', 'CTF', 3)`.
  - `certificate_categories`: `('web', 'Web Development', 1)`, `('security', 'Security', 2)`, `('community', 'Community and Leadership', 3)`.
- Alterations to existing tables:
  - Drop inline check constraints `projects_category_check` and `certificates_category_check`.
  - Add `projects_category_fkey` referencing `public.project_categories(slug) on update cascade on delete restrict`.
  - Add `certificates_category_fkey` referencing `public.certificate_categories(slug) on update cascade on delete restrict`.
- Grants & RLS:
  - `revoke all ... from public, anon;`
  - `grant select ... to anon, authenticated;`
  - `grant insert, update, delete ... to authenticated;`
  - Owner policy (`for all to authenticated using (public.is_owner()) with check (public.is_owner())`).
  - Public read policy (`for select to anon, authenticated using (true)`).

### 5.2 Dashboard Behavior

- **Location:** Collapsible **"Categories"** panel (`id="categories"`) directly on `/projects` and `/certificates` (with a compact summary of existing category labels + count when collapsed, expanding to full CRUD table + add form).
- **Create:** Enter Display Label -> auto-populates slug (`lowercase`, non-alphanumerics -> `-`, trimmed) until manually edited. Server validates slug format (`^[a-z0-9-]+$`) and non-empty label, assigns `max(sort_order) + 1`, handles duplicate slug (`23505`) gracefully.
- **Rename:** Inline edit of `label` (slug read-only).
- **Reorder:** `↑` / `↓` buttons swap order with adjacent category; helper normalizes `sort_order` (`1..N`) if duplicate `sort_order` values exist so reordering never silently no-ops.
- **Delete:** Disabled in UI if `usageCount > 0` or if `categories.length <= 1` (at least one category per scope must remain). Server action re-checks both conditions and catches Postgres `23503` FK violations with a friendly message.
- **Forms & Tables:**
  - `ProjectForm` & `CertificateForm` load categories from DB, render `{ value: slug, label }` in `<Select>`, default to the first category on create, and include a `"Manage categories →"` link to `/projects#categories` or `/certificates#categories`.
  - `ProjectsTable` & `CertificatesTable` build filter pills dynamically from DB categories and display the human-readable `label` in the Category column.
  - `FeaturedPanel` and Overview display the human-readable category `label` (falling back to slug).
- **Revalidation:** Category mutations revalidate affected dashboard paths and call `triggerRevalidate(["projects"])` (project scope) or `triggerRevalidate(["certificates"])` (certificate scope).

### 5.3 Live Portfolio (`apps/web`) Behavior

- `ProjectCategory` and `CertificateCategory` become `string` aliases in `src/types/index.ts`; add `CmsCategory` (`{ slug: string; label: string; sort_order: number }`) and optional `categoryLabel?: string` on `ProjectData` and `CertificateData`.
- `getPublishedProjects()` fetches `project_categories` alongside projects/skills and attaches `categoryLabel` to each `ProjectData` item (so both `/` `ProjectsPreviewSection` and `/projects` `ProjectsGrid` have live labels for `ProjectDetailsOverlay`).
- `getPublishedProjectCategories()` (tag `"projects"`) and `getPublishedCertificateCategories()` (tag `"certificates"`) fetch ordered `CmsCategory[]` with static fallback arrays (`FALLBACK_PROJECT_CATEGORIES`, `FALLBACK_CERTIFICATE_CATEGORIES`).
- `getPublishedCertificates()` fetches `certificate_categories` alongside certificates and attaches `categoryLabel` to each `CertificateData` item.
- `ProjectsGrid` and `CertificatesGrid` accept optional `categories?: CmsCategory[]`, filter to only categories that have at least one published item, sort tabs by `categories[].sort_order` (appending any unmapped slugs in encounter order), and resolve labels via `categoryMap -> item.categoryLabel -> legacy fallback map -> humanized slug`.

---

## 6. Verification Plan

1. **Database & RLS probes:** Verify seed rows, FK enforcement (inserting invalid category fails with `23503`; deleting an in-use category fails with `23503`), `anon` read succeeds, and `anon` write is denied by RLS.
2. **Unit tests (`node:test`):**
   - `apps/dashboard/tests/categories.test.ts` — slugification, input validation, reorder plan (including equal `sort_order` normalization), delete guard (`usageCount > 0` and last-category protection).
   - `apps/web/tests/category-utils.test.ts` — label resolution priority + unknown-slug fallback, ordered filter pill generation, hiding empty categories, preserving unmapped slugs.
3. **Build & lint:** Run `npm test`, `npm run lint`, and `npm run build` in both `apps/dashboard` and `apps/web`.
