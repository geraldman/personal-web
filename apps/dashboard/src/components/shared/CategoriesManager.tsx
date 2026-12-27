"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { CategoryRow, CategoryScope } from "@/lib/cms-types";
import {
  createCategory,
  deleteCategory,
  reorderCategory,
  updateCategory,
} from "@/lib/actions/categories";
import { slugifyCategoryLabel } from "@/lib/categories";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Spinner } from "@/components/shared/Spinner";

interface CategoriesManagerProps {
  scope: CategoryScope;
  categories: CategoryRow[];
  usageCounts: Record<string, number>;
}

export function CategoriesManager({
  scope,
  categories,
  usageCounts,
}: CategoriesManagerProps) {
  const router = useRouter();
  const entityNoun = scope === "project" ? "project" : "certificate";

  const [expanded, setExpanded] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    function syncHash() {
      if (window.location.hash === "#categories") {
        setExpanded(true);
      }
    }

    const frameId = window.requestAnimationFrame(syncHash);
    window.addEventListener("hashchange", syncHash);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("hashchange", syncHash);
    };
  }, []);

  function startRename(category: CategoryRow) {
    setEditingSlug(category.slug);
    setEditingLabel(category.label);
    setError(null);
    setFeedback(null);
  }

  function cancelRename() {
    setEditingSlug(null);
    setEditingLabel("");
  }

  async function handleRenameSave(slug: string) {
    setBusyKey(`rename:${slug}`);
    setError(null);
    setFeedback(null);
    try {
      const res = await updateCategory(scope, { slug, label: editingLabel });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setEditingSlug(null);
      setEditingLabel("");
      setFeedback(`Category "${res.data.label}" updated.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleReorder(slug: string, direction: "up" | "down") {
    setBusyKey(`reorder-${direction}:${slug}`);
    setError(null);
    setFeedback(null);
    try {
      const res = await reorderCategory(scope, slug, direction);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDelete(category: CategoryRow) {
    if (!window.confirm(`Delete category "${category.label}" (${category.slug})?`)) {
      return;
    }
    setBusyKey(`delete:${category.slug}`);
    setError(null);
    setFeedback(null);
    try {
      const res = await deleteCategory(scope, category.slug);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      if (editingSlug === category.slug) {
        cancelRename();
      }
      setFeedback(`Category "${category.label}" deleted.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey("add");
    setError(null);
    setFeedback(null);
    try {
      const res = await createCategory(scope, {
        slug: newSlug,
        label: newLabel,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.revalidateWarning) setWarning(res.revalidateWarning);
      setNewLabel("");
      setNewSlug("");
      setSlugEdited(false);
      setFeedback(`Category "${res.data.label}" added.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section
      id="categories"
      className="space-y-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
    >
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            Categories ({categories.length})
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Manage {entityNoun} category labels, filter order, and slugs.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="min-h-[40px] rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)]"
        >
          {expanded ? "Hide" : "Manage Categories"}
        </button>
      </div>

      {!expanded && (
        <div className="flex flex-wrap items-center gap-2">
          {categories.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)]">
              No categories configured yet.
            </p>
          ) : (
            categories.map((cat) => {
              const count = Object.hasOwn(usageCounts, cat.slug)
                ? usageCounts[cat.slug]
                : 0;
              return (
                <span
                  key={cat.slug}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1 text-xs text-[var(--color-text-secondary)]"
                >
                  <span className="text-[var(--color-text-primary)]">{cat.label}</span>
                  <span className="font-mono text-[var(--color-text-muted)]">{count}</span>
                </span>
              );
            })
          )}
        </div>
      )}

      {expanded && (
        <div className="space-y-4">
          {categories.length === 0 ? (
            <p className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm text-[var(--color-text-muted)]">
              No categories yet. Add one below to organize {entityNoun}s.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-[var(--color-border)] bg-[var(--color-bg)]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] font-mono text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                    <th className="p-3">Order</th>
                    <th className="p-3">Display Label</th>
                    <th className="p-3">Slug</th>
                    <th className="p-3">Items</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat, idx) => {
                    const count = Object.hasOwn(usageCounts, cat.slug)
                      ? usageCounts[cat.slug]
                      : 0;
                    const isEditing = editingSlug === cat.slug;
                    const deleteBlockedReason =
                      count > 0
                        ? `Reassign ${count} ${entityNoun}${count === 1 ? "" : "s"} before deleting`
                        : categories.length <= 1
                          ? "At least one category is required"
                          : undefined;

                    return (
                      <tr
                        key={cat.slug}
                        className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-hover)]"
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Move ${cat.label} up`}
                              disabled={busyKey !== null || idx === 0}
                              onClick={() => handleReorder(cat.slug, "up")}
                              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-[var(--color-border)] px-2 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] disabled:opacity-30"
                            >
                              {busyKey === `reorder-up:${cat.slug}` ? <Spinner size="xs" /> : "↑"}
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${cat.label} down`}
                              disabled={busyKey !== null || idx === categories.length - 1}
                              onClick={() => handleReorder(cat.slug, "down")}
                              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded border border-[var(--color-border)] px-2 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] disabled:opacity-30"
                            >
                              {busyKey === `reorder-down:${cat.slug}` ? <Spinner size="xs" /> : "↓"}
                            </button>
                          </div>
                        </td>

                        <td className="p-3">
                          {isEditing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                void handleRenameSave(cat.slug);
                              }}
                              className="flex flex-wrap items-center gap-2"
                            >
                              <input
                                type="text"
                                required
                                aria-label={`Display label for ${cat.slug}`}
                                value={editingLabel}
                                onChange={(e) => setEditingLabel(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") {
                                    e.preventDefault();
                                    cancelRename();
                                  }
                                }}
                                className="min-h-[40px] w-full max-w-[220px] rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
                              />
                              <button
                                type="submit"
                                disabled={busyKey !== null}
                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-3 text-xs font-medium text-[var(--color-text-primary)] disabled:opacity-50"
                              >
                                {busyKey === `rename:${cat.slug}` && <Spinner size="xs" />}
                                <span>{busyKey === `rename:${cat.slug}` ? "Saving..." : "Save"}</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={cancelRename}
                                className="min-h-[40px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <span className="font-medium text-[var(--color-text-primary)]">
                              {cat.label}
                            </span>
                          )}
                        </td>

                        <td className="p-3 font-mono text-xs text-[var(--color-text-secondary)]">
                          {cat.slug}
                        </td>

                        <td className="p-3 whitespace-nowrap font-mono text-xs text-[var(--color-text-secondary)]">
                          {count} {entityNoun}
                          {count === 1 ? "" : "s"}
                        </td>

                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={busyKey !== null || isEditing}
                              onClick={() => startRename(cat)}
                              className="min-h-[40px] rounded border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              disabled={busyKey !== null || Boolean(deleteBlockedReason)}
                              title={deleteBlockedReason ?? `Delete "${cat.label}"`}
                              onClick={() => handleDelete(cat)}
                              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded border border-[var(--color-border)] px-3 text-xs text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {busyKey === `delete:${cat.slug}` && <Spinner size="xs" />}
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
          {feedback && <p className="text-sm text-[var(--color-success)]">{feedback}</p>}

          <form
            onSubmit={handleCreate}
            className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-4"
          >
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[180px] flex-1">
                <label
                  htmlFor={`${scope}-category-label`}
                  className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
                >
                  Display Label
                </label>
                <input
                  id={`${scope}-category-label`}
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNewLabel(next);
                    if (!slugEdited) {
                      setNewSlug(slugifyCategoryLabel(next));
                    }
                  }}
                  placeholder={scope === "project" ? "e.g. AI & ML" : "e.g. Cloud Security"}
                  className="min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
                />
              </div>

              <div className="min-w-[180px] flex-1">
                <label
                  htmlFor={`${scope}-category-slug`}
                  className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]"
                >
                  Slug
                </label>
                <input
                  id={`${scope}-category-slug`}
                  type="text"
                  required
                  value={newSlug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  placeholder={scope === "project" ? "e.g. ai-ml" : "e.g. cloud-security"}
                  className="min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 font-mono text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
                />
              </div>

              <button
                type="submit"
                disabled={busyKey !== null}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
              >
                {busyKey === "add" && <Spinner size="xs" />}
                <span>{busyKey === "add" ? "Adding..." : "Add Category"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
