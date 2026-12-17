"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { triggerRevalidate, type RevalidateTag } from "@/lib/revalidate";
import { canDeleteCategory, planCategoryReorder, validateCategoryInput } from "@/lib/categories";
import type { ActionResult, CategoryRow, CategoryScope } from "@/lib/cms-types";

interface ScopeConfig {
  table: "project_categories" | "certificate_categories";
  itemTable: "projects" | "certificates";
  itemNoun: "project" | "certificate";
  paths: readonly string[];
  revalidateTag: RevalidateTag;
}

const SCOPE_CONFIG: Record<CategoryScope, ScopeConfig> = {
  project: {
    table: "project_categories",
    itemTable: "projects",
    itemNoun: "project",
    paths: ["/projects", "/projects/new", "/"],
    revalidateTag: "projects",
  },
  certificate: {
    table: "certificate_categories",
    itemTable: "certificates",
    itemNoun: "certificate",
    paths: ["/certificates", "/certificates/new", "/"],
    revalidateTag: "certificates",
  },
};

function getScopeConfig(scope: CategoryScope): ScopeConfig | null {
  return Object.hasOwn(SCOPE_CONFIG, scope) ? SCOPE_CONFIG[scope] : null;
}

async function revalidateScope(
  scope: CategoryScope,
  cfg: ScopeConfig,
): Promise<string | undefined> {
  for (const path of cfg.paths) {
    revalidatePath(path);
  }
  revalidatePath(scope === "project" ? "/projects/[id]" : "/certificates/[id]", "page");
  const rev = await triggerRevalidate([cfg.revalidateTag]);
  return rev.ok ? undefined : rev.warning;
}

export async function createCategory(
  scope: CategoryScope,
  input: { slug: string; label: string },
): Promise<ActionResult<CategoryRow>> {
  const { supabase } = await requireOwnerClient();
  const cfg = getScopeConfig(scope);
  if (!cfg) {
    return { ok: false, error: "Invalid category scope." };
  }

  const validated = validateCategoryInput(input);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const { data: maxRows, error: maxErr } = await supabase
    .from(cfg.table)
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);

  if (maxErr) {
    return { ok: false, error: maxErr.message };
  }

  const nextSortOrder = (maxRows?.[0]?.sort_order ?? 0) + 1;

  const { data: created, error } = await supabase
    .from(cfg.table)
    .insert({
      slug: validated.slug,
      label: validated.label,
      sort_order: nextSortOrder,
    })
    .select("*")
    .single();

  if (error || !created) {
    if (error?.code === "23505") {
      return {
        ok: false,
        error: `A category with slug "${validated.slug}" already exists.`,
      };
    }
    return { ok: false, error: error?.message ?? "Failed to create category." };
  }

  const revalidateWarning = await revalidateScope(scope, cfg);
  return { ok: true, data: created, revalidateWarning };
}

export async function updateCategory(
  scope: CategoryScope,
  input: { slug: string; label: string },
): Promise<ActionResult<CategoryRow>> {
  const { supabase } = await requireOwnerClient();
  const cfg = getScopeConfig(scope);
  if (!cfg) {
    return { ok: false, error: "Invalid category scope." };
  }

  const slug = input.slug.trim();
  const label = input.label.trim();

  if (!slug) {
    return { ok: false, error: "Category slug is required." };
  }
  if (!label) {
    return { ok: false, error: "Category label is required." };
  }

  const { data: updated, error } = await supabase
    .from(cfg.table)
    .update({ label })
    .eq("slug", slug)
    .select("*")
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!updated) {
    return { ok: false, error: `Category "${slug}" not found.` };
  }

  const revalidateWarning = await revalidateScope(scope, cfg);
  return { ok: true, data: updated, revalidateWarning };
}

export async function deleteCategory(
  scope: CategoryScope,
  slug: string,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();
  const cfg = getScopeConfig(scope);
  if (!cfg) {
    return { ok: false, error: "Invalid category scope." };
  }

  const normalizedSlug = slug.trim();
  if (!normalizedSlug) {
    return { ok: false, error: "Category slug is required." };
  }

  const [totalRes, usageRes] = await Promise.all([
    supabase.from(cfg.table).select("slug", { count: "exact", head: true }),
    supabase
      .from(cfg.itemTable)
      .select("id", { count: "exact", head: true })
      .eq("category", normalizedSlug),
  ]);

  if (totalRes.error) {
    return { ok: false, error: totalRes.error.message };
  }
  if (usageRes.error) {
    return { ok: false, error: usageRes.error.message };
  }

  const check = canDeleteCategory(
    totalRes.count ?? 0,
    usageRes.count ?? 0,
    cfg.itemNoun,
  );
  if (!check.ok) {
    return { ok: false, error: check.error };
  }

  const { data: deleted, error } = await supabase
    .from(cfg.table)
    .delete()
    .eq("slug", normalizedSlug)
    .select("slug")
    .maybeSingle();

  if (error) {
    if (error.code === "23503") {
      return {
        ok: false,
        error: `Cannot delete category "${normalizedSlug}" because existing ${cfg.itemNoun}s still use it. Reassign them first.`,
      };
    }
    return { ok: false, error: error.message };
  }

  if (!deleted) {
    return { ok: false, error: `Category "${normalizedSlug}" not found.` };
  }

  const revalidateWarning = await revalidateScope(scope, cfg);
  return { ok: true, revalidateWarning };
}

export async function reorderCategory(
  scope: CategoryScope,
  slug: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();
  const cfg = getScopeConfig(scope);
  if (!cfg) {
    return { ok: false, error: "Invalid category scope." };
  }

  const { data: items, error } = await supabase
    .from(cfg.table)
    .select("slug, sort_order")
    .order("sort_order", { ascending: true })
    .order("slug", { ascending: true });

  if (error || !items) {
    return { ok: false, error: error?.message ?? "Failed to load categories." };
  }

  const updates = planCategoryReorder(items, slug.trim(), direction);
  if (updates.length === 0) {
    return { ok: true };
  }

  const results = await Promise.all(
    updates.map((item) =>
      supabase
        .from(cfg.table)
        .update({ sort_order: item.sort_order })
        .eq("slug", item.slug),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return { ok: false, error: failed.error.message };
  }

  const revalidateWarning = await revalidateScope(scope, cfg);
  return { ok: true, revalidateWarning };
}
