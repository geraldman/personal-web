"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ProjectRow } from "@/lib/cms-types";
import { saveFeaturedProjects } from "@/lib/actions/projects";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";

export function FeaturedPanel({ projects }: { projects: ProjectRow[] }) {
  const router = useRouter();
  const publishedProjects = projects.filter((p) => p.is_published);

  const initialSlots: [string, string, string] = [
    publishedProjects.find((p) => p.featured && p.featured_order === 1)?.id ?? "",
    publishedProjects.find((p) => p.featured && p.featured_order === 2)?.id ?? "",
    publishedProjects.find((p) => p.featured && p.featured_order === 3)?.id ?? "",
  ];

  const [slots, setSlots] = useState<[string, string, string]>(initialSlots);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const res = await saveFeaturedProjects([
        slots[0] || null,
        slots[1] || null,
        slots[2] || null,
      ]);

      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("Featured Top-3 saved.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            Selected Builds & Security Work (Homepage Top 3)
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Only published projects are eligible. Saving swaps slots safely without unique index collisions.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="min-h-[40px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Featured"}
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div key={idx}>
            <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Slot {idx + 1}
            </label>
            <select
              value={slots[idx]}
              onChange={(e) => {
                const next: [string, string, string] = [...slots] as [string, string, string];
                next[idx] = e.target.value;
                setSlots(next);
              }}
              className="min-h-[42px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
            >
              <option value="">— Empty slot —</option>
              {publishedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.category})
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}
    </section>
  );
}
