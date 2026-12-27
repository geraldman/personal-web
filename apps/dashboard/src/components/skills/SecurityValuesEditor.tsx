"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateSecurityValues } from "@/lib/actions/skills";
import {
  normalizeSecurityValues,
  parsePrinciple,
  serializePrinciple,
  type PrincipleDraft,
} from "@/lib/security-values";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Spinner } from "@/components/shared/Spinner";

const INPUT_CLASS =
  "min-h-[44px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus-visible:border-[var(--color-border-hover)]";

export function SecurityValuesEditor({ initialValues }: { initialValues: string[] }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<PrincipleDraft[]>(() =>
    initialValues.map(parsePrinciple),
  );
  const [newTitle, setNewTitle] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= drafts.length) return;
    const next = [...drafts];
    [next[index], next[target]] = [next[target], next[index]];
    setDrafts(next);
  }

  function updateDraft(index: number, patch: Partial<PrincipleDraft>) {
    setDrafts((prev) =>
      prev.map((draft, i) => (i === index ? { ...draft, ...patch } : draft)),
    );
  }

  function addItem() {
    const title = newTitle.trim();
    const detail = newDetail.trim();
    if (!title && !detail) return;
    setDrafts((prev) => [...prev, { title, detail }]);
    setNewTitle("");
    setNewDetail("");
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const serialized = normalizeSecurityValues(drafts.map(serializePrinciple));
      const res = await updateSecurityValues(serialized);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDrafts(serialized.map(parsePrinciple));
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("Engineering principles saved.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save engineering principles.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          Engineering Principles (Home About Bento)
        </h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          Displayed as stacked cards beside your Home About intro (4 principles fill the
          50/50 Bento column cleanly).
        </p>
      </div>

      <div className="space-y-2.5">
        {drafts.map((draft, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-2.5 sm:flex-row sm:items-end"
          >
            <div className="grid flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div>
                <label
                  htmlFor={`principle-title-${idx}`}
                  className="mb-1 block text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]"
                >
                  Title
                </label>
                <input
                  id={`principle-title-${idx}`}
                  type="text"
                  value={draft.title}
                  placeholder="Secure by default"
                  onChange={(e) => updateDraft(idx, { title: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor={`principle-detail-${idx}`}
                  className="mb-1 block text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]"
                >
                  Description
                </label>
                <input
                  id={`principle-detail-${idx}`}
                  type="text"
                  value={draft.detail}
                  placeholder="enforce least privilege and safe defaults"
                  onChange={(e) => updateDraft(idx, { detail: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label={`Move principle ${idx + 1} up`}
                disabled={idx === 0}
                onClick={() => move(idx, -1)}
                className="min-h-[44px] min-w-[44px] rounded border border-[var(--color-border)] px-2.5 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] disabled:opacity-30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Move principle ${idx + 1} down`}
                disabled={idx === drafts.length - 1}
                onClick={() => move(idx, 1)}
                className="min-h-[44px] min-w-[44px] rounded border border-[var(--color-border)] px-2.5 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] disabled:opacity-30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                className="min-h-[44px] rounded border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-4 sm:flex-row sm:items-end">
        <div className="grid flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>
            <label
              htmlFor="new-principle-title"
              className="mb-1 block text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]"
            >
              New Title
            </label>
            <input
              id="new-principle-title"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Secure by default"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addItem();
                }
              }}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label
              htmlFor="new-principle-detail"
              className="mb-1 block text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]"
            >
              New Description
            </label>
            <input
              id="new-principle-detail"
              type="text"
              value={newDetail}
              onChange={(e) => setNewDetail(e.target.value)}
              placeholder="enforce least privilege and safe defaults"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addItem();
                }
              }}
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="min-h-[44px] shrink-0 rounded-md border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
        >
          + Add Principle
        </button>
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-border-hover)]"
        >
          {saving && <Spinner size="xs" />}
          <span>{saving ? "Saving…" : "Save Principles"}</span>
        </button>
      </div>
    </section>
  );
}
