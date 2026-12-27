"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  CategoryRow,
  CertificateCategory,
  CertificateRow,
  CertificateStatus,
} from "@/lib/cms-types";
import {
  createCertificate,
  deleteCertificate,
  updateCertificate,
} from "@/lib/actions/certificates";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Select } from "@/components/shared/Select";
import { Spinner } from "@/components/shared/Spinner";

interface CertificateFormProps {
  mode: "create" | "edit";
  initialCertificate?: CertificateRow | null;
  categories: CategoryRow[];
  defaultSortOrder?: number;
}

const INPUT_CLASS =
  "min-h-[42px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function CertificateForm({
  mode,
  initialCertificate,
  categories,
  defaultSortOrder = 0,
}: CertificateFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [title, setTitle] = useState(initialCertificate?.title ?? "");
  const [id, setId] = useState(initialCertificate?.id ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [issuer, setIssuer] = useState(initialCertificate?.issuer ?? "");
  const [category, setCategory] = useState<CertificateCategory>(
    initialCertificate?.category ?? categories[0]?.slug ?? "",
  );
  const [status, setStatus] = useState<CertificateStatus>(
    (initialCertificate?.status as CertificateStatus) ?? "completed",
  );
  const [dateLabel, setDateLabel] = useState(initialCertificate?.date_label ?? "");
  const [summary, setSummary] = useState(initialCertificate?.summary ?? "");
  const [previewImage, setPreviewImage] = useState(initialCertificate?.preview_image ?? "");
  const [credentialUrl, setCredentialUrl] = useState(initialCertificate?.credential_url ?? "");
  const [sortOrder, setSortOrder] = useState(
    initialCertificate?.sort_order ?? defaultSortOrder,
  );
  const [isPublished, setIsPublished] = useState(initialCertificate?.is_published ?? false);

  const [submitting, setSubmitting] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const busy = submitting !== null;

  const categoryOptions = categories.map((c) => ({ value: c.slug, label: c.label }));
  if (
    initialCertificate?.category &&
    !categories.some((c) => c.slug === initialCertificate.category)
  ) {
    categoryOptions.push({
      value: initialCertificate.category,
      label: initialCertificate.category,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (categories.length === 0) {
      setError("Create a category on /certificates#categories before saving.");
      return;
    }
    setSubmitting("save");
    setError(null);
    setSavedMsg(null);
    try {
      const payload = {
        id,
        title,
        issuer,
        category,
        status,
        summary,
        date_label: dateLabel,
        preview_image: previewImage || null,
        credential_url: credentialUrl || null,
        sort_order: sortOrder,
        is_published: isPublished,
      };
      const res = isEdit
        ? await updateCertificate(payload)
        : await createCertificate(payload);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);

      if (!isEdit) {
        router.push(`/certificates/${res.data.id}`);
        router.refresh();
      } else {
        setSavedMsg("Certificate saved.");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save certificate.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleDelete() {
    if (!initialCertificate) return;
    if (!window.confirm(`Delete certificate "${initialCertificate.title}"?`)) return;
    setSubmitting("delete");
    setError(null);
    try {
      const res = await deleteCertificate(initialCertificate.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/certificates");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete certificate.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              if (!isEdit && !slugTouched) {
                setId(
                  next
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-+|-+$/g, ""),
                );
              }
            }}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Slug (id)
          </label>
          <input
            type="text"
            required
            readOnly={isEdit}
            value={id}
            onChange={(e) => {
              setSlugTouched(true);
              setId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
            }}
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Issuer
          </label>
          <input
            type="text"
            required
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="e.g. Issued by Cisco"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Date Label
          </label>
          <input
            type="text"
            required
            value={dateLabel}
            onChange={(e) => setDateLabel(e.target.value)}
            placeholder="e.g. 2025"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Category
            </label>
            <Link
              href="/certificates#categories"
              className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Manage →
            </Link>
          </div>
          <Select
            surface="surface"
            ariaLabel="Certificate category"
            value={category}
            onChange={(val) => setCategory(val as CertificateCategory)}
            disabled={categoryOptions.length === 0}
            placeholder="No categories available"
            options={categoryOptions}
          />
          {categories.length === 0 && (
            <p className="mt-1.5 text-xs text-[var(--color-warning)]">
              No certificate categories exist yet. Create a category on{" "}
              <Link
                href="/certificates#categories"
                className="underline hover:text-[var(--color-text-primary)]"
              >
                /certificates#categories
              </Link>{" "}
              first.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Status
          </label>
          <Select
            surface="surface"
            ariaLabel="Certificate status"
            value={status}
            onChange={(val) => setStatus(val as CertificateStatus)}
            options={[
              { value: "completed", label: "completed" },
              { value: "in-progress", label: "in-progress" },
              { value: "planned", label: "planned" },
            ]}
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          Summary
        </label>
        <textarea
          required
          rows={5}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
        />
      </div>

      <MediaUploader
        slot="certificate-image"
        entitySlug={id || "certificate"}
        value={previewImage}
        onChange={setPreviewImage}
        label="Certificate Preview Image (1600px WebP)"
      />

      <div>
        <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          Credential URL
        </label>
        <input
          type="text"
          value={credentialUrl}
          onChange={(e) => setCredentialUrl(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <div className="w-36">
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Sort Order
          </label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className={INPUT_CLASS}
          />
        </div>

        <label className="mt-5 flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
          />
          Published on live site
        </label>
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
        {isEdit ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-border)] px-4 text-sm text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:opacity-50"
          >
            {submitting === "delete" && <Spinner size="xs" />}
            <span>{submitting === "delete" ? "Deleting..." : "Delete Certificate"}</span>
          </button>
        ) : (
          <span />
        )}

        <button
          type="submit"
          disabled={busy || categories.length === 0}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-5 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {submitting === "save" && <Spinner size="xs" />}
          <span>{submitting === "save" ? "Saving..." : isEdit ? "Save Changes" : "Create Certificate"}</span>
        </button>
      </div>
    </form>
  );
}
