"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AboutLayoutType, AboutSectionRow } from "@/lib/cms-types";
import {
  createAboutSection,
  deleteAboutSection,
  reorderAboutSection,
  toggleAboutSectionPublished,
} from "@/lib/actions/about";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Select } from "@/components/shared/Select";

interface AboutSectionsListProps {
  sections: AboutSectionRow[];
  itemCounts: Record<string, number>;
}

export function AboutSectionsList({ sections, itemCounts }: AboutSectionsListProps) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [eyebrow, setEyebrow] = useState("");
  const [description, setDescription] = useState("");
  const [layoutType, setLayoutType] = useState<AboutLayoutType>("cards");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create");
    setError(null);
    try {
      const res = await createAboutSection({
        slug,
        eyebrow_label: eyebrow,
        title,
        description: description || null,
        layout_type: layoutType,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(`/about/sections/${res.data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create section.");
    } finally {
      setBusyId(null);
    }
  }

  async function runAction(
    id: string,
    fn: () => Promise<{ ok: boolean; error?: string; revalidateWarning?: string }>,
  ) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fn();
      if (!res.ok) {
        setError(res.error ?? "Action failed.");
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            /about Sections ({sections.length})
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Structured timeline, card grid, or narrative markdown sections rendered on /about.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="min-h-[40px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)]"
        >
          {showAdd ? "Cancel" : "+ Add Section"}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Section Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (!slugTouched) {
                    setSlug(
                      next
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, ""),
                    );
                  }
                }}
                className="min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Slug
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
                className="min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 font-mono text-xs text-[var(--color-text-primary)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Eyebrow Label
              </label>
              <input
                type="text"
                required
                value={eyebrow}
                onChange={(e) => setEyebrow(e.target.value)}
                placeholder="e.g. publications"
                className="min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Template Layout
              </label>
              <Select
                surface="surface"
                ariaLabel="Template layout"
                value={layoutType}
                onChange={(val) => setLayoutType(val as AboutLayoutType)}
                options={[
                  { value: "timeline", label: "Timeline" },
                  { value: "cards", label: "Card / Bullet List" },
                  { value: "markdown", label: "Markdown Block" },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyId === "create"}
              className="min-h-[40px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
            >
              {busyId === "create" ? "Creating..." : "Create Draft Section"}
            </button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

      <div className="space-y-2">
        {sections.map((section, idx) => {
          const busy = busyId === section.id;
          return (
            <div
              key={section.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3"
            >
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busy || idx === 0}
                    onClick={() => runAction(section.id, () => reorderAboutSection(section.id, "up"))}
                    className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={busy || idx === sections.length - 1}
                    onClick={() => runAction(section.id, () => reorderAboutSection(section.id, "down"))}
                    className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    ↓
                  </button>
                </div>

                <div>
                  <Link
                    href={`/about/sections/${section.id}`}
                    className="font-medium text-[var(--color-text-primary)] hover:underline"
                  >
                    {section.title}
                  </Link>
                  <p className="font-mono text-xs text-[var(--color-text-muted)]">
                    {section.layout_type} ·{" "}
                    {section.layout_type === "markdown"
                      ? "markdown body"
                      : `${itemCounts[section.id] ?? 0} items`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(section.id, () =>
                      toggleAboutSectionPublished(section.id, !section.is_published),
                    )
                  }
                  className={`rounded-full border px-2.5 py-0.5 text-xs ${
                    section.is_published
                      ? "border-[var(--color-success)] text-[var(--color-success)]"
                      : "border-[var(--color-warning)] text-[var(--color-warning)]"
                  }`}
                >
                  {section.is_published ? "Live" : "Draft"}
                </button>

                <Link
                  href={`/about/sections/${section.id}`}
                  className="rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]"
                >
                  Edit
                </Link>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(`Delete section "${section.title}" and all its items?`)) {
                      void runAction(section.id, () => deleteAboutSection(section.id));
                    }
                  }}
                  className="rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)]"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
