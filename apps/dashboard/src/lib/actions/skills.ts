"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { triggerRevalidate } from "@/lib/revalidate";
import { deleteReplacedStorageAsset } from "@/lib/storage-cleanup";
import { planItemReorder } from "@/lib/reorder";
import { validateMediaUrl } from "@/lib/url-validation";
import { isSkillCategory, resolveDefaultSkillCategory } from "@/lib/skill-categories";
import type { ActionResult, SkillCategorySlug, SkillIconKind, SkillRow } from "@/lib/cms-types";

export interface UpsertSkillInput {
  key: string;
  label: string;
  category?: SkillCategorySlug;
  icon_kind: SkillIconKind;
  icon_ref: string;
  color: string;
  show_in_marquee: boolean;
  sort_order: number;
  is_published: boolean;
  mode?: "create" | "edit";
}

const SLUG_RE = /^[a-z0-9-]+$/;

export async function upsertSkill(
  input: UpsertSkillInput,
): Promise<ActionResult<SkillRow>> {
  const { supabase } = await requireOwnerClient();

  const key = input.key.trim().toLowerCase();
  const label = input.label.trim();
  let iconRef = input.icon_ref.trim();
  const color = input.color.trim() || "var(--color-accent)";

  if (!SLUG_RE.test(key)) {
    return {
      ok: false,
      error: "Skill key must use lowercase letters, numbers, and hyphens only.",
    };
  }
  if (!label) {
    return { ok: false, error: "Label is required." };
  }
  if (!iconRef) {
    return { ok: false, error: "Icon reference, uploaded logo, or badge text is required." };
  }

  if (input.icon_kind === "uploaded") {
    const validatedIcon = validateMediaUrl(iconRef, "Uploaded icon URL");
    if (!validatedIcon.ok) {
      return { ok: false, error: validatedIcon.error };
    }
    if (!validatedIcon.value) {
      return { ok: false, error: "Uploaded icon URL is required." };
    }
    iconRef = validatedIcon.value;
  }

  const mode = input.mode ?? "edit";
  const category = isSkillCategory(input.category)
    ? input.category
    : resolveDefaultSkillCategory(key);

  const { data: existing, error: existingErr } = await supabase
    .from("skills")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  if (existingErr) {
    return { ok: false, error: existingErr.message };
  }

  if (mode === "create" && existing) {
    return { ok: false, error: `A skill with key "${key}" already exists.` };
  }

  const { data: saved, error } = await supabase
    .from("skills")
    .upsert(
      {
        key,
        label,
        category,
        icon_kind: input.icon_kind,
        icon_ref: iconRef,
        color,
        show_in_marquee: input.show_in_marquee,
        sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
        is_published: input.is_published,
      },
      { onConflict: "key" },
    )
    .select("*")
    .single();

  if (error || !saved) {
    return { ok: false, error: error?.message ?? "Failed to save skill." };
  }

  if (
    existing?.icon_kind === "uploaded" &&
    (input.icon_kind !== "uploaded" || existing.icon_ref !== iconRef)
  ) {
    await deleteReplacedStorageAsset(
      supabase,
      existing.icon_ref,
      input.icon_kind === "uploaded" ? iconRef : null,
    );
  }

  revalidatePath("/skills");
  revalidatePath("/projects");
  revalidatePath("/projects/new");
  revalidatePath("/projects/[id]", "page");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing?.is_published || saved.is_published) {
    const rev = await triggerRevalidate(["skills", "projects"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: saved, revalidateWarning };
}

export async function deleteSkill(key: string): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: existing } = await supabase
    .from("skills")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Skill not found." };
  }

  const { error } = await supabase.from("skills").delete().eq("key", key);
  if (error) {
    if (error.code === "23503") {
      return {
        ok: false,
        error: `Cannot delete "${existing.label}" because it is still attached to one or more projects. Remove it from those project stacks first.`,
      };
    }
    return { ok: false, error: error.message };
  }

  if (existing.icon_kind === "uploaded") {
    await deleteReplacedStorageAsset(supabase, existing.icon_ref, null);
  }

  revalidatePath("/skills");
  revalidatePath("/projects");
  revalidatePath("/projects/new");
  revalidatePath("/projects/[id]", "page");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing.is_published) {
    const rev = await triggerRevalidate(["skills", "projects"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function toggleSkillPublished(
  key: string,
  isPublished: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { error } = await supabase
    .from("skills")
    .update({ is_published: isPublished })
    .eq("key", key);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/skills");
  revalidatePath("/projects");
  revalidatePath("/projects/new");
  revalidatePath("/projects/[id]", "page");
  revalidatePath("/");

  const rev = await triggerRevalidate(["skills", "projects"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}

export async function toggleSkillMarquee(
  key: string,
  showInMarquee: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: updated, error } = await supabase
    .from("skills")
    .update({ show_in_marquee: showInMarquee })
    .eq("key", key)
    .select("is_published")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/skills");
  revalidatePath("/projects/new");
  revalidatePath("/projects/[id]", "page");

  let revalidateWarning: string | undefined;
  if (updated?.is_published) {
    const rev = await triggerRevalidate(["skills", "projects"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function reorderSkill(
  key: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: items, error } = await supabase
    .from("skills")
    .select("key, sort_order, is_published")
    .order("sort_order", { ascending: true })
    .order("key", { ascending: true });

  if (error || !items) {
    return { ok: false, error: error?.message ?? "Failed to load skills." };
  }

  const updates = planItemReorder(
    items.map((item) => ({ id: item.key, sort_order: item.sort_order })),
    key,
    direction,
  );
  if (!updates || updates.length === 0) {
    return { ok: true };
  }

  const results = await Promise.all(
    updates.map((u) =>
      supabase.from("skills").update({ sort_order: u.sort_order }).eq("key", u.id),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return { ok: false, error: failed.error.message };
  }

  const publishedByKey = new Map(items.map((item) => [item.key, item.is_published]));
  const touchedPublished = updates.some((u) => publishedByKey.get(u.id));

  revalidatePath("/skills");
  revalidatePath("/projects/new");
  revalidatePath("/projects/[id]", "page");

  let revalidateWarning: string | undefined;
  if (touchedPublished) {
    const rev = await triggerRevalidate(["skills", "projects"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function updateSecurityValues(values: string[]): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const cleaned = values.map((v) => v.trim()).filter(Boolean);
  const { error } = await supabase
    .from("site_profile")
    .update({ security_values: cleaned })
    .eq("id", "main");

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/about");
  revalidatePath("/");

  const rev = await triggerRevalidate(["skills", "profile", "about"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}
