"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { triggerRevalidate } from "@/lib/revalidate";
import { deleteReplacedStorageAsset } from "@/lib/storage-cleanup";
import { planItemReorder } from "@/lib/reorder";
import { validateLinkUrl, validateMediaUrl } from "@/lib/url-validation";
import type {
  AboutLayoutType,
  AboutSectionItemRow,
  AboutSectionRow,
  ActionResult,
  StaticStats,
} from "@/lib/cms-types";

const SLUG_RE = /^[a-z0-9-]+$/;

export interface AboutProfileInput {
  home_about_title: string;
  home_about_paragraphs: string[];
  detailed_about_title: string;
  detailed_about_paragraphs: string[];
  portrait_url?: string;
  static_stats?: StaticStats;
}

export async function updateAboutProfile(
  input: AboutProfileInput,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const homeTitle = input.home_about_title.trim();
  const detailedTitle = input.detailed_about_title.trim();
  const homeParas = input.home_about_paragraphs.map((p) => p.trim()).filter(Boolean);
  const detailedParas = input.detailed_about_paragraphs.map((p) => p.trim()).filter(Boolean);

  if (!homeTitle || !detailedTitle) {
    return { ok: false, error: "Titles are required." };
  }

  const updatePayload: {
    home_about_title: string;
    home_about_paragraphs: string[];
    detailed_about_title: string;
    detailed_about_paragraphs: string[];
    portrait_url?: string;
    static_stats?: StaticStats;
  } = {
    home_about_title: homeTitle,
    home_about_paragraphs: homeParas,
    detailed_about_title: detailedTitle,
    detailed_about_paragraphs: detailedParas,
  };

  let existingPortraitUrl: string | null | undefined;
  let safePortraitUrl: string | undefined;

  if (input.portrait_url !== undefined) {
    const portraitUrl = input.portrait_url.trim();
    if (!portraitUrl) {
      return { ok: false, error: "Portrait URL is required." };
    }

    const validatedPortrait = validateMediaUrl(portraitUrl, "Portrait URL");
    if (!validatedPortrait.ok) {
      return { ok: false, error: validatedPortrait.error };
    }
    if (!validatedPortrait.value) {
      return { ok: false, error: "Portrait URL is required." };
    }
    safePortraitUrl = validatedPortrait.value;

    const { data: existing } = await supabase
      .from("site_profile")
      .select("portrait_url")
      .eq("id", "main")
      .maybeSingle();

    existingPortraitUrl = existing?.portrait_url;
    updatePayload.portrait_url = safePortraitUrl;
  }

  if (input.static_stats !== undefined) {
    updatePayload.static_stats = {
      projects_label: input.static_stats.projects_label.trim() || "7+",
      years_count: Number.isFinite(input.static_stats.years_count)
        ? input.static_stats.years_count
        : 2,
      uptime_label: input.static_stats.uptime_label.trim() || "99%",
    };
  }

  const { error } = await supabase
    .from("site_profile")
    .update(updatePayload)
    .eq("id", "main");

  if (error) {
    return { ok: false, error: error.message };
  }

  if (safePortraitUrl !== undefined) {
    await deleteReplacedStorageAsset(supabase, existingPortraitUrl, safePortraitUrl);
  }

  revalidatePath("/about");
  revalidatePath("/");

  const rev = await triggerRevalidate(["about", "profile"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}

export async function createAboutSection(input: {
  slug: string;
  eyebrow_label: string;
  title: string;
  description: string | null;
  layout_type: AboutLayoutType;
}): Promise<ActionResult<AboutSectionRow>> {
  const { supabase } = await requireOwnerClient();

  const slug = input.slug.trim().toLowerCase();
  const eyebrow = input.eyebrow_label.trim();
  const title = input.title.trim();

  if (!SLUG_RE.test(slug)) {
    return { ok: false, error: "Section slug must use lowercase letters, numbers, and hyphens only." };
  }
  if (!eyebrow || !title) {
    return { ok: false, error: "Eyebrow label and title are required." };
  }

  const { data: rows } = await supabase.from("about_sections").select("sort_order");
  const nextSort =
    rows && rows.length > 0 ? Math.max(...rows.map((r) => r.sort_order)) + 1 : 1;

  const { data: created, error } = await supabase
    .from("about_sections")
    .insert({
      slug,
      eyebrow_label: eyebrow,
      title,
      description: input.description?.trim() || null,
      layout_type: input.layout_type,
      body_markdown: input.layout_type === "markdown" ? "" : null,
      sort_order: nextSort,
      is_published: false,
    })
    .select("*")
    .single();

  if (error || !created) {
    if (error?.code === "23505") {
      return { ok: false, error: `Section slug "${slug}" already exists.` };
    }
    return { ok: false, error: error?.message ?? "Failed to create section." };
  }

  revalidatePath("/about");
  revalidatePath("/");

  return { ok: true, data: created };
}

export async function updateAboutSection(input: {
  id: string;
  eyebrow_label: string;
  title: string;
  description: string | null;
  layout_type: AboutLayoutType;
  body_markdown: string | null;
  sort_order: number;
  is_published: boolean;
}): Promise<ActionResult<AboutSectionRow>> {
  const { supabase } = await requireOwnerClient();

  const eyebrow = input.eyebrow_label.trim();
  const title = input.title.trim();
  if (!eyebrow || !title) {
    return { ok: false, error: "Eyebrow label and title are required." };
  }

  const { data: existing } = await supabase
    .from("about_sections")
    .select("is_published")
    .eq("id", input.id)
    .maybeSingle();

  const { data: updated, error } = await supabase
    .from("about_sections")
    .update({
      eyebrow_label: eyebrow,
      title,
      description: input.description?.trim() || null,
      layout_type: input.layout_type,
      body_markdown: input.body_markdown,
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
      is_published: input.is_published,
    })
    .eq("id", input.id)
    .select("*")
    .single();

  if (error || !updated) {
    return { ok: false, error: error?.message ?? "Failed to update section." };
  }

  revalidatePath("/about");
  revalidatePath(`/about/sections/${input.id}`);
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing?.is_published || updated.is_published) {
    const rev = await triggerRevalidate(["about"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: updated, revalidateWarning };
}

export async function deleteAboutSection(id: string): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: existing } = await supabase
    .from("about_sections")
    .select("is_published")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("about_sections").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/about");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing?.is_published) {
    const rev = await triggerRevalidate(["about"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function toggleAboutSectionPublished(
  id: string,
  isPublished: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { error } = await supabase
    .from("about_sections")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/about");
  revalidatePath(`/about/sections/${id}`);
  revalidatePath("/");

  const rev = await triggerRevalidate(["about"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}

export async function reorderAboutSection(
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: items, error } = await supabase
    .from("about_sections")
    .select("id, sort_order, is_published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error || !items) {
    return { ok: false, error: error?.message ?? "Failed to load sections." };
  }

  const updates = planItemReorder(items, id, direction);
  if (!updates || updates.length === 0) {
    return { ok: true };
  }

  const results = await Promise.all(
    updates.map((u) =>
      supabase.from("about_sections").update({ sort_order: u.sort_order }).eq("id", u.id),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return { ok: false, error: failed.error.message };
  }

  const publishedById = new Map(items.map((s) => [s.id, s.is_published]));
  const touchedPublished = updates.some((u) => publishedById.get(u.id));

  revalidatePath("/about");

  let revalidateWarning: string | undefined;
  if (touchedPublished) {
    const rev = await triggerRevalidate(["about"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export interface AboutSectionItemInput {
  id?: string;
  section_id: string;
  title: string;
  subtitle: string | null;
  period: string | null;
  highlights: string[];
  link_url: string | null;
  link_label: string | null;
  sort_order: number;
  is_published: boolean;
}

export async function createAboutSectionItem(
  input: AboutSectionItemInput,
): Promise<ActionResult<AboutSectionItemRow>> {
  const { supabase } = await requireOwnerClient();

  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: "Item title is required." };
  }

  const validatedLink = validateLinkUrl(input.link_url, "Link URL");
  if (!validatedLink.ok) {
    return { ok: false, error: validatedLink.error };
  }

  const { data: created, error } = await supabase
    .from("about_section_items")
    .insert({
      section_id: input.section_id,
      title,
      subtitle: input.subtitle?.trim() || null,
      period: input.period?.trim() || null,
      highlights: input.highlights.map((h) => h.trim()).filter(Boolean),
      link_url: validatedLink.value,
      link_label: input.link_label?.trim() || null,
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
      is_published: input.is_published,
    })
    .select("*")
    .single();

  if (error || !created) {
    return { ok: false, error: error?.message ?? "Failed to create item." };
  }

  revalidatePath(`/about/sections/${input.section_id}`);
  revalidatePath("/about");

  let revalidateWarning: string | undefined;
  if (created.is_published) {
    const rev = await triggerRevalidate(["about"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: created, revalidateWarning };
}

export async function updateAboutSectionItem(
  input: AboutSectionItemInput & { id: string },
): Promise<ActionResult<AboutSectionItemRow>> {
  const { supabase } = await requireOwnerClient();

  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: "Item title is required." };
  }

  const validatedLink = validateLinkUrl(input.link_url, "Link URL");
  if (!validatedLink.ok) {
    return { ok: false, error: validatedLink.error };
  }

  const { data: existing } = await supabase
    .from("about_section_items")
    .select("is_published")
    .eq("id", input.id)
    .maybeSingle();

  const { data: updated, error } = await supabase
    .from("about_section_items")
    .update({
      title,
      subtitle: input.subtitle?.trim() || null,
      period: input.period?.trim() || null,
      highlights: input.highlights.map((h) => h.trim()).filter(Boolean),
      link_url: validatedLink.value,
      link_label: input.link_label?.trim() || null,
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
      is_published: input.is_published,
    })
    .eq("id", input.id)
    .select("*")
    .single();

  if (error || !updated) {
    return { ok: false, error: error?.message ?? "Failed to update item." };
  }

  revalidatePath(`/about/sections/${input.section_id}`);
  revalidatePath("/about");

  let revalidateWarning: string | undefined;
  if (existing?.is_published || updated.is_published) {
    const rev = await triggerRevalidate(["about"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: updated, revalidateWarning };
}

export async function deleteAboutSectionItem(
  id: string,
  sectionId: string,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: existing } = await supabase
    .from("about_section_items")
    .select("is_published")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("about_section_items").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/about/sections/${sectionId}`);
  revalidatePath("/about");

  let revalidateWarning: string | undefined;
  if (existing?.is_published) {
    const rev = await triggerRevalidate(["about"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function toggleAboutSectionItemPublished(
  id: string,
  sectionId: string,
  isPublished: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { error } = await supabase
    .from("about_section_items")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/about/sections/${sectionId}`);
  revalidatePath("/about");

  const rev = await triggerRevalidate(["about"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}

export async function reorderAboutSectionItem(
  id: string,
  sectionId: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: items, error } = await supabase
    .from("about_section_items")
    .select("id, sort_order, is_published")
    .eq("section_id", sectionId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error || !items) {
    return { ok: false, error: error?.message ?? "Failed to load section items." };
  }

  const updates = planItemReorder(items, id, direction);
  if (!updates || updates.length === 0) {
    return { ok: true };
  }

  const results = await Promise.all(
    updates.map((u) =>
      supabase.from("about_section_items").update({ sort_order: u.sort_order }).eq("id", u.id),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return { ok: false, error: failed.error.message };
  }

  const publishedById = new Map(items.map((item) => [item.id, item.is_published]));
  const touchedPublished = updates.some((u) => publishedById.get(u.id));

  revalidatePath(`/about/sections/${sectionId}`);
  revalidatePath("/about");

  let revalidateWarning: string | undefined;
  if (touchedPublished) {
    const rev = await triggerRevalidate(["about"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}
