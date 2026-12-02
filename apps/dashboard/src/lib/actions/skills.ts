"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { triggerRevalidate } from "@/lib/revalidate";
import { deleteReplacedStorageAsset } from "@/lib/storage-cleanup";
import type { ActionResult, SkillIconKind, SkillRow } from "@/lib/cms-types";

export interface UpsertSkillInput {
  key: string;
  label: string;
  icon_kind: SkillIconKind;
  icon_ref: string;
  color: string;
  show_in_marquee: boolean;
  sort_order: number;
  is_published: boolean;
}

const SLUG_RE = /^[a-z0-9-]+$/;

export async function upsertSkill(
  input: UpsertSkillInput,
): Promise<ActionResult<SkillRow>> {
  const { supabase } = await requireOwnerClient();

  const key = input.key.trim().toLowerCase();
  const label = input.label.trim();
  const iconRef = input.icon_ref.trim();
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

  const { data: existing } = await supabase
    .from("skills")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  const { data: saved, error } = await supabase
    .from("skills")
    .upsert(
      {
        key,
        label,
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

  const idx = items.findIndex((item) => item.key === key);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= items.length) {
    return { ok: true };
  }

  const current = items[idx];
  const neighbor = items[swapIdx];

  const [r1, r2] = await Promise.all([
    supabase.from("skills").update({ sort_order: neighbor.sort_order }).eq("key", current.key),
    supabase.from("skills").update({ sort_order: current.sort_order }).eq("key", neighbor.key),
  ]);

  if (r1.error || r2.error) {
    return { ok: false, error: r1.error?.message ?? r2.error?.message ?? "Reorder failed." };
  }

  revalidatePath("/skills");

  let revalidateWarning: string | undefined;
  if (current.is_published || neighbor.is_published) {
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

  revalidatePath("/skills");
  revalidatePath("/");

  const rev = await triggerRevalidate(["skills", "profile"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}
