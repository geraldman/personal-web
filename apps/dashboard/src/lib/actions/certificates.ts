"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { triggerRevalidate } from "@/lib/revalidate";
import { deleteReplacedStorageAsset } from "@/lib/storage-cleanup";
import { planItemReorder } from "@/lib/reorder";
import { validateLinkUrl, validateMediaUrl } from "@/lib/url-validation";
import type {
  ActionResult,
  CertificateCategory,
  CertificateRow,
  CertificateStatus,
} from "@/lib/cms-types";

export interface CertificateFormInput {
  id: string;
  title: string;
  issuer: string;
  category: CertificateCategory;
  status: CertificateStatus;
  summary: string;
  date_label: string;
  preview_image: string | null;
  credential_url: string | null;
  sort_order: number;
  is_published: boolean;
}

const SLUG_RE = /^[a-z0-9-]+$/;

function validateCertificateUrls(
  input: CertificateFormInput,
):
  | { ok: true; preview_image: string | null; credential_url: string | null }
  | { ok: false; error: string } {
  const preview = validateMediaUrl(input.preview_image, "Preview image URL");
  if (!preview.ok) return preview;

  const credential = validateLinkUrl(input.credential_url, "Credential URL");
  if (!credential.ok) return credential;

  return {
    ok: true,
    preview_image: preview.value,
    credential_url: credential.value,
  };
}

export async function createCertificate(
  input: CertificateFormInput,
): Promise<ActionResult<CertificateRow>> {
  const { supabase } = await requireOwnerClient();

  const id = input.id.trim().toLowerCase();
  const title = input.title.trim();
  const issuer = input.issuer.trim();
  const category = input.category.trim();
  const summary = input.summary.trim();
  const dateLabel = input.date_label.trim();

  if (!SLUG_RE.test(id)) {
    return { ok: false, error: "Certificate slug must use lowercase letters, numbers, and hyphens only." };
  }
  if (!title || !issuer || !summary || !dateLabel) {
    return { ok: false, error: "Title, issuer, date label, and summary are required." };
  }
  if (!category) {
    return { ok: false, error: "Category is required." };
  }

  const urls = validateCertificateUrls(input);
  if (!urls.ok) {
    return { ok: false, error: urls.error };
  }

  const { data: created, error } = await supabase
    .from("certificates")
    .insert({
      id,
      title,
      issuer,
      category,
      status: input.status,
      summary,
      date_label: dateLabel,
      preview_image: urls.preview_image,
      credential_url: urls.credential_url,
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
      is_published: input.is_published,
    })
    .select("*")
    .single();

  if (error || !created) {
    if (error?.code === "23505") {
      return { ok: false, error: `A certificate with slug "${id}" already exists.` };
    }
    if (error?.code === "23503") {
      return { ok: false, error: "Selected category no longer exists. Refresh and choose a valid category." };
    }
    return { ok: false, error: error?.message ?? "Failed to create certificate." };
  }

  revalidatePath("/certificates");
  revalidatePath("/certificates/new");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (created.is_published) {
    const rev = await triggerRevalidate(["certificates"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: created, revalidateWarning };
}

export async function updateCertificate(
  input: CertificateFormInput,
): Promise<ActionResult<CertificateRow>> {
  const { supabase } = await requireOwnerClient();

  const id = input.id.trim().toLowerCase();
  const title = input.title.trim();
  const issuer = input.issuer.trim();
  const category = input.category.trim();
  const summary = input.summary.trim();
  const dateLabel = input.date_label.trim();

  if (!title || !issuer || !summary || !dateLabel) {
    return { ok: false, error: "Title, issuer, date label, and summary are required." };
  }
  if (!category) {
    return { ok: false, error: "Category is required." };
  }

  const urls = validateCertificateUrls(input);
  if (!urls.ok) {
    return { ok: false, error: urls.error };
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("certificates")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return { ok: false, error: fetchErr?.message ?? "Certificate not found." };
  }

  const nextPreview = urls.preview_image;

  const { data: updated, error } = await supabase
    .from("certificates")
    .update({
      title,
      issuer,
      category,
      status: input.status,
      summary,
      date_label: dateLabel,
      preview_image: nextPreview,
      credential_url: urls.credential_url,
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
    return { ok: false, error: error?.message ?? "Failed to update certificate." };
  }

  await deleteReplacedStorageAsset(supabase, existing.preview_image, nextPreview);

  revalidatePath("/certificates");
  revalidatePath(`/certificates/${id}`);
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing.is_published || updated.is_published) {
    const rev = await triggerRevalidate(["certificates"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, data: updated, revalidateWarning };
}

export async function deleteCertificate(id: string): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: existing } = await supabase
    .from("certificates")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Certificate not found." };
  }

  const { error } = await supabase.from("certificates").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  await deleteReplacedStorageAsset(supabase, existing.preview_image, null);

  revalidatePath("/certificates");
  revalidatePath("/certificates/new");
  revalidatePath("/");

  let revalidateWarning: string | undefined;
  if (existing.is_published) {
    const rev = await triggerRevalidate(["certificates"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}

export async function toggleCertificatePublished(
  id: string,
  isPublished: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { error } = await supabase
    .from("certificates")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/certificates");
  revalidatePath(`/certificates/${id}`);
  revalidatePath("/");

  const rev = await triggerRevalidate(["certificates"]);
  return { ok: true, revalidateWarning: rev.ok ? undefined : rev.warning };
}

export async function reorderCertificate(
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const { supabase } = await requireOwnerClient();

  const { data: items, error } = await supabase
    .from("certificates")
    .select("id, sort_order, is_published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error || !items) {
    return { ok: false, error: error?.message ?? "Failed to load certificates." };
  }

  const updates = planItemReorder(items, id, direction);
  if (!updates || updates.length === 0) {
    return { ok: true };
  }

  const results = await Promise.all(
    updates.map((u) =>
      supabase.from("certificates").update({ sort_order: u.sort_order }).eq("id", u.id),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return { ok: false, error: failed.error.message };
  }

  const publishedById = new Map(items.map((c) => [c.id, c.is_published]));
  const touchedPublished = updates.some((u) => publishedById.get(u.id));

  revalidatePath("/certificates");

  let revalidateWarning: string | undefined;
  if (touchedPublished) {
    const rev = await triggerRevalidate(["certificates"]);
    if (!rev.ok) revalidateWarning = rev.warning;
  }

  return { ok: true, revalidateWarning };
}
