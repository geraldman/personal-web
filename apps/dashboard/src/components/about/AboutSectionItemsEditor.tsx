"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AboutSectionItemRow } from "@/lib/cms-types";
import {
  createAboutSectionItem,
  deleteAboutSectionItem,
  reorderAboutSectionItem,
  toggleAboutSectionItemPublished,
  updateAboutSectionItem,
} from "@/lib/actions/about";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Spinner } from "@/components/shared/Spinner";

interface AboutSectionItemsEditorProps {
  sectionId: string;
  items: AboutSectionItemRow[];
}

const INPUT_CLASS =
  "min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function AboutSectionItemsEditor({ sectionId, items }: AboutSectionItemsEditorProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<AboutSectionItemRow | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [period, setPeriod] = useState("");
  const [highlightsText, setHighlightsText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [sortOrder, setSortOrder] = useState(1);
  const [isPublished, setIsPublished] = useState(true);

  const [busyAction, setBusyAction] = useState<{ id: string; kind: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setTitle("");
    setSubtitle("");
    setPeriod("");
    setHighlightsText("");
    setLinkUrl("");
    setLinkLabel("");
    setSortOrder(items.length > 0 ? Math.max(...items.map((i) => i.sort_order)) + 1 : 1);
    setIsPublished(true);
    setShowForm(true);
  }

  function openEdit(item: AboutSectionItemRow) {
    setEditing(item);
    setTitle(item.title);
    setSubtitle(item.subtitle ?? "");
    setPeriod(item.period ?? "");
    setHighlightsText(item.highlights.join("\n"));
    setLinkUrl(item.link_url ?? "");
    setLinkLabel(item.link_label ?? "");
    setSortOrder(item.sort_order);
    setIsPublished(item.is_published);
    setShowForm(true);
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    setBusyAction({ id: "form", kind: "save" });
    setError(null);
    try {
      const highlights = highlightsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      const res = editing
        ? await updateAboutSectionItem({
            id: editing.id,
            section_id: sectionId,
            title,
            subtitle: subtitle || null,
            period: period || null,
            highlights,
            link_url: linkUrl || null,
            link_label: linkLabel || null,
            sort_order: sortOrder,
            is_published: isPublished,
          })
        : await createAboutSectionItem({
            section_id: sectionId,
            title,
            subtitle: subtitle || null,
            period: period || null,
            highlights,
            link_url: linkUrl || null,
            link_label: linkLabel || null,
            sort_order: sortOrder,
            is_published: isPublished,
          });

      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setShowForm(false);
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  }

  async function runAction(
    id: string,
    kind: string,
    fn: () => Promise<{ ok: boolean; error?: string; revalidateWarning?: string }>,
  ) {
    setBusyAction({ id, kind });
    setError(null);
    try {
      const res = await fn();
      if (!res.ok) {
        setError(res.error ?? "Action failed.");
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Section Items ({items.length})
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Entries displayed inside this timeline or card grid section.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="min-h-[40px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)]"
        >
          + Add Item
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSaveItem}
          className="space-y-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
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
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Subtitle / Organization
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Period
              </label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="e.g. 2026 - Present"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Link URL (Optional)
              </label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Link Label (Optional)
              </label>
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Highlights (one bullet per line)
            </label>
            <textarea
              rows={4}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[38px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyAction?.id === "form"}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-xs font-medium text-[var(--color-text-primary)] disabled:opacity-50"
            >
              {busyAction?.id === "form" && <Spinner size="xs" />}
              <span>{busyAction?.id === "form" ? "Saving..." : editing ? "Update Item" : "Create Item"}</span>
            </button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

      <div className="space-y-2">
        {items.map((item, idx) => {
          const busy = busyAction?.id === item.id;
          const actionKind = busy ? busyAction.kind : null;
          return (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3"
            >
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busy || idx === 0}
                    onClick={() =>
                      runAction(item.id, "up", () => reorderAboutSectionItem(item.id, sectionId, "up"))
                    }
                    className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    {actionKind === "up" ? <Spinner size="xs" /> : "↑"}
                  </button>
                  <button
                    type="button"
                    disabled={busy || idx === items.length - 1}
                    onClick={() =>
                      runAction(item.id, "down", () => reorderAboutSectionItem(item.id, sectionId, "down"))
                    }
                    className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    {actionKind === "down" ? <Spinner size="xs" /> : "↓"}
                  </button>
                </div>

                <div>
                  <p className="font-medium text-[var(--color-text-primary)]">{item.title}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {[item.subtitle, item.period].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(item.id, "toggle", () =>
                      toggleAboutSectionItemPublished(item.id, sectionId, !item.is_published),
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs disabled:opacity-50 ${
                    item.is_published
                      ? "border-[var(--color-success)] text-[var(--color-success)]"
                      : "border-[var(--color-warning)] text-[var(--color-warning)]"
                  }`}
                >
                  {actionKind === "toggle" && <Spinner size="xs" />}
                  <span>{item.is_published ? "Live" : "Draft"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(`Delete item "${item.title}"?`)) {
                      void runAction(item.id, "delete", () => deleteAboutSectionItem(item.id, sectionId));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:opacity-50"
                >
                  {actionKind === "delete" && <Spinner size="xs" />}
                  <span>Delete</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
