"use client";

import { useState } from "react";
import {
  BUILTIN_SKILL_ICONS,
  BUILTIN_SKILL_ICON_NAMES,
  resolveDashboardIconColor,
} from "@/lib/builtin-icons";
import type { SkillCategorySlug, SkillIconKind, SkillRow } from "@/lib/cms-types";
import {
  SKILL_CATEGORY_OPTIONS,
  isSkillCategory,
  resolveDefaultSkillCategory,
} from "@/lib/skill-categories";
import { upsertSkill } from "@/lib/actions/skills";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { Select } from "@/components/shared/Select";
import { Spinner } from "@/components/shared/Spinner";

interface SkillModalProps {
  open: boolean;
  initialSkill?: SkillRow | null;
  defaultSortOrder?: number;
  onClose: () => void;
  onSaved: (skill: SkillRow, warning?: string) => void;
}

const INPUT_CLASS =
  "min-h-[42px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function SkillModal({
  open,
  initialSkill,
  defaultSortOrder = 0,
  onClose,
  onSaved,
}: SkillModalProps) {
  const isEdit = Boolean(initialSkill);

  const [key, setKey] = useState(initialSkill?.key ?? "");
  const [keyTouched, setKeyTouched] = useState(isEdit);
  const [label, setLabel] = useState(initialSkill?.label ?? "");
  const [category, setCategory] = useState<SkillCategorySlug>(
    isSkillCategory(initialSkill?.category)
      ? initialSkill.category
      : resolveDefaultSkillCategory(initialSkill?.key ?? ""),
  );
  const [categoryTouched, setCategoryTouched] = useState(isEdit);
  const [iconKind, setIconKind] = useState<SkillIconKind>(
    (initialSkill?.icon_kind as SkillIconKind) ?? "builtin",
  );
  const [iconRef, setIconRef] = useState(
    initialSkill?.icon_ref ?? BUILTIN_SKILL_ICON_NAMES[0] ?? "SiTypescript",
  );
  const [color, setColor] = useState(initialSkill?.color ?? "var(--color-accent)");
  const [showInMarquee, setShowInMarquee] = useState(
    initialSkill?.show_in_marquee ?? true,
  );
  const [sortOrder, setSortOrder] = useState(
    initialSkill?.sort_order ?? defaultSortOrder,
  );
  const [isPublished, setIsPublished] = useState(initialSkill?.is_published ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleKindChange(nextKind: SkillIconKind) {
    setIconKind(nextKind);
    if (nextKind === "builtin" && !BUILTIN_SKILL_ICONS[iconRef]) {
      setIconRef(BUILTIN_SKILL_ICON_NAMES[0] ?? "SiTypescript");
    } else if (nextKind === "badge" && (iconRef.startsWith("/") || iconRef.startsWith("http") || BUILTIN_SKILL_ICONS[iconRef])) {
      setIconRef(label.slice(0, 4).toUpperCase() || "TECH");
    } else if (
      nextKind === "uploaded" &&
      !iconRef.startsWith("https://") &&
      !iconRef.startsWith("/")
    ) {
      setIconRef("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await upsertSkill({
        mode: isEdit ? "edit" : "create",
        key,
        label,
        category,
        icon_kind: iconKind,
        icon_ref: iconRef,
        color,
        show_in_marquee: showInMarquee,
        sort_order: sortOrder,
        is_published: isPublished,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onSaved(res.data, res.revalidateWarning);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save skill.");
    } finally {
      setSaving(false);
    }
  }

  const BuiltinPreview = BUILTIN_SKILL_ICONS[iconRef];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            {isEdit ? `Edit Skill: ${initialSkill?.label}` : "Add Skill / Tech Logo"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded px-2 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Key (slug)
              </label>
              <input
                type="text"
                required
                readOnly={isEdit}
                value={key}
                onChange={(e) => {
                  const nextKey = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                  setKeyTouched(true);
                  setKey(nextKey);
                  if (!isEdit && !categoryTouched) {
                    setCategory(resolveDefaultSkillCategory(nextKey));
                  }
                }}
                placeholder="e.g. rust"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Label
              </label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => {
                  const next = e.target.value;
                  setLabel(next);
                  if (!isEdit && !keyTouched) {
                    const nextKey = next
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-+|-+$/g, "");
                    setKey(nextKey);
                    if (!categoryTouched) {
                      setCategory(resolveDefaultSkillCategory(nextKey));
                    }
                  }
                }}
                placeholder="e.g. Rust"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Domain Category
            </label>
            <Select
              surface="bg"
              ariaLabel="Skill domain category"
              value={category}
              onChange={(val) => {
                setCategoryTouched(true);
                if (isSkillCategory(val)) {
                  setCategory(val);
                }
              }}
              options={[...SKILL_CATEGORY_OPTIONS]}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Icon Kind
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["builtin", "uploaded", "badge"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => handleKindChange(kind)}
                  className={`min-h-[40px] rounded-md border text-xs font-medium capitalize ${
                    iconKind === kind
                      ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)]"
                  }`}
                >
                  {kind}
                </button>
              ))}
            </div>
          </div>

          {iconKind === "builtin" && (
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Built-in Icon
              </label>
              <div className="flex items-center gap-3">
                <Select
                  surface="bg"
                  ariaLabel="Built-in skill icon"
                  className="flex-1"
                  value={iconRef}
                  onChange={setIconRef}
                  options={BUILTIN_SKILL_ICON_NAMES.map((name) => {
                    const Icon = BUILTIN_SKILL_ICONS[name];
                    return {
                      value: name,
                      label: name,
                      icon: Icon ? (
                        <Icon
                          size={15}
                          style={{ color: resolveDashboardIconColor(color) }}
                        />
                      ) : undefined,
                    };
                  })}
                />
                {BuiltinPreview && (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-bg)]">
                    <BuiltinPreview
                      size={20}
                      style={{ color: resolveDashboardIconColor(color) }}
                    />
                  </span>
                )}
              </div>
            </div>
          )}

          {iconKind === "uploaded" && (
            <MediaUploader
              slot="skill-logo"
              entitySlug={key || "skill"}
              value={iconRef}
              onChange={setIconRef}
              label="Logo File (SVG <= 512 KB, or PNG/JPG -> 128px WebP)"
            />
          )}

          {iconKind === "badge" && (
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Badge Text
              </label>
              <input
                type="text"
                required
                value={iconRef}
                onChange={(e) => setIconRef(e.target.value)}
                placeholder="e.g. WZ"
                className={INPUT_CLASS}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Color (hex or CSS var)
              </label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="var(--color-accent) or #38bdf8"
                className={`${INPUT_CLASS} font-mono text-xs`}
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

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
              <input
                type="checkbox"
                checked={showInMarquee}
                onChange={(e) => setShowInMarquee(e.target.checked)}
              />
              Show in homepage Core Stack
            </label>

            <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published
            </label>
          </div>

          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-md border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
            >
              {saving && <Spinner size="xs" />}
              <span>{saving ? "Saving..." : "Save Skill"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
