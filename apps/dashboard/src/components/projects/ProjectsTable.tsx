"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CategoryRow, ProjectRow } from "@/lib/cms-types";
import { buildCategoryLabelMap, getCategoryLabel } from "@/lib/categories";
import {
  deleteProject,
  reorderProject,
  toggleProjectPublished,
} from "@/lib/actions/projects";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Select } from "@/components/shared/Select";
import { NavLinkSpinner, Spinner } from "@/components/shared/Spinner";

export function ProjectsTable({
  projects,
  categories,
}: {
  projects: ProjectRow[];
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [busyAction, setBusyAction] = useState<{ id: string; kind: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const categoryLabels = buildCategoryLabelMap(categories);
  const activeCategory =
    category === "all" || categories.some((cat) => cat.slug === category)
      ? category
      : "all";

  const filtered = projects.filter((p) => {
    if (activeCategory !== "all" && p.category !== activeCategory) return false;
    if (status !== "all" && p.status !== status) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!p.title.toLowerCase().includes(q) && !p.id.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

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
    <div className="space-y-4">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`min-h-[38px] rounded-md border px-3 text-xs ${
              activeCategory === "all"
                ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                : "border-[var(--color-border)] text-[var(--color-text-muted)]"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setCategory(cat.slug)}
              className={`min-h-[38px] rounded-md border px-3 text-xs ${
                activeCategory === cat.slug
                  ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                  : "border-[var(--color-border)] text-[var(--color-text-muted)]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            size="sm"
            surface="surface"
            ariaLabel="Filter by status"
            className="w-40"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All Statuses" },
              { value: "live", label: "live" },
              { value: "in-progress", label: "in-progress" },
              { value: "archived", label: "archived" },
            ]}
          />

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="min-h-[38px] rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[var(--color-danger)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-danger)]">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching projects"
          description="Adjust your filters or add a new project."
          actionHref="/projects/new"
          actionLabel="+ New Project"
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] font-mono text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                <th className="p-3">Order</th>
                <th className="p-3">Title</th>
                <th className="p-3">Category</th>
                <th className="p-3">Status</th>
                <th className="p-3">Featured</th>
                <th className="p-3">State</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((project, idx) => {
                const busy = busyAction?.id === project.id;
                const actionKind = busy ? busyAction.kind : null;
                return (
                  <tr
                    key={project.id}
                    className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-hover)]"
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={
                            busy ||
                            idx === 0 ||
                            activeCategory !== "all" ||
                            status !== "all" ||
                            Boolean(search)
                          }
                          onClick={() => runAction(project.id, "up", () => reorderProject(project.id, "up"))}
                          className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                        >
                          {actionKind === "up" ? <Spinner size="xs" /> : "↑"}
                        </button>
                        <button
                          type="button"
                          disabled={
                            busy ||
                            idx === filtered.length - 1 ||
                            activeCategory !== "all" ||
                            status !== "all" ||
                            Boolean(search)
                          }
                          onClick={() => runAction(project.id, "down", () => reorderProject(project.id, "down"))}
                          className="inline-flex items-center justify-center rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                        >
                          {actionKind === "down" ? <Spinner size="xs" /> : "↓"}
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      <Link
                        href={`/projects/${project.id}`}
                        className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text-primary)] hover:underline"
                      >
                        <span>{project.title}</span>
                        <NavLinkSpinner size="xs" />
                      </Link>
                      <p className="font-mono text-xs text-[var(--color-text-muted)]">
                        /{project.id}
                      </p>
                    </td>
                    <td className="p-3 text-xs text-[var(--color-text-secondary)]">
                      {getCategoryLabel(categoryLabels, project.category)}
                    </td>
                    <td className="p-3 font-mono text-xs text-[var(--color-text-secondary)]">
                      {project.status}
                    </td>
                    <td className="p-3 font-mono text-xs text-[var(--color-text-primary)]">
                      {project.featured && project.featured_order
                        ? `Slot ${project.featured_order}`
                        : "—"}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(project.id, "toggle", () =>
                            toggleProjectPublished(project.id, !project.is_published),
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs disabled:opacity-50 ${
                          project.is_published
                            ? "border-[var(--color-success)] text-[var(--color-success)]"
                            : "border-[var(--color-warning)] text-[var(--color-warning)]"
                        }`}
                      >
                        {actionKind === "toggle" && <Spinner size="xs" />}
                        <span>{project.is_published ? "Published" : "Draft"}</span>
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/projects/${project.id}`}
                          className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]"
                        >
                          <span>Edit</span>
                          <NavLinkSpinner size="xs" />
                        </Link>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm(`Delete project "${project.title}"?`)) {
                              void runAction(project.id, "delete", () => deleteProject(project.id));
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
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
