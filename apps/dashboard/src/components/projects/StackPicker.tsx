"use client";

import { useState } from "react";
import {
  BUILTIN_SKILL_ICONS,
  resolveDashboardIconColor,
} from "@/lib/builtin-icons";
import type { SkillRow } from "@/lib/cms-types";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { SkillModal } from "@/components/skills/SkillModal";

interface StackPickerProps {
  allSkills: SkillRow[];
  selectedKeys: string[];
  onChange: (keys: string[]) => void;
}

function MiniSkillIcon({ skill }: { skill: SkillRow }) {
  if (skill.icon_kind === "uploaded") {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- supports uploaded SVGs and Storage WebPs */
      <img src={skill.icon_ref} alt={skill.label} className="h-4 w-4 object-contain" />
    );
  }
  if (skill.icon_kind === "badge") {
    return (
      <span className="font-mono text-[9px] uppercase text-[var(--color-text-secondary)]">
        {skill.icon_ref}
      </span>
    );
  }
  const Icon = BUILTIN_SKILL_ICONS[skill.icon_ref];
  if (!Icon) return null;
  return <Icon size={14} style={{ color: resolveDashboardIconColor(skill.color) }} />;
}

export function StackPicker({ allSkills, selectedKeys, onChange }: StackPickerProps) {
  const [skills, setSkills] = useState<SkillRow[]>(allSkills);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  const skillByKey = new Map(skills.map((s) => [s.key, s]));
  const selectedSet = new Set(selectedKeys);

  const filtered = skills.filter((s) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return s.label.toLowerCase().includes(q) || s.key.toLowerCase().includes(q);
  });

  function toggleKey(key: string) {
    if (selectedSet.has(key)) {
      onChange(selectedKeys.filter((k) => k !== key));
    } else {
      onChange([...selectedKeys, key]);
    }
  }

  function moveSelected(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= selectedKeys.length) return;
    const next = [...selectedKeys];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-text-secondary)]">
            Tech Stack ({selectedKeys.length} selected)
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Backed by project_skills join table.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[38px] rounded-md border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)]"
        >
          + Quick Add Skill
        </button>
      </div>

      {selectedKeys.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedKeys.map((key, idx) => {
            const skill = skillByKey.get(key);
            return (
              <div
                key={key}
                className="inline-flex items-stretch overflow-hidden rounded-md border border-[var(--color-border-hover)] bg-[var(--color-bg)]"
              >
                <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-[var(--color-text-primary)]">
                  {skill && <MiniSkillIcon skill={skill} />}
                  <span>{skill?.label ?? key}</span>
                </div>

                <div className="flex items-center border-l border-[var(--color-border)] bg-[var(--color-surface)]">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSelected(idx, -1)}
                    className="flex h-7 w-7 items-center justify-center text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] disabled:pointer-events-none disabled:opacity-25"
                    aria-label={`Move ${key} left`}
                    title="Move left"
                  >
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3 w-3">
                      <path
                        d="M10 3.5L5.5 8l4.5 4.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  <button
                    type="button"
                    disabled={idx === selectedKeys.length - 1}
                    onClick={() => moveSelected(idx, 1)}
                    className="flex h-7 w-7 items-center justify-center border-l border-[var(--color-border)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] disabled:pointer-events-none disabled:opacity-25"
                    aria-label={`Move ${key} right`}
                    title="Move right"
                  >
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3 w-3">
                      <path
                        d="M6 3.5L10.5 8 6 12.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleKey(key)}
                    className="flex h-7 w-7 items-center justify-center border-l border-[var(--color-border)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-danger)]"
                    aria-label={`Remove ${key}`}
                    title="Remove"
                  >
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3 w-3">
                      <path
                        d="M4.5 4.5l7 7m0-7l-7 7"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter skills..."
        className="min-h-[38px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
      />

      <div className="overlay-scrollbar grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
        {filtered.map((skill) => {
          const checked = selectedSet.has(skill.key);
          return (
            <button
              key={skill.key}
              type="button"
              onClick={() => toggleKey(skill.key)}
              className={`flex min-h-[36px] items-center gap-2 rounded border px-2.5 text-left text-xs transition-colors ${
                checked
                  ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                  : "border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]"
              }`}
            >
              <MiniSkillIcon skill={skill} />
              <span className="truncate">{skill.label}</span>
            </button>
          );
        })}
      </div>

      <SkillModal
        key={`quick-${modalOpen}`}
        open={modalOpen}
        defaultSortOrder={skills.length + 1}
        onClose={() => setModalOpen(false)}
        onSaved={(newSkill, w) => {
          if (w) setWarning(w);
          setSkills((prev) => {
            const exists = prev.some((s) => s.key === newSkill.key);
            return exists
              ? prev.map((s) => (s.key === newSkill.key ? newSkill : s))
              : [...prev, newSkill];
          });
          if (!selectedSet.has(newSkill.key)) {
            onChange([...selectedKeys, newSkill.key]);
          }
        }}
      />
    </div>
  );
}
