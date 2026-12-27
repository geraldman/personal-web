"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CategoryRow, ProjectRow } from "@/lib/cms-types";
import { buildCategoryLabelMap, getCategoryLabel } from "@/lib/categories";
import { saveFeaturedProjects } from "@/lib/actions/projects";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Select } from "@/components/shared/Select";
import { Spinner } from "@/components/shared/Spinner";

type FeaturedSlotValues = [string, string, string, string, string, string];

function computeSlots(publishedProjects: ProjectRow[]): FeaturedSlotValues {
  return [
    publishedProjects.find((p) => p.featured && p.featured_order === 1)?.id ?? "",
    publishedProjects.find((p) => p.featured && p.featured_order === 2)?.id ?? "",
    publishedProjects.find((p) => p.featured && p.featured_order === 3)?.id ?? "",
    publishedProjects.find((p) => p.featured && p.featured_order === 4)?.id ?? "",
    publishedProjects.find((p) => p.featured && p.featured_order === 5)?.id ?? "",
    publishedProjects.find((p) => p.featured && p.featured_order === 6)?.id ?? "",
  ];
}

export function FeaturedPanel({
  projects,
  categories,
}: {
  projects: ProjectRow[];
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const categoryLabels = buildCategoryLabelMap(categories);
  const publishedProjects = projects.filter((p) => p.is_published);
  const projectsKey = publishedProjects
    .map((p) => `${p.id}:${p.featured ? 1 : 0}:${p.featured_order ?? ""}`)
    .join("|");

  const [prevProjectsKey, setPrevProjectsKey] = useState(projectsKey);
  const [slots, setSlots] = useState<FeaturedSlotValues>(() =>
    computeSlots(publishedProjects),
  );
  if (projectsKey !== prevProjectsKey) {
    setPrevProjectsKey(projectsKey);
    setSlots(computeSlots(publishedProjects));
  }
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
        slots[3] || null,
        slots[4] || null,
        slots[5] || null,
      ]);

      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setSavedMsg("Featured Top-6 saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save featured projects.");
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
            Selected Builds (Homepage Top 6)
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Only published projects are eligible. Saving swaps slots safely without unique index collisions.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {saving && <Spinner size="xs" />}
          <span>{saving ? "Saving..." : "Save Featured"}</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <div key={idx}>
            <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Slot {idx + 1}
            </label>
            <Select
              surface="bg"
              ariaLabel={`Featured slot ${idx + 1}`}
              value={slots[idx]}
              onChange={(val) => {
                const next = [...slots] as FeaturedSlotValues;
                next[idx] = val;
                setSlots(next);
              }}
              options={[
                { value: "", label: "— Empty slot —" },
                ...publishedProjects.map((p) => ({
                  value: p.id,
                  label: `${p.title} (${getCategoryLabel(categoryLabels, p.category)})`,
                })),
              ]}
            />
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}
    </section>
  );
}
