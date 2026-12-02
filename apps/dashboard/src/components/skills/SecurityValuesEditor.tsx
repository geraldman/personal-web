"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateSecurityValues } from "@/lib/actions/skills";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";

export function SecurityValuesEditor({ initialValues }: { initialValues: string[] }) {
  const router = useRouter();
  const [values, setValues] = useState<string[]>(initialValues);
  const [newItem, setNewItem] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= values.length) return;
    const next = [...values];
    [next[index], next[target]] = [next[target], next[index]];
    setValues(next);
  }

  function addItem() {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    setValues((prev) => [...prev, trimmed]);
    setNewItem("");
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const res = await updateSecurityValues(values);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("Security values saved.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          Security Values (Skills Sidebar Bullets)
        </h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          Displayed in the Principles aside next to The Architecture marquee.
        </p>
      </div>

      <div className="space-y-2">
        {values.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              onChange={(e) => {
                const next = [...values];
                next[idx] = e.target.value;
                setValues(next);
              }}
              className="min-h-[40px] flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
            />
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => move(idx, -1)}
              className="min-h-[40px] rounded border border-[var(--color-border)] px-2.5 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={idx === values.length - 1}
              onClick={() => move(idx, 1)}
              className="min-h-[40px] rounded border border-[var(--color-border)] px-2.5 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => setValues((prev) => prev.filter((_, i) => i !== idx))}
              className="min-h-[40px] rounded border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)]"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add a security principle..."
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
          className="min-h-[40px] flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
        />
        <button
          type="button"
          onClick={addItem}
          className="min-h-[40px] rounded-md border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]"
        >
          + Add Value
        </button>
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="min-h-[42px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Security Values"}
        </button>
      </div>
    </section>
  );
}
