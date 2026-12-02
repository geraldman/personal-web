"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { triggerRevalidate } from "@/lib/revalidate";
import { deleteReplacedStorageAsset } from "@/lib/storage-cleanup";
import type { ActionResult, SocialIconKind, SocialLinkRow } from "@/lib/cms-types";

export interface SocialLinkInput {
  id?: string;
  label: string;
  href: string;
  description: string;
  icon_kind: SocialIconKind;
  icon_ref: string;
  sort_order: number;
  is_published: boolean;
}

export async function upsertSocialLink(
  input: SocialLinkInput,
): Promise<ActionResult<SocialLinkRow>> {
  const { supabase } = await requireOwnerClient();

  const label = input.label.trim();
  const href = input.href.trim();
  const iconRef = input.icon_ref.trim();

  if (!label || !href || !iconRef) {
    return { ok: false, error: "Label, URL, and icon are required." };
  }

  let existing: SocialLinkRow | null = null;
  if (input.id) {
    const { data } = await supabase
      .from("social_links")
      .select("*")
      .eq("id", input.id)
      .maybeSingle();
    existing = data;
  }

  const payload = {
    label,
    href,
    description: input.description.trim(),
    icon_kind: input.icon_kind,
    icon_ref: iconRef,
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
    is_published: input.is_published,
  };

  const { data: saved, error } = existing
    ? await supabase
        .from("social_links")
        .update(payload)
        .eq("id", existing.id)
        .select("*")
        .single()
    : await supabase.from("social_links").insert(payload).select("*").single();

  if (error || !saved) {
    return { ok: false, error: error?.message ?? "Failed to save social link." };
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

  revalidatePath("/links");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing?.is_published || saved.is_published) {
    const rev = await triggerRevalidate(["profile"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: saved, revalidateWarning };
}

export async function deleteSocialLink(id: string): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: existing } = await supabase
    .from("social_links")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Social link not found." };
  }

  const { error } = await supabase.from("social_links").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  if (existing.icon_kind === "uploaded") {
    await deleteReplacedStorageAsset(supabase, existing.icon_ref, null);
  }

  revalidatePath("/links");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing.is_published) {
    const rev = await triggerRevalidate(["profile"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function toggleSocialLinkPublished(
  id: string,
  isPublished: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { error } = await supabase
    .from("social_links")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/links");
  revalidatePath("/");

  const rev = await triggerRevalidate(["profile"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}

export async function reorderSocialLink(
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: items, error } = await supabase
    .from("social_links")
    .select("id, sort_order, is_published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error || !items) {
    return { ok: false, error: error?.message ?? "Failed to load links." };
  }

  const idx = items.findIndex((item) => item.id === id);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= items.length) {
    return { ok: true };
  }

  const current = items[idx];
  const neighbor = items[swapIdx];

  const [r1, r2] = await Promise.all([
    supabase.from("social_links").update({ sort_order: neighbor.sort_order }).eq("id", current.id),
    supabase.from("social_links").update({ sort_order: current.sort_order }).eq("id", neighbor.id),
  ]);

  if (r1.error || r2.error) {
    return { ok: false, error: r1.error?.message ?? r2.error?.message ?? "Reorder failed." };
  }

  revalidatePath("/links");

  let revalidateWarning: string | undefined;
  if (current.is_published || neighbor.is_published) {
    const rev = await triggerRevalidate(["profile"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export interface HeroAndContactInput {
  owner_name: string;
  hero_headline: string;
  hero_subtitle: string;
  hero_bio: string;
  hero_status_messages: string[];
  cv_url: string;
  contact_availability_text: string;
  contact_focus_text: string;
}

export async function updateHeroAndContactProfile(
  input: HeroAndContactInput,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const ownerName = input.owner_name.trim();
  const headline = input.hero_headline.trim();
  const subtitle = input.hero_subtitle.trim();
  const bio = input.hero_bio.trim();
  const cvUrl = input.cv_url.trim();
  const availability = input.contact_availability_text.trim();
  const focus = input.contact_focus_text.trim();

  if (!ownerName || !headline || !subtitle || !bio || !cvUrl) {
    return { ok: false, error: "Owner name, hero copy, and CV URL are required." };
  }

  const { data: existing } = await supabase
    .from("site_profile")
    .select("cv_url")
    .eq("id", "main")
    .maybeSingle();

  const { error } = await supabase
    .from("site_profile")
    .update({
      owner_name: ownerName,
      hero_headline: headline,
      hero_subtitle: subtitle,
      hero_bio: bio,
      hero_status_messages: input.hero_status_messages.map((m) => m.trim()).filter(Boolean),
      cv_url: cvUrl,
      contact_availability_text: availability,
      contact_focus_text: focus,
    })
    .eq("id", "main");

  if (error) {
    return { ok: false, error: error.message };
  }

  await deleteReplacedStorageAsset(supabase, existing?.cv_url, cvUrl);

  revalidatePath("/links");
  revalidatePath("/");

  const rev = await triggerRevalidate(["profile"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}
