# Dynamic Project & Certificate Categories Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace hardcoded project and certificate category enums with database-backed categories (`project_categories` and `certificate_categories`) managed dynamically from `apps/dashboard` and rendered with live labels and ordering on `apps/web`.

**Architecture:** Add two dedicated Supabase tables (`public.project_categories`, `public.certificate_categories`) seeded with the existing 6 slugs/labels, swap the `CHECK` constraints on `projects.category` and `certificates.category` for `ON UPDATE CASCADE ON DELETE RESTRICT` foreign keys, and manage both scopes in `apps/dashboard` via a shared `CategoriesManager` panel on `/projects` and `/certificates`. On `apps/web`, fetch ordered category metadata alongside projects and certificates (with static fallbacks) and reuse the existing `"projects"` and `"certificates"` ISR revalidation tags so zero webhook contract changes are needed.

**Tech Stack:** Next.js 16.2.9 (App Router), React 19, TypeScript strict, Tailwind CSS v4, Supabase Postgres / RLS (`@supabase/ssr`, `@supabase/supabase-js`), `node:test` (`node --experimental-strip-types --test`).

**Spec:** [`docs/superpowers/specs/2026-12-17-dynamic-categories-design.md`](../specs/2026-12-17-dynamic-categories-design.md)

## Global Constraints

- Two independent Next.js apps (`apps/dashboard`, `apps/web`), **no npm workspaces**: run `npm` commands from inside the respective app directory only.
- Outbound Postgres ports `5432`/`6543` are blocked: apply SQL migrations via the **Supabase Management API** (`POST https://api.supabase.com/v1/projects/{ref}/database/query`), record the version in `supabase_migrations.schema_migrations`, and regenerate `apps/dashboard/supabase/database.types.ts` via `GET https://api.supabase.com/v1/projects/{ref}/types/typescript?included_schemas=public`.
- Single-owner security boundary: enable RLS on both new tables (`public.is_owner()` for `for all to authenticated`, `using (true)` for `for select to anon, authenticated`), and call `requireOwnerClient()` at the start of every `"use server"` action.
- Dark-only monochrome design system using only the 17 `--color-*` tokens in `globals.css`; never use hex literals or undefined `--color-text-tertiary` / `--color-border-strong` (use `--color-text-muted` and `--color-border-hover`).
- Keep `BlogCategory` (`apps/web/src/lib/blog.ts`, `apps/web/src/types/index.ts`) and `apps/web/src/app/api/revalidate/route.ts` tag allowlists untouched; reuse existing `"projects"` and `"certificates"` tags.
- Never run `git commit` or `git push`; no AI attribution anywhere in repo-visible files.

## Review Focus

1. **Deleting an in-use category or the final remaining category:** Must be blocked by `canDeleteCategory` (UI + Server Action) and Postgres `ON DELETE RESTRICT` (`23503`) so projects/certificates are never orphaned and forms never lose all category options — pinned in Task 1 (SQL probe) and Task 2 (`apps/dashboard/tests/categories.test.ts`).
2. **Reordering categories with duplicate `sort_order` values:** Swapping two adjacent rows that both have `sort_order = 0` must normalize sequential orders (`1..N`) rather than silently no-oping — pinned in Task 2 (`apps/dashboard/tests/categories.test.ts`).
3. **Invalid/duplicate slugs or whitespace-only display labels:** Must be rejected cleanly before DB write (`^[a-z0-9-]+$`, non-empty trimmed label) and duplicate PK (`23505`) mapped to a friendly error — pinned in Task 2 (`apps/dashboard/tests/categories.test.ts`).
4. **Unmapped or newly added category slugs on `apps/web` (including offline fallback):** `ProjectsGrid`, `CertificatesGrid`, and `ProjectDetailsOverlay` must never render `undefined` or an empty label; `resolveCategoryLabel` falls back cleanly through `categoryMap -> item.categoryLabel -> legacy map -> humanized slug` — pinned in Task 4 (`apps/web/tests/category-utils.test.ts`).
5. **Empty categories leaking into public filter tabs on `apps/web`:** Newly created categories with zero published items must stay hidden from live portfolio filter tabs, while populated categories appear in dashboard `sort_order` — pinned in Task 4 (`apps/web/tests/category-utils.test.ts`).

---

## File Structure

### Supabase (`apps/dashboard/supabase/`)
- **Create:** `migrations/20261217120000_dynamic_categories.sql` — creates `project_categories` and `certificate_categories`, seeds existing 6 categories, replaces `CHECK` constraints with FKs (`ON UPDATE CASCADE ON DELETE RESTRICT`), sets triggers, grants, and RLS policies.
- **Modify:** `database.types.ts` — regenerated from Supabase Management API.

### Dashboard (`apps/dashboard/`)
- **Create:**
  - `src/lib/categories.ts` — pure category validation, slugification, reorder planner, delete guard, and label-map helper.
  - `src/lib/actions/categories.ts` — owner-gated server actions (`createCategory`, `updateCategory`, `deleteCategory`, `reorderCategory`) for `"project" | "certificate"` scopes.
  - `src/components/shared/CategoriesManager.tsx` — collapsible inline CRUD panel (list, add, inline rename, reorder `↑`/`↓`, safe delete with usage counts).
  - `tests/categories.test.ts` — unit tests for `src/lib/categories.ts`.
- **Modify:**
  - `src/lib/cms-types.ts` — add `ProjectCategoryRow`, `CertificateCategoryRow`, `CategoryScope`, `CategoryRow`; widen `ProjectCategory` and `CertificateCategory` to `string`.
  - `src/lib/actions/projects.ts` — validate non-empty `category`, map Postgres `23503` FK violation to a friendly error.
  - `src/lib/actions/certificates.ts` — validate non-empty `category`, map Postgres `23503` FK violation to a friendly error.
  - `src/app/(admin)/projects/page.tsx`, `new/page.tsx`, `[id]/page.tsx` — fetch ordered `project_categories` and wire `CategoriesManager` + `categories` props.
  - `src/components/projects/ProjectForm.tsx`, `ProjectsTable.tsx`, `FeaturedPanel.tsx` — consume `categories: CategoryRow[]` for select options, filter pills, and display labels.
  - `src/app/(admin)/certificates/page.tsx`, `new/page.tsx`, `[id]/page.tsx` — fetch ordered `certificate_categories` and wire `CategoriesManager` + `categories` props.
  - `src/components/certificates/CertificateForm.tsx`, `CertificatesTable.tsx` — consume `categories: CategoryRow[]` for select options, filter pills, and display labels.
  - `src/app/(admin)/page.tsx` — resolve project category labels in Overview's Selected Builds list.

### Portfolio Web (`apps/web/`)
- **Create:**
  - `src/lib/category-utils.ts` — pure `formatCategorySlug`, `resolveCategoryLabel`, and `buildCategoryFilterPills` helpers.
  - `tests/category-utils.test.ts` — unit tests for `src/lib/category-utils.ts`.
- **Modify:**
  - `src/types/index.ts` — widen `ProjectCategory` and `CertificateCategory` to `string`; add `CmsCategory`; add optional `categoryLabel?: string` to `ProjectData` and `CertificateData`.
  - `src/lib/cms.ts` — attach `categoryLabel` in `getPublishedProjects` and `getPublishedCertificates`; export `getPublishedProjectCategories` and `getPublishedCertificateCategories` with static fallbacks.
  - `src/app/projects/page.tsx`, `src/app/certificates/page.tsx` — fetch categories alongside items in `Promise.all` and pass `categories` prop to grids.
  - `src/components/sections/ProjectsGrid.tsx`, `src/components/sections/CertificatesGrid.tsx` — accept optional `categories?: CmsCategory[]` and build ordered filter pills via `buildCategoryFilterPills`.
  - `src/components/ui/ProjectDetailsOverlay.tsx` — display label via `resolveCategoryLabel` instead of raw `CATEGORY_LABELS[project.category]`.

---

### Task 1: Supabase Migration, RLS Policies, Type Regeneration & Live Probes

**Files:**
- Create: `apps/dashboard/supabase/migrations/20261217120000_dynamic_categories.sql`
- Modify: `apps/dashboard/supabase/database.types.ts`

**Interfaces:**
- Produces:
  - Tables `public.project_categories` and `public.certificate_categories` with columns `(slug text PK, label text NOT NULL, sort_order int NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`.
  - Foreign keys `projects_category_fkey` (`projects.category -> project_categories.slug ON UPDATE CASCADE ON DELETE RESTRICT`) and `certificates_category_fkey` (`certificates.category -> certificate_categories.slug ON UPDATE CASCADE ON DELETE RESTRICT`).
  - Regenerated `Tables<"project_categories">` and `Tables<"certificate_categories">` in `apps/dashboard/supabase/database.types.ts`.

- [ ] **Step 1: Create `apps/dashboard/supabase/migrations/20261217120000_dynamic_categories.sql`**

Write the migration SQL to:
1. Create `public.project_categories` and `public.certificate_categories` with `slug text primary key check (slug ~ '^[a-z0-9-]+$')`, `label text not null check (length(btrim(label)) > 0)`, `sort_order int not null default 0`, `created_at`, `updated_at`.
2. Create indexes `project_categories_sort_idx` on `public.project_categories (sort_order, slug)` and `certificate_categories_sort_idx` on `public.certificate_categories (sort_order, slug)`.
3. Attach `before update` triggers (`project_categories_set_updated_at`, `certificate_categories_set_updated_at`) executing `public.set_updated_at()`.
4. Seed initial rows (`ON CONFLICT (slug) DO NOTHING`):
   - `public.project_categories`: `('web-development', 'Web Development', 1)`, `('security', 'Security', 2)`, `('ctf', 'CTF', 3)`.
   - `public.certificate_categories`: `('web', 'Web Development', 1)`, `('security', 'Security', 2)`, `('community', 'Community and Leadership', 3)`.
5. Drop existing check constraints `projects_category_check` and `certificates_category_check` (`IF EXISTS`) and add foreign key constraints `projects_category_fkey` and `certificates_category_fkey` (`ON UPDATE CASCADE ON DELETE RESTRICT`).
6. Enable RLS on both tables, `revoke all` from `public, anon`, `grant select` to `anon, authenticated`, `grant insert, update, delete` to `authenticated`, and create `*_owner_all` (`public.is_owner()`) and `*_public_select` (`using (true)`) policies.

- [ ] **Step 2: Inspect existing constraint names and apply migration via Supabase Management API**

Before running the migration, query `pg_constraint` on `public.projects` and `public.certificates` via `POST https://api.supabase.com/v1/projects/{ref}/database/query` to confirm the exact names of the category `CHECK` constraints (`projects_category_check`, `certificates_category_check`). Adjust the `DROP CONSTRAINT` names in Step 1 if Postgres named them differently.

Then apply `20261217120000_dynamic_categories.sql` via the Supabase Management API and record version `'20261217120000'` in `supabase_migrations.schema_migrations` (`ON CONFLICT (version) DO NOTHING`).

- [ ] **Step 3: Run live DB integrity & RLS verification probes**

Via Supabase Management API / REST anon client, verify:
1. `SELECT slug, label, sort_order FROM public.project_categories ORDER BY sort_order;` returns the 3 seeded project categories.
2. `SELECT slug, label, sort_order FROM public.certificate_categories ORDER BY sort_order;` returns the 3 seeded certificate categories.
3. Attempting `INSERT` into `projects` with an unregistered category slug fails with FK error `23503` (run inside a rolled-back `BEGIN; ... ROLLBACK;` block).
4. Attempting `DELETE` on an in-use category fails with FK error `23503` (run inside a rolled-back `BEGIN; ... ROLLBACK;` block).
5. `anon` REST `GET /rest/v1/project_categories` and `GET /rest/v1/certificate_categories` return HTTP 200 with seeded rows; `anon` `POST /rest/v1/project_categories` is rejected (HTTP 401/403 RLS violation).

- [ ] **Step 4: Regenerate `apps/dashboard/supabase/database.types.ts`**

Fetch fresh TypeScript definitions from `GET https://api.supabase.com/v1/projects/{ref}/types/typescript?included_schemas=public` and write to `apps/dashboard/supabase/database.types.ts`. Confirm `project_categories` and `certificate_categories` appear under `Database["public"]["Tables"]`.

---

### Task 2: Dashboard Category Domain Logic, Types & Server Actions

**Files:**
- Create: `apps/dashboard/src/lib/categories.ts`
- Create: `apps/dashboard/tests/categories.test.ts`
- Modify: `apps/dashboard/src/lib/cms-types.ts:1-28`
- Create: `apps/dashboard/src/lib/actions/categories.ts`
- Modify: `apps/dashboard/src/lib/actions/projects.ts:53-188`
- Modify: `apps/dashboard/src/lib/actions/certificates.ts:35-138`

**Interfaces:**
- Consumes: `Tables<"project_categories">`, `Tables<"certificate_categories">` from `@db/database.types`; `requireOwnerClient` from `@/lib/supabase/require-owner`; `triggerRevalidate` from `@/lib/revalidate`.
- Produces:
  - In `apps/dashboard/src/lib/cms-types.ts`:
    - `export type ProjectCategoryRow = Tables<"project_categories">;`
    - `export type CertificateCategoryRow = Tables<"certificate_categories">;`
    - `export type CategoryScope = "project" | "certificate";`
    - `export type CategoryRow = ProjectCategoryRow | CertificateCategoryRow;`
    - `export type ProjectCategory = string;`
    - `export type CertificateCategory = string;`
  - In `apps/dashboard/src/lib/categories.ts`:
    - `slugifyCategoryLabel(label: string): string`
    - `validateCategoryInput(input: { slug: string; label: string }): { ok: true; slug: string; label: string } | { ok: false; error: string }`
    - `planCategoryReorder(items: Array<{ slug: string; sort_order: number }>, slug: string, direction: "up" | "down"): Array<{ slug: string; sort_order: number }>`
    - `canDeleteCategory(totalCategories: number, usageCount: number, entityNoun: string): { ok: true } | { ok: false; error: string }`
    - `buildCategoryLabelMap(categories: Array<{ slug: string; label: string }>): Record<string, string>`
  - In `apps/dashboard/src/lib/actions/categories.ts`:
    - `createCategory(scope: CategoryScope, input: { slug: string; label: string }): Promise<ActionResult<CategoryRow>>`
    - `updateCategory(scope: CategoryScope, input: { slug: string; label: string }): Promise<ActionResult<CategoryRow>>`
    - `deleteCategory(scope: CategoryScope, slug: string): Promise<ActionResult>`
    - `reorderCategory(scope: CategoryScope, slug: string, direction: "up" | "down"): Promise<ActionResult>`

- [ ] **Step 1: Write the failing unit tests in `apps/dashboard/tests/categories.test.ts`**

```ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCategoryLabelMap,
  canDeleteCategory,
  planCategoryReorder,
  slugifyCategoryLabel,
  validateCategoryInput,
} from "../src/lib/categories.ts";

describe("slugifyCategoryLabel", () => {
  it("normalizes mixed case, symbols, and surrounding hyphens", () => {
    assert.equal(slugifyCategoryLabel("AI & Machine Learning!"), "ai-machine-learning");
    assert.equal(slugifyCategoryLabel("  Web / Cloud  "), "web-cloud");
  });
});

describe("validateCategoryInput", () => {
  it("rejects empty or whitespace-only labels", () => {
    const res = validateCategoryInput({ slug: "ai", label: "   " });
    assert.equal(res.ok, false);
  });

  it("rejects invalid slugs with uppercase, spaces, or underscores", () => {
    assert.equal(validateCategoryInput({ slug: "AI_ML", label: "AI & ML" }).ok, false);
    assert.equal(validateCategoryInput({ slug: "-leading", label: "Leading" }).ok, false);
    assert.equal(validateCategoryInput({ slug: "trailing-", label: "Trailing" }).ok, false);
    assert.equal(validateCategoryInput({ slug: "", label: "Empty" }).ok, false);
  });

  it("trims valid slug and label", () => {
    const res = validateCategoryInput({ slug: " ai-ml ", label: "  AI & ML  " });
    assert.deepEqual(res, { ok: true, slug: "ai-ml", label: "AI & ML" });
  });
});

describe("planCategoryReorder", () => {
  it("swaps adjacent distinct sort_order values", () => {
    const updates = planCategoryReorder(
      [
        { slug: "web-development", sort_order: 1 },
        { slug: "security", sort_order: 2 },
        { slug: "ctf", sort_order: 3 },
      ],
      "security",
      "up",
    );
    assert.deepEqual(updates, [
      { slug: "security", sort_order: 1 },
      { slug: "web-development", sort_order: 2 },
    ]);
  });

  it("normalizes sequential orders when adjacent items share the same sort_order", () => {
    const updates = planCategoryReorder(
      [
        { slug: "a", sort_order: 0 },
        { slug: "b", sort_order: 0 },
        { slug: "c", sort_order: 0 },
      ],
      "b",
      "up",
    );
    assert.deepEqual(updates, [
      { slug: "b", sort_order: 1 },
      { slug: "a", sort_order: 2 },
      { slug: "c", sort_order: 3 },
    ]);
  });

  it("returns empty list at boundary or unknown slug", () => {
    const items = [{ slug: "a", sort_order: 1 }, { slug: "b", sort_order: 2 }];
    assert.deepEqual(planCategoryReorder(items, "a", "up"), []);
    assert.deepEqual(planCategoryReorder(items, "b", "down"), []);
    assert.deepEqual(planCategoryReorder(items, "missing", "up"), []);
  });
});

describe("canDeleteCategory", () => {
  it("blocks deletion when items still reference the category", () => {
    const res = canDeleteCategory(3, 2, "project");
    assert.equal(res.ok, false);
    if (!res.ok) assert.match(res.error, /2 project/);
  });

  it("blocks deletion of the final remaining category", () => {
    const res = canDeleteCategory(1, 0, "certificate");
    assert.equal(res.ok, false);
    if (!res.ok) assert.match(res.error, /at least one/i);
  });

  it("allows deleting an unused category when others remain", () => {
    assert.deepEqual(canDeleteCategory(3, 0, "project"), { ok: true });
  });
});

describe("buildCategoryLabelMap", () => {
  it("maps slugs to labels", () => {
    assert.deepEqual(
      buildCategoryLabelMap([{ slug: "ctf", label: "CTF" }]),
      { ctf: "CTF" },
    );
  });
});
```

- [ ] **Step 2: Run the new test to verify it fails**

Run (from `apps/dashboard`): `npm test`
Expected: FAIL with module not found for `../src/lib/categories.ts`.

- [ ] **Step 3: Implement `apps/dashboard/src/lib/categories.ts`**

Implement the 5 exported pure functions matching the exact signatures above:
- `SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/` (rejects leading/trailing/consecutive hyphens while remaining a strict subset of Postgres `^[a-z0-9-]+$`).
- `planCategoryReorder`: if `current.sort_order !== neighbor.sort_order`, return the 2-element swap; if equal, swap positions in a copy of the array and assign sequential `sort_order: index + 1` to all items.

- [ ] **Step 4: Run tests to verify `categories.test.ts` passes**

Run (from `apps/dashboard`): `npm test`
Expected: PASS (all existing tests + `categories.test.ts`).

- [ ] **Step 5: Update `apps/dashboard/src/lib/cms-types.ts`**

Add `ProjectCategoryRow`, `CertificateCategoryRow`, `CategoryScope`, `CategoryRow`, and widen `ProjectCategory` and `CertificateCategory` to `string`.

- [ ] **Step 6: Create `apps/dashboard/src/lib/actions/categories.ts`**

Implement `"use server"` actions calling `requireOwnerClient()` on every entry point:
- Helper `scopeConfig(scope: CategoryScope)` returning `{ table, itemTable, itemNoun, paths, revalidateTag }`:
  - `"project"` -> `project_categories`, `projects`, `"project"`, `["/projects", "/projects/new", "/"]`, `"projects"`.
  - `"certificate"` -> `certificate_categories`, `certificates`, `"certificate"`, `["/certificates", "/certificates/new", "/"]`, `"certificates"`.
- `createCategory`: validates with `validateCategoryInput`, computes `max(sort_order) + 1`, inserts row, maps Postgres `23505` to `A category with slug "${slug}" already exists.`, revalidates dashboard paths + `triggerRevalidate([cfg.revalidateTag])`.
- `updateCategory`: validates non-empty trimmed `label` and valid `slug`, updates `label` for `.eq("slug", slug)`, revalidates dashboard paths + `triggerRevalidate([cfg.revalidateTag])`.
- `deleteCategory`: fetches total count on `cfg.table` and usage count on `cfg.itemTable` where `category = slug`, checks `canDeleteCategory(total, usageCount, cfg.itemNoun)`, deletes row, maps Postgres `23503` (race defense-in-depth) to `Cannot delete category "${slug}" because existing ${cfg.itemNoun}s still use it. Reassign them first.`, revalidates dashboard paths + `triggerRevalidate([cfg.revalidateTag])`.
- `reorderCategory`: fetches all rows ordered by `sort_order ASC, slug ASC`, computes updates with `planCategoryReorder`, applies updates with `Promise.all`, revalidates dashboard paths + `triggerRevalidate([cfg.revalidateTag])`.

- [ ] **Step 7: Harden category validation & FK error mapping in `projects.ts` and `certificates.ts`**

In `apps/dashboard/src/lib/actions/projects.ts` (`createProject`, `updateProject`) and `apps/dashboard/src/lib/actions/certificates.ts` (`createCertificate`, `updateCertificate`):
- Trim `input.category` and return `{ ok: false, error: "Category is required." }` if empty.
- When Supabase returns `error?.code === "23503"` on insert/update, return `{ ok: false, error: "Selected category no longer exists. Refresh and choose a valid category." }`.

---

### Task 3: Reusable Dashboard `CategoriesManager` Component & Page Wiring

**Files:**
- Create: `apps/dashboard/src/components/shared/CategoriesManager.tsx`
- Modify: `apps/dashboard/src/app/(admin)/projects/page.tsx`
- Modify: `apps/dashboard/src/app/(admin)/projects/new/page.tsx`
- Modify: `apps/dashboard/src/app/(admin)/projects/[id]/page.tsx`
- Modify: `apps/dashboard/src/components/projects/ProjectForm.tsx`
- Modify: `apps/dashboard/src/components/projects/ProjectsTable.tsx`
- Modify: `apps/dashboard/src/components/projects/FeaturedPanel.tsx`
- Modify: `apps/dashboard/src/app/(admin)/certificates/page.tsx`
- Modify: `apps/dashboard/src/app/(admin)/certificates/new/page.tsx`
- Modify: `apps/dashboard/src/app/(admin)/certificates/[id]/page.tsx`
- Modify: `apps/dashboard/src/components/certificates/CertificateForm.tsx`
- Modify: `apps/dashboard/src/components/certificates/CertificatesTable.tsx`
- Modify: `apps/dashboard/src/app/(admin)/page.tsx`

**Interfaces:**
- Consumes: `CategoryRow`, `CategoryScope` from `@/lib/cms-types`; `createCategory`, `updateCategory`, `deleteCategory`, `reorderCategory` from `@/lib/actions/categories`; `slugifyCategoryLabel`, `buildCategoryLabelMap` from `@/lib/categories`.
- Produces:
  - `CategoriesManager({ scope, categories, usageCounts }: { scope: CategoryScope; categories: CategoryRow[]; usageCounts: Record<string, number> })`
  - Updated props:
    - `ProjectFormProps` adds `categories: CategoryRow[]`
    - `ProjectsTable({ projects, categories }: { projects: ProjectRow[]; categories: CategoryRow[] })`
    - `FeaturedPanel({ projects, categories }: { projects: ProjectRow[]; categories: CategoryRow[] })`
    - `CertificateFormProps` adds `categories: CategoryRow[]`
    - `CertificatesTable({ certificates, categories }: { certificates: CertificateRow[]; categories: CategoryRow[] })`

- [ ] **Step 1: Build `apps/dashboard/src/components/shared/CategoriesManager.tsx`**

Implement a `"use client"` section (`id="categories"`) matching `FeaturedPanel` / `SocialLinksManager` styling (only the 17 `--color-*` tokens, `min-h-[40px]`/`min-h-[42px]` touch targets):
- Collapsible header showing `Categories ({categories.length})`, summary pills of existing category labels (with usage counts) when collapsed, and a `Manage Categories` / `Hide` toggle button. Auto-open when `window.location.hash === "#categories"`.
- When expanded:
  - Compact table of `categories` showing: `↑`/`↓` reorder buttons, Display Label (switches to inline `<input>` + `Save` / `Cancel` when editing), monospace `slug`, item count (`{count} project(s)` / `{count} certificate(s)`), and `Rename` + `Delete` actions.
  - Disable `Delete` when `usageCount > 0` or `categories.length <= 1`, with an explicit `title` tooltip explaining why (`"Reassign N items before deleting"` or `"At least one category is required"`). Confirm deletion via `window.confirm`.
  - Inline `"Add Category"` form below the list with `Display Label` input (auto-populating `Slug` via `slugifyCategoryLabel` until slug is manually edited), `Slug` input, and `Add Category` button.
  - Render `RevalidateBanner` on sync warnings, inline `--color-danger` error text, and `--color-success` status message; call `router.refresh()` after mutations.

- [ ] **Step 2: Wire Projects pages & components to `project_categories`**

1. `apps/dashboard/src/app/(admin)/projects/page.tsx`: fetch `projects` and `project_categories` (`order("sort_order").order("slug")`) in `Promise.all`, compute `usageCounts` per slug, render `<CategoriesManager scope="project" categories={categories} usageCounts={usageCounts} />`, and pass `categories` to `<FeaturedPanel />` and `<ProjectsTable />`.
2. `apps/dashboard/src/app/(admin)/projects/new/page.tsx` and `[id]/page.tsx`: fetch `project_categories` in `Promise.all` and pass `categories` to `<ProjectForm />`.
3. `apps/dashboard/src/components/projects/ProjectForm.tsx`:
   - Default `category` to `initialProject?.category ?? categories[0]?.slug ?? ""`.
   - Build `<Select>` options from `categories.map((c) => ({ value: c.slug, label: c.label }))`.
   - Add a small `"Manage →"` `<Link href="/projects#categories">` aligned with the Category label.
   - If `categories.length === 0`, disable submit and show inline hint to create a category first.
4. `apps/dashboard/src/components/projects/ProjectsTable.tsx`:
   - Replace hardcoded `["all", "web-development", "security", "ctf"]` with `All Categories` + `categories.map(...)` rendering `cat.label`.
   - Render `categoryLabels[project.category] ?? project.category` in the Category column using `buildCategoryLabelMap(categories)`.
5. `apps/dashboard/src/components/projects/FeaturedPanel.tsx`:
   - Display `${p.title} (${categoryLabels[p.category] ?? p.category})` in slot dropdown options.

- [ ] **Step 3: Wire Certificates pages & components to `certificate_categories`**

1. `apps/dashboard/src/app/(admin)/certificates/page.tsx`: fetch `certificates` and `certificate_categories` in `Promise.all`, compute `usageCounts`, render `<CategoriesManager scope="certificate" categories={categories} usageCounts={usageCounts} />`, and pass `categories` to `<CertificatesTable />`.
2. `apps/dashboard/src/app/(admin)/certificates/new/page.tsx` and `[id]/page.tsx`: fetch `certificate_categories` and pass `categories` to `<CertificateForm />`.
3. `apps/dashboard/src/components/certificates/CertificateForm.tsx`:
   - Default `category` to `initialCertificate?.category ?? categories[0]?.slug ?? ""`.
   - Build `<Select>` options from `categories.map((c) => ({ value: c.slug, label: c.label }))`.
   - Add a small `"Manage →"` `<Link href="/certificates#categories">` aligned with the Category label.
4. `apps/dashboard/src/components/certificates/CertificatesTable.tsx`:
   - Replace hardcoded `["all", "web", "security", "community"]` with `All Categories` + `categories.map(...)` rendering `cat.label`.
   - Render `categoryLabels[cert.category] ?? cert.category` in the Category column.

- [ ] **Step 4: Wire Overview page (`apps/dashboard/src/app/(admin)/page.tsx`)**

Fetch `project_categories` (`select("slug, label")`) in the existing `Promise.all`, build a label map via `buildCategoryLabelMap`, and render `{projectCategoryLabels[p.category] ?? p.category} · {p.status}` on Selected Builds rows.

- [ ] **Step 5: Verify `apps/dashboard` tests, lint, and production build**

Run (from `apps/dashboard`):
- `npm test` -> Expected: all tests PASS.
- `npm run lint` -> Expected: 0 errors.
- `npm run build` -> Expected: clean Next.js production build.

---

### Task 4: Portfolio Web (`apps/web`) Category Utils, CMS Queries & UI Wiring

**Files:**
- Modify: `apps/web/src/types/index.ts:1-51`
- Create: `apps/web/src/lib/category-utils.ts`
- Create: `apps/web/tests/category-utils.test.ts`
- Modify: `apps/web/src/lib/cms.ts:1-365`
- Modify: `apps/web/src/app/projects/page.tsx`
- Modify: `apps/web/src/app/certificates/page.tsx`
- Modify: `apps/web/src/components/sections/ProjectsGrid.tsx`
- Modify: `apps/web/src/components/sections/CertificatesGrid.tsx`
- Modify: `apps/web/src/components/ui/ProjectDetailsOverlay.tsx`

**Interfaces:**
- Consumes: `CmsCategory`, `ProjectData`, `CertificateData` from `@/types`; `CATEGORY_LABELS` from `@/lib/constants`; `resolveWithFallback` from `@/lib/cms-fallback`.
- Produces:
  - In `apps/web/src/types/index.ts`:
    - `export type ProjectCategory = string;`
    - `export type CertificateCategory = string;`
    - `export interface CmsCategory { slug: string; label: string; sort_order: number; }`
    - `ProjectData.categoryLabel?: string;`
    - `CertificateData.categoryLabel?: string;`
  - In `apps/web/src/lib/category-utils.ts`:
    - `formatCategorySlug(slug: string): string`
    - `resolveCategoryLabel(slug: string, options?: { itemLabel?: string; categories?: CmsCategory[]; fallbackLabels?: Record<string, string> }): string`
    - `buildCategoryFilterPills(items: Array<{ category: string; categoryLabel?: string }>, categories?: CmsCategory[], fallbackLabels?: Record<string, string>): Array<{ slug: string; label: string }>`
  - In `apps/web/src/lib/cms.ts`:
    - `getPublishedProjectCategories(): Promise<CmsCategory[]>` (tag `["projects"]`, fallback `FALLBACK_PROJECT_CATEGORIES`)
    - `getPublishedCertificateCategories(): Promise<CmsCategory[]>` (tag `["certificates"]`, fallback `FALLBACK_CERTIFICATE_CATEGORIES`)
    - `getPublishedProjects()` and `getPublishedCertificates()` attach `categoryLabel` to every returned item.

- [ ] **Step 1: Write the failing unit tests in `apps/web/tests/category-utils.test.ts`**

```ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCategoryFilterPills,
  formatCategorySlug,
  resolveCategoryLabel,
} from "../src/lib/category-utils.ts";

describe("formatCategorySlug", () => {
  it("humanizes hyphenated slugs as title case fallback", () => {
    assert.equal(formatCategorySlug("ai-ml"), "Ai Ml");
    assert.equal(formatCategorySlug("cloud-native"), "Cloud Native");
  });
});

describe("resolveCategoryLabel", () => {
  const cmsCategories = [
    { slug: "web-development", label: "Web Engineering", sort_order: 1 },
    { slug: "ai-ml", label: "AI & ML", sort_order: 2 },
  ];
  const fallback = { "web-development": "Web Development", ctf: "CTF" };

  it("prefers CMS category list over itemLabel and fallback map", () => {
    assert.equal(
      resolveCategoryLabel("web-development", {
        itemLabel: "Old Label",
        categories: cmsCategories,
        fallbackLabels: fallback,
      }),
      "Web Engineering",
    );
  });

  it("uses itemLabel when category list is absent, then fallback map, then humanized slug", () => {
    assert.equal(
      resolveCategoryLabel("ai-ml", { itemLabel: "AI & ML", fallbackLabels: fallback }),
      "AI & ML",
    );
    assert.equal(
      resolveCategoryLabel("ctf", { fallbackLabels: fallback }),
      "CTF",
    );
    assert.equal(
      resolveCategoryLabel("cloud-ops", { fallbackLabels: fallback }),
      "Cloud Ops",
    );
  });
});

describe("buildCategoryFilterPills", () => {
  it("hides empty categories, orders populated ones by sort_order, and appends unmapped slugs", () => {
    const categories = [
      { slug: "security", label: "Security", sort_order: 1 },
      { slug: "empty-cat", label: "Empty", sort_order: 2 },
      { slug: "ai-ml", label: "AI & ML", sort_order: 3 },
    ];
    const items = [
      { category: "ai-ml", categoryLabel: "AI & ML" },
      { category: "custom-new" },
      { category: "security", categoryLabel: "Security" },
      { category: "ai-ml", categoryLabel: "AI & ML" },
    ];

    const pills = buildCategoryFilterPills(items, categories, {});
    assert.deepEqual(pills, [
      { slug: "all", label: "All" },
      { slug: "security", label: "Security" },
      { slug: "ai-ml", label: "AI & ML" },
      { slug: "custom-new", label: "Custom New" },
    ]);
  });
});
```

- [ ] **Step 2: Run the new test to verify it fails**

Run (from `apps/web`): `npm test`
Expected: FAIL with module not found for `../src/lib/category-utils.ts`.

- [ ] **Step 3: Update `apps/web/src/types/index.ts` and implement `apps/web/src/lib/category-utils.ts`**

1. In `apps/web/src/types/index.ts`: widen `ProjectCategory` and `CertificateCategory` to `string`, add `CmsCategory`, and add optional `categoryLabel?: string` to `ProjectData` and `CertificateData` (keep `BlogCategory` unchanged).
2. In `apps/web/src/lib/category-utils.ts`: implement `formatCategorySlug`, `resolveCategoryLabel`, and `buildCategoryFilterPills` matching the exact signatures and behavior verified by `category-utils.test.ts`. Note: `buildCategoryFilterPills` must only include `"all"` plus slugs present in `items`, sorted by `categories` order (`sort_order ASC, slug ASC`), with any slugs not present in `categories` appended in encounter order.

- [ ] **Step 4: Run `apps/web` tests to verify `category-utils.test.ts` passes**

Run (from `apps/web`): `npm test`
Expected: PASS (all existing tests + `category-utils.test.ts`).

- [ ] **Step 5: Update `apps/web/src/lib/cms.ts`**

1. Define static fallbacks:
   - `FALLBACK_PROJECT_CATEGORIES: CmsCategory[]` (`web-development`, `security`, `ctf` with labels from `CATEGORY_LABELS` and `sort_order` 1..3).
   - `FALLBACK_CERTIFICATE_CATEGORIES: CmsCategory[]` (`web` -> `Web Development`, `security` -> `Security`, `community` -> `Community and Leadership`, `sort_order` 1..3).
2. In `getPublishedProjects()`: add `supabase.from("project_categories").select("slug, label, sort_order").order("sort_order", { ascending: true }).order("slug", { ascending: true })` into the `Promise.all`, build a `Map<string, string>`, and set `categoryLabel: categoryMap.get(p.category)` on each mapped `ProjectData`.
3. In `getPublishedCertificates()`: run `certificates` and `certificate_categories` in `Promise.all`, build a `Map<string, string>`, and set `categoryLabel: categoryMap.get(c.category)` on each mapped `CertificateData`.
4. Export `getPublishedProjectCategories` (`unstable_cache`, key `["cms-published-project-categories"]`, `{ tags: ["projects"], revalidate: 3600 }`, fallback `FALLBACK_PROJECT_CATEGORIES`) and `getPublishedCertificateCategories` (`unstable_cache`, key `["cms-published-certificate-categories"]`, `{ tags: ["certificates"], revalidate: 3600 }`, fallback `FALLBACK_CERTIFICATE_CATEGORIES`).

- [ ] **Step 6: Wire `apps/web` pages and UI components**

1. `apps/web/src/app/projects/page.tsx`: `const [projects, categories] = await Promise.all([getPublishedProjects(), getPublishedProjectCategories()]);` and pass `<ProjectsGrid projects={projects} categories={categories} />`.
2. `apps/web/src/app/certificates/page.tsx`: `const [certificates, categories] = await Promise.all([getPublishedCertificates(), getPublishedCertificateCategories()]);` and pass `<CertificatesGrid certificates={certificates} categories={categories} />`.
3. `apps/web/src/components/sections/ProjectsGrid.tsx`: accept `categories?: CmsCategory[]`, compute filter pills via `buildCategoryFilterPills(projects, categories, CATEGORY_LABELS)`, render `pill.label` while preserving the existing Framer Motion `layoutId="project-filter-pill"` animation.
4. `apps/web/src/components/sections/CertificatesGrid.tsx`: accept `categories?: CmsCategory[]`, compute filter pills via `buildCategoryFilterPills(certificates, categories, FALLBACK_CERT_CATEGORY_LABELS)`, render `pill.label` while preserving `layoutId="certificate-filter-pill"`.
5. `apps/web/src/components/ui/ProjectDetailsOverlay.tsx`: replace `{CATEGORY_LABELS[project.category]}` with `{resolveCategoryLabel(project.category, { itemLabel: project.categoryLabel, fallbackLabels: CATEGORY_LABELS })}`.

- [ ] **Step 7: Verify `apps/web` tests, lint, and production build**

Run (from `apps/web`):
- `npm test` -> Expected: all tests PASS.
- `npm run lint` -> Expected: 0 errors.
- `npm run build` -> Expected: clean Next.js production build.

---

### Task 5: End-to-End Verification & Graphify Refresh

**Files:**
- Check across `apps/dashboard` and `apps/web` (no unintended changes outside scope).

- [ ] **Step 1: Audit for leftover hardcoded category lists and forbidden tokens**

Search `apps/dashboard/src` and `apps/web/src` to confirm:
- No hardcoded 3-category option/filter arrays remain in `ProjectForm`, `ProjectsTable`, `CertificateForm`, or `CertificatesTable`.
- No undefined CSS tokens (`--color-text-tertiary`, `--color-border-strong`) or hex literals were introduced in new/modified components.
- `apps/web/src/lib/blog.ts` and `apps/web/src/content/blog/` are untouched.

- [ ] **Step 2: Run full test, lint, and build gates in both apps**

Run in `apps/dashboard`: `npm test`, `npm run lint`, `npm run build`.
Run in `apps/web`: `npm test`, `npm run lint`, `npm run build`.
Expected: All 6 commands exit with code 0.

- [ ] **Step 3: Refresh Graphify knowledge graph**

Run (from repo root): `graphify update .`
Expected: Graph updated cleanly with the new category modules and migrations.
