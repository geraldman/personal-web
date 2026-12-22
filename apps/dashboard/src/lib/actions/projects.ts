"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { triggerRevalidate } from "@/lib/revalidate";
import { deleteReplacedStorageAsset } from "@/lib/storage-cleanup";
import { buildFeaturedUpdatePlan } from "@/lib/actions/featured-order";
import { planItemReorder } from "@/lib/reorder";
import { validateLinkUrl, validateMediaUrl } from "@/lib/url-validation";
import type {
  ActionResult,
  ProjectCategory,
  ProjectRow,
  ProjectStatus,
} from "@/lib/cms-types";

export interface ProjectFormInput {
  id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  preview_image: string | null;
  preview_images: string[];
  preview_gif: string | null;
  preview_video: string | null;
  github_url: string | null;
  live_url: string | null;
  writeup_url: string | null;
  devpost_url: string | null;
  sort_order: number;
  is_published: boolean;
  skill_keys: string[];
}

const SLUG_RE = /^[a-z0-9-]+$/;

interface ValidatedProjectUrls {
  preview_image: string | null;
  preview_images: string[];
  preview_gif: string | null;
  preview_video: string | null;
  github_url: string | null;
  live_url: string | null;
  writeup_url: string | null;
  devpost_url: string | null;
}

function validateProjectUrls(
  input: ProjectFormInput,
): { ok: true; data: ValidatedProjectUrls } | { ok: false; error: string } {
  const previewImage = validateMediaUrl(input.preview_image, "Preview image URL");
  if (!previewImage.ok) return previewImage;

  const previewGif = validateMediaUrl(input.preview_gif, "Preview GIF URL");
  if (!previewGif.ok) return previewGif;

  const previewVideo = validateMediaUrl(input.preview_video, "Preview video URL");
  if (!previewVideo.ok) return previewVideo;

  const previewImages: string[] = [];
  for (let i = 0; i < input.preview_images.length; i++) {
    const entry = validateMediaUrl(input.preview_images[i], `Preview image ${i + 1} URL`);
    if (!entry.ok) return entry;
    if (entry.value) previewImages.push(entry.value);
  }

  const githubUrl = validateLinkUrl(input.github_url, "GitHub URL");
  if (!githubUrl.ok) return githubUrl;

  const liveUrl = validateLinkUrl(input.live_url, "Live URL");
  if (!liveUrl.ok) return liveUrl;

  const writeupUrl = validateLinkUrl(input.writeup_url, "Writeup URL");
  if (!writeupUrl.ok) return writeupUrl;

  const devpostUrl = validateLinkUrl(input.devpost_url, "Devpost URL");
  if (!devpostUrl.ok) return devpostUrl;

  return {
    ok: true,
    data: {
      preview_image: previewImage.value,
      preview_images: previewImages,
      preview_gif: previewGif.value,
      preview_video: previewVideo.value,
      github_url: githubUrl.value,
      live_url: liveUrl.value,
      writeup_url: writeupUrl.value,
      devpost_url: devpostUrl.value,
    },
  };
}

async function cleanupRemovedProjectAssets(
  supabase: Parameters<typeof deleteReplacedStorageAsset>[0],
  oldUrls: Array<string | null | undefined>,
  keepUrls: Set<string>,
) {
  for (const oldUrl of oldUrls) {
    if (oldUrl && !keepUrls.has(oldUrl)) {
      await deleteReplacedStorageAsset(supabase, oldUrl, null);
    }
  }
}

export async function createProject(
  input: ProjectFormInput,
): Promise<ActionResult<ProjectRow>> {
  const { supabase } = await requireOwnerClient();

  const id = input.id.trim().toLowerCase();
  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category.trim();

  if (!SLUG_RE.test(id)) {
    return { ok: false, error: "Project slug must use lowercase letters, numbers, and hyphens only." };
  }
  if (!title) {
    return { ok: false, error: "Project title is required." };
  }
  if (!description) {
    return { ok: false, error: "Project description is required." };
  }
  if (!category) {
    return { ok: false, error: "Category is required." };
  }

  const urls = validateProjectUrls(input);
  if (!urls.ok) {
    return { ok: false, error: urls.error };
  }

  const { data: created, error } = await supabase
    .from("projects")
    .insert({
      id,
      title,
      description,
      category,
      status: input.status,
      preview_image: urls.data.preview_image,
      preview_images: urls.data.preview_images,
      preview_gif: urls.data.preview_gif,
      preview_video: urls.data.preview_video,
      featured: false,
      featured_order: null,
      github_url: urls.data.github_url,
      live_url: urls.data.live_url,
      writeup_url: urls.data.writeup_url,
      devpost_url: urls.data.devpost_url,
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
      is_published: input.is_published,
    })
    .select("*")
    .single();

  if (error || !created) {
    if (error?.code === "23505") {
      return { ok: false, error: `A project with slug "${id}" already exists.` };
    }
    if (error?.code === "23503") {
      return { ok: false, error: "Selected category no longer exists. Refresh and choose a valid category." };
    }
    return { ok: false, error: error?.message ?? "Failed to create project." };
  }

  const skillKeys = Array.from(new Set(input.skill_keys.map((k) => k.trim()).filter(Boolean)));
  if (skillKeys.length > 0) {
    const { error: skillErr } = await supabase.from("project_skills").insert(
      skillKeys.map((skillKey, index) => ({
        project_id: id,
        skill_key: skillKey,
        sort_order: index + 1,
      })),
    );
    if (skillErr) {
      revalidatePath("/projects");
      revalidatePath("/projects/new");
      revalidatePath("/skills");
      revalidatePath("/");
      if (created.is_published) {
        await triggerRevalidate(["projects", "skills"]);
      }
      return { ok: false, error: `Project created, but failed to attach skills: ${skillErr.message}` };
    }
  }

  revalidatePath("/projects");
  revalidatePath("/projects/new");
  revalidatePath("/skills");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (created.is_published) {
    const rev = await triggerRevalidate(["projects", "skills"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: created, revalidateWarning };
}

export async function updateProject(
  input: ProjectFormInput,
): Promise<ActionResult<ProjectRow>> {
  const { supabase } = await requireOwnerClient();

  const id = input.id.trim().toLowerCase();
  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category.trim();

  if (!title) {
    return { ok: false, error: "Project title is required." };
  }
  if (!description) {
    return { ok: false, error: "Project description is required." };
  }
  if (!category) {
    return { ok: false, error: "Category is required." };
  }

  const urls = validateProjectUrls(input);
  if (!urls.ok) {
    return { ok: false, error: urls.error };
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return { ok: false, error: fetchErr?.message ?? "Project not found." };
  }

  const {
    preview_image: nextPreviewImage,
    preview_images: nextPreviewImages,
    preview_gif: nextPreviewGif,
    preview_video: nextPreviewVideo,
    github_url: nextGithubUrl,
    live_url: nextLiveUrl,
    writeup_url: nextWriteupUrl,
    devpost_url: nextDevpostUrl,
  } = urls.data;

  const { data: updated, error } = await supabase
    .from("projects")
    .update({
      title,
      description,
      category,
      status: input.status,
      preview_image: nextPreviewImage,
      preview_images: nextPreviewImages,
      preview_gif: nextPreviewGif,
      preview_video: nextPreviewVideo,
      featured: input.is_published ? existing.featured : false,
      featured_order: input.is_published ? existing.featured_order : null,
      github_url: nextGithubUrl,
      live_url: nextLiveUrl,
      writeup_url: nextWriteupUrl,
      devpost_url: nextDevpostUrl,
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
      is_published: input.is_published,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    if (error?.code === "23503") {
      return { ok: false, error: "Selected category no longer exists. Refresh and choose a valid category." };
    }
    return { ok: false, error: error?.message ?? "Failed to update project." };
  }

  const { error: delSkillsErr } = await supabase
    .from("project_skills")
    .delete()
    .eq("project_id", id);

  if (delSkillsErr) {
    revalidatePath("/projects");
    revalidatePath(`/projects/${id}`);
    revalidatePath("/skills");
    revalidatePath("/");
    if (existing.is_published || updated.is_published) {
      await triggerRevalidate(["projects", "skills"]);
    }
    return { ok: false, error: delSkillsErr.message };
  }

  const skillKeys = Array.from(new Set(input.skill_keys.map((k) => k.trim()).filter(Boolean)));
  if (skillKeys.length > 0) {
    const { error: insSkillsErr } = await supabase.from("project_skills").insert(
      skillKeys.map((skillKey, index) => ({
        project_id: id,
        skill_key: skillKey,
        sort_order: index + 1,
      })),
    );
    if (insSkillsErr) {
      revalidatePath("/projects");
      revalidatePath(`/projects/${id}`);
      revalidatePath("/skills");
      revalidatePath("/");
      if (existing.is_published || updated.is_published) {
        await triggerRevalidate(["projects", "skills"]);
      }
      return { ok: false, error: insSkillsErr.message };
    }
  }

  const keepUrls = new Set<string>(
    [nextPreviewImage, nextPreviewGif, nextPreviewVideo, ...nextPreviewImages].filter(
      (u): u is string => Boolean(u),
    ),
  );
  await cleanupRemovedProjectAssets(
    supabase,
    [existing.preview_image, existing.preview_gif, existing.preview_video, ...existing.preview_images],
    keepUrls,
  );

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  revalidatePath("/skills");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing.is_published || updated.is_published) {
    const rev = await triggerRevalidate(["projects", "skills"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: updated, revalidateWarning };
}

export async function deleteProject(id: string): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: existing } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Project not found." };
  }

  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  await cleanupRemovedProjectAssets(
    supabase,
    [existing.preview_image, existing.preview_gif, existing.preview_video, ...existing.preview_images],
    new Set(),
  );

  revalidatePath("/projects");
  revalidatePath("/projects/new");
  revalidatePath("/skills");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing.is_published) {
    const rev = await triggerRevalidate(["projects", "skills"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function toggleProjectPublished(
  id: string,
  isPublished: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const patch = isPublished
    ? { is_published: true }
    : { is_published: false, featured: false, featured_order: null };

  const { error } = await supabase.from("projects").update(patch).eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  revalidatePath("/skills");
  revalidatePath("/");

  const rev = await triggerRevalidate(["projects", "skills"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}

export async function reorderProject(
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: items, error } = await supabase
    .from("projects")
    .select("id, sort_order, is_published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error || !items) {
    return { ok: false, error: error?.message ?? "Failed to load projects." };
  }

  const updates = planItemReorder(items, id, direction);
  if (!updates || updates.length === 0) {
    return { ok: true };
  }

  const results = await Promise.all(
    updates.map((u) =>
      supabase.from("projects").update({ sort_order: u.sort_order }).eq("id", u.id),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return { ok: false, error: failed.error.message };
  }

  const publishedById = new Map(items.map((p) => [p.id, p.is_published]));
  const touchedPublished = updates.some((u) => publishedById.get(u.id));

  revalidatePath("/projects");

  let revalidateWarning: string | undefined;
  if (touchedPublished) {
    const rev = await triggerRevalidate(["projects", "skills"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function saveFeaturedProjects(
  slotIds: [string | null, string | null, string | null],
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const plan = buildFeaturedUpdatePlan(slotIds);
  if (!plan.ok) {
    return { ok: false, error: plan.error };
  }

  if (plan.assignments.length > 0) {
    const ids = plan.assignments.map((a) => a.id);
    const { data: rows, error: checkErr } = await supabase
      .from("projects")
      .select("id, is_published")
      .in("id", ids);

    if (checkErr || !rows) {
      return { ok: false, error: checkErr?.message ?? "Failed to verify featured projects." };
    }

    const rowMap = new Map(rows.map((r) => [r.id, r]));
    for (const a of plan.assignments) {
      const found = rowMap.get(a.id);
      if (!found) {
        return { ok: false, error: `Project "${a.id}" was not found.` };
      }
      if (!found.is_published) {
        return { ok: false, error: `Only published projects can be featured ("${a.id}" is a draft).` };
      }
    }
  }

  // Phase 1: clear all existing featured flags/orders first to avoid 23505 on swaps.
  const { error: clearErr } = await supabase
    .from("projects")
    .update(plan.clearFilter)
    .or("featured.eq.true,featured_order.not.is.null");

  if (clearErr) {
    return { ok: false, error: clearErr.message };
  }

  // Phase 2: assign slots 1..3 sequentially.
  for (const assignment of plan.assignments) {
    const { error: assignErr } = await supabase
      .from("projects")
      .update({ featured: assignment.featured, featured_order: assignment.featured_order })
      .eq("id", assignment.id);

    if (assignErr) {
      return { ok: false, error: assignErr.message };
    }
  }

  revalidatePath("/projects");
  revalidatePath("/");

  const rev = await triggerRevalidate(["projects", "skills"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}
