"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AboutLayoutType, AboutSectionRow } from "@/lib/cms-types";
import { deleteAboutSection, updateAboutSection } from "@/lib/actions/about";
import { MarkdownEditor } from "@/components/shared/MarkdownEditor";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Select } from "@/components/shared/Select";
import { Spinner } from "@/components/shared/Spinner";

const INPUT_CLASS =
  "min-h-[42px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function AboutSectionEditor({ section }: { section: AboutSectionRow }) {
  const router = useRouter();
  const [eyebrow, setEyebrow] = useState(section.eyebrow_label);
  const [title, setTitle] = useState(section.title);
  const [description, setDescription] = useState(section.description ?? "");
  const [layoutType, setLayoutType] = useState<AboutLayoutType>(
    section.layout_type as AboutLayoutType,
  );
  const [bodyMarkdown, setBodyMarkdown] = useState(section.body_markdown ?? "");
  const [sortOrder, setSortOrder] = useState(section.sort_order);
  const [isPublished, setIsPublished] = useState(section.is_published);

  const [submitting, setSubmitting] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const busy = submitting !== null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting("save");
    setError(null);
    setSavedMsg(null);
    try {
      const res = await updateAboutSection({
        id: section.id,
        eyebrow_label: eyebrow,
        title,
        description: description || null,
        layout_type: layoutType,
        body_markdown: layoutType === "markdown" ? bodyMarkdown : null,
        sort_order: sortOrder,
        is_published: isPublished,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("Section saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save section.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete section "${section.title}"?`)) return;
    setSubmitting("delete");
    setError(null);
    try {
      const res = await deleteAboutSection(section.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/about");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete section.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
    >
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Eyebrow Label
          </label>
          <input
            type="text"
            required
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Layout Type
          </label>
          <Select
            surface="bg"
            ariaLabel="Layout type"
            value={layoutType}
            onChange={(val) => setLayoutType(val as AboutLayoutType)}
            options={[
              { value: "timeline", label: "timeline" },
              { value: "cards", label: "cards" },
              { value: "markdown", label: "markdown" },
            ]}
          />
        </div>
        <div>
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
      </div>

      <div>
        <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          Description
        </label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
        />
      </div>

      {layoutType === "markdown" && (
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Markdown Body
          </label>
          <MarkdownEditor value={bodyMarkdown} onChange={setBodyMarkdown} rows={10} />
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
        <input
          type="checkbox"
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
        />
        Published on /about
      </label>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}

      <div className="flex justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-[var(--color-border)] px-4 text-sm text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:opacity-50"
        >
          {submitting === "delete" && <Spinner size="xs" />}
          <span>{submitting === "delete" ? "Deleting..." : "Delete Section"}</span>
        </button>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-5 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {submitting === "save" && <Spinner size="xs" />}
          <span>{submitting === "save" ? "Saving..." : "Save Section"}</span>
        </button>
      </div>
    </form>
  );
}
