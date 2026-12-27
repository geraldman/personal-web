"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BUILTIN_SKILL_ICONS,
  resolveDashboardIconColor,
} from "@/lib/builtin-icons";
import type { SkillCategorySlug, SkillRow } from "@/lib/cms-types";
import {
  SKILL_CATEGORY_OPTIONS,
  getSkillCategoryLabel,
  isSkillCategory,
} from "@/lib/skill-categories";
import {
  deleteSkill,
  reorderSkill,
  toggleSkillMarquee,
  toggleSkillPublished,
} from "@/lib/actions/skills";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Spinner } from "@/components/shared/Spinner";
import { SkillModal } from "@/components/skills/SkillModal";

interface SkillsManagerProps {
  skills: SkillRow[];
  projectCounts: Record<string, number>;
}

function SkillPreview({ skill }: { skill: SkillRow }) {
  if (skill.icon_kind === "uploaded") {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- supports SVG and Storage WebP logos */
      <img
        src={skill.icon_ref}
        alt={skill.label}
        className="h-6 w-6 object-contain"
      />
    );
  }

  if (skill.icon_kind === "badge") {
    return (
      <span className="rounded border border-[var(--color-border)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--color-text-secondary)]">
        {skill.icon_ref}
      </span>
    );
  }

  const Icon = BUILTIN_SKILL_ICONS[skill.icon_ref];
  if (!Icon) {
    return <span className="font-mono text-xs text-[var(--color-text-muted)]">?</span>;
  }

  return <Icon size={20} style={{ color: resolveDashboardIconColor(skill.color) }} />;
}

export function SkillsManager({ skills, projectCounts }: SkillsManagerProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillRow | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<{ key: string; kind: string } | null>(null);
  const [activeCategory, setActiveCategory] = useState<"all" | SkillCategorySlug>("all");

  const nextSortOrder =
    skills.length > 0 ? Math.max(...skills.map((s) => s.sort_order)) + 1 : 1;

  const categoryCounts: Record<string, number> = {};
  for (const skill of skills) {
    const slug = isSkillCategory(skill.category) ? skill.category : "other";
    categoryCounts[slug] = (categoryCounts[slug] ?? 0) + 1;
  }

  const isFiltered = activeCategory !== "all";
  const filteredSkills = isFiltered
    ? skills.filter((skill) => {
        const slug = isSkillCategory(skill.category) ? skill.category : "other";
        return slug === activeCategory;
      })
    : skills;

  async function handleAction(
    key: string,
    kind: string,
    fn: () => Promise<{ ok: boolean; error?: string; revalidateWarning?: string }>,
  ) {
    setBusyAction({ key, kind });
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
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-4">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Tech Stack & Logos ({skills.length})
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Manage icons, domain categories, and visibility for the Core Stack cluster and project stacks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingSkill(null);
            setModalOpen(true);
          }}
          className="min-h-[42px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]"
        >
          + Add Skill
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Filter skills by domain category"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === "all"}
          onClick={() => setActiveCategory("all")}
          className={`min-h-[36px] rounded-full border px-3 text-xs tabular-nums transition-colors ${
            activeCategory === "all"
              ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
              : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]"
          }`}
        >
          All ({skills.length})
        </button>
        {SKILL_CATEGORY_OPTIONS.map((option) => {
          const count = categoryCounts[option.value] ?? 0;
          const selected = activeCategory === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveCategory(option.value)}
              className={`min-h-[36px] rounded-full border px-3 text-xs tabular-nums transition-colors ${
                selected
                  ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                  : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]"
              }`}
            >
              {option.label} ({count})
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-md border border-[var(--color-danger)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-danger)]">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] font-mono text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
              <th className="p-3">Order</th>
              <th className="p-3">Icon</th>
              <th className="p-3">Key</th>
              <th className="p-3">Label</th>
              <th className="p-3">Category</th>
              <th className="p-3">Kind</th>
              <th className="p-3">Projects</th>
              <th className="p-3">Core Stack</th>
              <th className="p-3">State</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredSkills.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="p-6 text-center text-sm text-[var(--color-text-muted)]"
                >
                  No skills in this category yet.
                </td>
              </tr>
            ) : (
              filteredSkills.map((skill, idx) => {
                const count = projectCounts[skill.key] ?? 0;
                const busy = busyAction?.key === skill.key;
                const actionKind = busy ? busyAction.kind : null;

                return (
                  <tr
                    key={skill.key}
                    className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-hover)]"
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy || isFiltered || idx === 0}
                          onClick={() => handleAction(skill.key, "up", () => reorderSkill(skill.key, "up"))}
                          className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                          aria-label={`Move ${skill.label} up`}
                        >
                          {actionKind === "up" ? <Spinner size="xs" /> : "↑"}
                        </button>
                        <button
                          type="button"
                          disabled={busy || isFiltered || idx === filteredSkills.length - 1}
                          onClick={() => handleAction(skill.key, "down", () => reorderSkill(skill.key, "down"))}
                          className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                          aria-label={`Move ${skill.label} down`}
                        >
                          {actionKind === "down" ? <Spinner size="xs" /> : "↓"}
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-bg)]">
                        <SkillPreview skill={skill} />
                      </div>
                    </td>
                    <td className="p-3 font-mono text-xs text-[var(--color-text-secondary)]">
                      {skill.key}
                    </td>
                    <td className="p-3 font-medium text-[var(--color-text-primary)]">
                      {skill.label}
                    </td>
                    <td className="p-3 text-xs text-[var(--color-text-secondary)]">
                      {getSkillCategoryLabel(skill.category)}
                    </td>
                    <td className="p-3 font-mono text-xs text-[var(--color-text-muted)]">
                      {skill.icon_kind}
                    </td>
                    <td className="p-3 font-mono text-xs tabular-nums text-[var(--color-text-secondary)]">
                      {count}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleAction(skill.key, "marquee", () =>
                            toggleSkillMarquee(skill.key, !skill.show_in_marquee),
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs disabled:opacity-50 ${
                          skill.show_in_marquee
                            ? "border-[var(--color-border-hover)] text-[var(--color-text-primary)]"
                            : "border-[var(--color-border)] text-[var(--color-text-muted)]"
                        }`}
                      >
                        {actionKind === "marquee" && <Spinner size="xs" />}
                        <span>{skill.show_in_marquee ? "Visible" : "Hidden"}</span>
                      </button>
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleAction(skill.key, "toggle", () =>
                            toggleSkillPublished(skill.key, !skill.is_published),
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs disabled:opacity-50 ${
                          skill.is_published
                            ? "border-[var(--color-success)] text-[var(--color-success)]"
                            : "border-[var(--color-warning)] text-[var(--color-warning)]"
                        }`}
                      >
                        {actionKind === "toggle" && <Spinner size="xs" />}
                        <span>{skill.is_published ? "Live" : "Draft"}</span>
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSkill(skill);
                            setModalOpen(true);
                          }}
                          className="rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm(`Delete skill "${skill.label}"?`)) {
                              void handleAction(skill.key, "delete", () => deleteSkill(skill.key));
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:opacity-50"
                        >
                          {actionKind === "delete" && <Spinner size="xs" />}
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <SkillModal
        key={editingSkill?.key ?? `new-${modalOpen}`}
        open={modalOpen}
        initialSkill={editingSkill}
        defaultSortOrder={nextSortOrder}
        onClose={() => setModalOpen(false)}
        onSaved={(_skill, w) => {
          if (w) setWarning(w);
          router.refresh();
        }}
      />
    </div>
  );
}
