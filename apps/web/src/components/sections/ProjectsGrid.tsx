"use client";

import { m } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { FiX } from "react-icons/fi";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { ProjectDetailsOverlay } from "@/components/ui/ProjectDetailsOverlay";
import {
  StackFilterDropdown,
  type StackFilterOption,
} from "@/components/ui/StackFilterDropdown";
import { projects as fallbackProjects } from "@/data/projects";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";
import { buildCategoryFilterPills } from "@/lib/category-utils";
import { CATEGORY_LABELS } from "@/lib/constants";
import { APPLE_SPRING } from "@/lib/motion";
import { techIcons } from "@/lib/techIcons";
import { cn } from "@/lib/utils";
import { CmsCategory, ProjectCategory, ProjectData } from "@/types";

type FilterValue = "all" | ProjectCategory;

function normalizeTechKey(raw: string | null | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

function projectUsesTech(project: ProjectData, techKey: string): boolean {
  if (!techKey) return true;
  if (project.resolvedStack?.some((s) => s.key.toLowerCase() === techKey)) {
    return true;
  }
  return project.stack.some((item) => item.toLowerCase() === techKey);
}

export function ProjectsGrid({
  projects = fallbackProjects,
  categories,
}: {
  projects?: ProjectData[];
  categories?: CmsCategory[];
}) {
  const searchParams = useSearchParams();
  const urlTech = normalizeTechKey(searchParams.get("tech"));

  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");
  const [techSelection, setTechSelection] = useState<{
    fromUrl: string;
    value: string;
  }>({ fromUrl: urlTech, value: urlTech });
  const [activeProject, setActiveProject] = useState<ProjectData | null>(null);

  const activeTech =
    techSelection.fromUrl === urlTech ? techSelection.value : urlTech;

  const { handleCloseOverlay } = useOverlayHistory({
    activeItem: activeProject,
    setActiveItem: setActiveProject,
    paramName: "project",
  });

  const categoryFilters = useMemo(
    () => buildCategoryFilterPills(projects, categories, CATEGORY_LABELS),
    [projects, categories],
  );

  const stackOptions = useMemo<StackFilterOption[]>(() => {
    const map = new Map<string, StackFilterOption>();

    for (const project of projects) {
      const seenInProject = new Set<string>();

      for (const meta of project.resolvedStack ?? []) {
        const key = meta.key.toLowerCase();
        if (seenInProject.has(key)) continue;
        seenInProject.add(key);

        const prev = map.get(key);
        if (prev) {
          prev.count += 1;
        } else {
          map.set(key, {
            key,
            label: meta.label,
            count: 1,
            icon_kind: meta.icon_kind,
            icon_ref: meta.icon_ref,
            color: meta.color,
          });
        }
      }

      for (const raw of project.stack) {
        const key = raw.toLowerCase();
        if (seenInProject.has(key)) continue;
        seenInProject.add(key);

        const prev = map.get(key);
        if (prev) {
          prev.count += 1;
        } else {
          map.set(key, {
            key,
            label: techIcons[key]?.label ?? raw,
            count: 1,
            color: techIcons[key]?.color,
          });
        }
      }
    }

    return [...map.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label),
    );
  }, [projects]);

  const activeTechLabel = useMemo(() => {
    if (!activeTech) return "";
    const match = stackOptions.find((option) => option.key === activeTech);
    return match?.label ?? techIcons[activeTech]?.label ?? activeTech;
  }, [activeTech, stackOptions]);

  const updateTechFilter = (nextTech: string) => {
    const normalized = normalizeTechKey(nextTech);
    setTechSelection({ fromUrl: urlTech, value: normalized });

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (normalized) {
        url.searchParams.set("tech", normalized);
      } else {
        url.searchParams.delete("tech");
      }
      window.history.replaceState(window.history.state, "", url.toString());
    }
  };

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesCategory =
        activeFilter === "all" || project.category === activeFilter;
      const matchesTech = projectUsesTech(project, activeTech);
      return matchesCategory && matchesTech;
    });
  }, [activeFilter, activeTech, projects]);

  return (
    <section className="px-5 pb-16 sm:px-8 lg:pb-20">
      <div className="container-width">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <m.div layoutScroll className="rail-scroll overflow-x-auto pb-1 sm:pb-0">
            <div
              role="group"
              aria-label="Filter projects by category"
              className="inline-flex min-w-max items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-1"
            >
              {categoryFilters.map(({ slug, label }) => {
                const active = activeFilter === slug;

                return (
                  <button
                    key={slug}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(slug)}
                    className={cn(
                      "relative inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium transition-colors duration-150",
                      active
                        ? "text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    {active ? (
                      <m.span
                        layoutId="projects-category-pill"
                        transition={APPLE_SPRING}
                        aria-hidden="true"
                        className="apple-specular-top absolute inset-0 rounded-full border border-[var(--color-border-hover)] bg-[var(--color-surface-elevated)]"
                      />
                    ) : null}
                    <span className="relative z-10 whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>
          </m.div>

          {stackOptions.length > 0 ? (
            <StackFilterDropdown
              options={stackOptions}
              value={activeTech}
              onChange={updateTechFilter}
              totalProjectsCount={projects.length}
            />
          ) : null}
        </div>

        {activeTech ? (
          <div className="mb-6 flex flex-wrap items-center gap-3 border-b border-[var(--color-border)] pb-4 text-sm">
            <span className="text-[var(--color-text-secondary)]">
              Filtered by stack:
            </span>
            <button
              type="button"
              onClick={() => updateTechFilter("")}
              aria-label={`Clear ${activeTechLabel} stack filter`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--color-accent-border)] bg-[var(--color-accent-dim)] px-3.5 text-xs font-medium text-[var(--color-accent)] transition-colors duration-150 hover:bg-[var(--color-surface-hover)] sm:min-h-[36px]"
            >
              <span>{activeTechLabel}</span>
              <FiX size={14} aria-hidden="true" />
            </button>
            <span className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
              {filteredProjects.length}{" "}
              {filteredProjects.length === 1 ? "project" : "projects"}
            </span>
          </div>
        ) : null}

        {filteredProjects.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {filteredProjects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                eagerImage={index < 3}
                onOpenDetails={setActiveProject}
              />
            ))}
          </div>
        ) : (
          <div className="apple-surface rounded-3xl px-6 py-12 text-center">
            <p className="text-sm text-[var(--color-text-secondary)]">
              No projects match this filter combination.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveFilter("all");
                updateTechFilter("");
              }}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-full border border-[var(--color-border-hover)] bg-white/[0.04] px-5 text-sm font-medium text-[var(--color-text-primary)] transition-[background-color,border-color] duration-150 hover:bg-white/[0.08]"
            >
              Reset filters
            </button>
          </div>
        )}

        <ProjectDetailsOverlay
          project={activeProject}
          onClose={handleCloseOverlay}
        />
      </div>
    </section>
  );
}
