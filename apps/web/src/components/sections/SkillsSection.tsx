"use client";

import Link from "next/link";
import { m, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ProjectDetailsOverlay } from "@/components/ui/ProjectDetailsOverlay";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";
import { APPLE_EASE, APPLE_SPRING, DURATION } from "@/lib/motion";
import {
  buildSkillFilterOptions,
  resolveSkillCategory,
  type SkillCategorySlug,
} from "@/lib/skill-categories";
import { BUILTIN_TECH_SYMBOLS, techIcons } from "@/lib/techIcons";
import { cn } from "@/lib/utils";
import type { CmsSkillItem, ProjectData } from "@/types";

interface SkillsSectionProps {
  skills: CmsSkillItem[];
  securityValues?: string[];
  projects?: ProjectData[];
  title?: string;
  description?: string;
}

interface ActivePopover {
  skill: CmsSkillItem;
  anchor: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    centerY: number;
    containerWidth: number;
    containerHeight: number;
  };
}

const statusDotStyle: Record<ProjectData["status"], string> = {
  live: "bg-[var(--color-success)]",
  "in-progress": "bg-[var(--color-warning)]",
  archived: "bg-[var(--color-text-muted)]",
};

function SkillCircleIcon({ item }: { item: CmsSkillItem }) {
  if (item.icon_kind === "uploaded") {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- supports uploaded SVG and WebP brand logos */
      <img
        src={item.icon_ref}
        alt=""
        width={24}
        height={24}
        className="h-6 w-6 shrink-0 object-contain"
      />
    );
  }

  if (item.icon_kind === "badge") {
    return (
      <span
        className="font-mono text-xs font-medium leading-none text-[var(--color-text-primary)]"
        aria-hidden="true"
      >
        {item.icon_ref}
      </span>
    );
  }

  const SymbolIcon =
    BUILTIN_TECH_SYMBOLS[item.icon_ref] ?? techIcons[item.key]?.icon;
  if (SymbolIcon) {
    return (
      <SymbolIcon
        className="h-6 w-6 shrink-0"
        style={{ color: item.color }}
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      className="font-mono text-xs font-medium leading-none text-[var(--color-text-primary)]"
      aria-hidden="true"
    >
      {item.label.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function SkillsSection({
  skills,
  projects,
  title = "Core stack",
  description = "Filter by domain or select a logo to inspect projects built with it.",
}: SkillsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<SkillCategorySlug>("all");
  const [popover, setPopover] = useState<ActivePopover | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectData | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const clusterRef = useRef<HTMLDivElement | null>(null);

  const filterOptions = useMemo(
    () => buildSkillFilterOptions(skills),
    [skills],
  );

  const filteredSkills = useMemo(() => {
    if (activeCategory === "all") return skills;
    return skills.filter((item) => resolveSkillCategory(item.key) === activeCategory);
  }, [skills, activeCategory]);

  const projectById = useMemo(() => {
    const map = new Map<string, ProjectData>();
    for (const p of projects ?? []) {
      map.set(p.id, p);
    }
    return map;
  }, [projects]);

  const { handleCloseOverlay: handleCloseProject } = useOverlayHistory({
    activeItem: activeProject,
    setActiveItem: setActiveProject,
    paramName: "project",
  });

  useEffect(() => {
    if (!popover) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !activeProject) {
        setPopover(null);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (clusterRef.current && !clusterRef.current.contains(target)) {
        setPopover(null);
      }
    };

    const onResize = () => {
      setPopover(null);
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
  }, [popover, activeProject]);

  const handleToggleSkill = (
    item: CmsSkillItem,
    buttonEl: HTMLButtonElement,
  ) => {
    if (popover?.skill.key === item.key) {
      setPopover(null);
      return;
    }

    const clusterEl = clusterRef.current;
    if (!clusterEl) return;

    const circleEl =
      buttonEl.querySelector<HTMLElement>("[data-skill-circle]") ?? buttonEl;
    const cRect = clusterEl.getBoundingClientRect();
    const r = circleEl.getBoundingClientRect();

    const left = r.left - cRect.left;
    const right = r.right - cRect.left;
    const top = r.top - cRect.top;
    const bottom = r.bottom - cRect.top;

    setPopover({
      skill: item,
      anchor: {
        left,
        right,
        top,
        bottom,
        centerY: top + r.height / 2,
        containerWidth: cRect.width,
        containerHeight: cRect.height,
      },
    });
  };

  const handleSelectProject = (project: ProjectData) => {
    setPopover(null);
    setActiveProject(project);
  };

  const handleSelectCategory = (slug: SkillCategorySlug) => {
    setActiveCategory(slug);
    setPopover(null);
  };

  const renderFloatingCards = () => {
    if (!popover) return null;

    const { skill, anchor } = popover;
    const visibleProjects = skill.relatedProjects.slice(0, 3);
    const remainingCount = Math.max(0, skill.relatedProjects.length - 3);

    const isMobile = anchor.containerWidth < 560;
    const openOnLeft = !isMobile && anchor.containerWidth - anchor.right < 330;
    const nearTop = anchor.top < 110;
    const nearBottom = anchor.containerHeight - anchor.bottom < 110;

    const verticalStyle: React.CSSProperties = nearTop
      ? { top: `${Math.max(0, anchor.top)}px` }
      : nearBottom
        ? { bottom: "0px" }
        : {
            top: `${anchor.centerY}px`,
            transform: "translateY(-50%)",
          };

    const containerStyle: React.CSSProperties = isMobile
      ? {
          left: 0,
          right: 0,
          top: `${anchor.bottom + 30}px`,
        }
      : openOnLeft
        ? {
            right: `${Math.max(0, anchor.containerWidth - anchor.left + 14)}px`,
            ...verticalStyle,
          }
        : {
            left: `${anchor.right + 14}px`,
            ...verticalStyle,
          };

    return (
      <div
        role="region"
        aria-label={`Projects using ${skill.label}`}
        style={containerStyle}
        className={cn(
          "absolute z-30 flex",
          nearTop ? "items-start" : nearBottom ? "items-end" : "items-center",
          isMobile ? "w-full" : "w-[300px]",
          openOnLeft && "flex-row-reverse",
        )}
      >
        {!isMobile ? (
          <span
            aria-hidden="true"
            className={cn(
              "h-px w-3 shrink-0 bg-[var(--color-accent-border)]",
              nearTop && "mt-8",
              nearBottom && "mb-8",
            )}
          />
        ) : null}

        <m.div
          key={skill.key}
          initial={
            prefersReducedMotion
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 6, scale: 0.98 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: DURATION.fast, ease: APPLE_EASE }
          }
          className="flex w-full flex-col gap-2"
        >
          {visibleProjects.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {visibleProjects.map((related) => {
                const fullProject = projectById.get(related.id);
                const excerpt = fullProject?.description
                  ?.replace(/\s+/g, " ")
                  .trim();

                return (
                  <li key={related.id} className="min-w-0">
                    {fullProject ? (
                      <button
                        type="button"
                        onClick={() => handleSelectProject(fullProject)}
                        className="apple-glass group flex min-h-[44px] w-full flex-col justify-center gap-1 rounded-2xl border border-white/15 px-3.5 py-2.5 text-left shadow-[0_20px_48px_rgba(0,0,0,0.75)] transition-[border-color,background-color] duration-150 hover:border-[var(--color-accent-border)]"
                      >
                        <span className="flex w-full items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "h-1.5 w-1.5 shrink-0 rounded-full",
                              statusDotStyle[fullProject.status],
                            )}
                          />
                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--color-text-primary)] transition-colors duration-150 group-hover:text-[var(--color-accent)]">
                            {related.title}
                          </span>
                          <FiArrowUpRight
                            size={14}
                            aria-hidden="true"
                            className="shrink-0 text-[var(--color-text-muted)] transition-[transform,color] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)] motion-reduce:transition-none"
                          />
                        </span>
                        {excerpt ? (
                          <span className="line-clamp-2 pl-3.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                            {excerpt}
                          </span>
                        ) : null}
                      </button>
                    ) : (
                      <Link
                        href={`/projects?tech=${encodeURIComponent(skill.key)}`}
                        onClick={() => setPopover(null)}
                        className="apple-glass group flex min-h-[44px] w-full items-center gap-2 rounded-2xl border border-white/15 px-3.5 py-2.5 text-left text-sm font-medium text-[var(--color-text-primary)] shadow-[0_20px_48px_rgba(0,0,0,0.75)] transition-[border-color,color] duration-150 hover:border-[var(--color-accent-border)] hover:text-[var(--color-accent)]"
                      >
                        <span className="min-w-0 flex-1 truncate">
                          {related.title}
                        </span>
                        <FiArrowUpRight
                          size={14}
                          aria-hidden="true"
                          className="shrink-0 text-[var(--color-text-muted)] transition-[transform,color] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)] motion-reduce:transition-none"
                        />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="apple-glass rounded-2xl border border-white/15 px-3.5 py-3 text-xs leading-relaxed text-[var(--color-text-muted)] shadow-[0_20px_48px_rgba(0,0,0,0.75)]">
              No public projects linked yet.
            </p>
          )}

          {remainingCount > 0 ? (
            <Link
              href={`/projects?tech=${encodeURIComponent(skill.key)}`}
              onClick={() => setPopover(null)}
              className="apple-glass inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-full border border-[var(--color-accent-border)] px-3.5 text-xs font-medium text-[var(--color-accent)] shadow-[0_20px_48px_rgba(0,0,0,0.75)] transition-[border-color,color] duration-150 hover:border-[var(--color-accent)]"
            >
              <span>and {remainingCount} more…</span>
              <FiArrowUpRight size={13} aria-hidden="true" />
            </Link>
          ) : null}
        </m.div>
      </div>
    );
  };

  return (
    <section
      id="skills"
      className="scroll-mt-[var(--nav-height)] border-t border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-5 py-14 sm:px-8 lg:py-20"
    >
      <div className="container-width">
        <SectionHeader title={title} description={description} className="mb-6" />

        <m.div layoutScroll className="rail-scroll mb-8 overflow-x-auto pb-1">
          <div
            role="group"
            aria-label="Filter core stack by category"
            className="flex min-w-max items-center gap-2"
          >
            {filterOptions.map((option) => {
              const active = activeCategory === option.slug;

              return (
                <button
                  key={option.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectCategory(option.slug)}
                  className={cn(
                    "relative inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-[border-color,background-color,color] duration-150",
                    active
                      ? "border-transparent text-[var(--color-accent)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]",
                  )}
                >
                  {active ? (
                    <m.span
                      layoutId="skills-category-pill"
                      transition={
                        prefersReducedMotion ? { duration: 0 } : APPLE_SPRING
                      }
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border border-[var(--color-accent-border)] bg-[var(--color-accent-dim)]"
                    />
                  ) : null}
                  <span className="relative z-10">{option.label}</span>
                  <span
                    className={cn(
                      "relative z-10 font-mono text-xs tabular-nums",
                      active
                        ? "text-[var(--color-accent)]/85"
                        : "text-[var(--color-text-muted)]",
                    )}
                  >
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>
        </m.div>

        <div ref={clusterRef} className="relative">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-5 sm:gap-x-5 sm:gap-y-6">
            {filteredSkills.map((item) => {
              const count = item.relatedProjects.length;
              const isActive = popover?.skill.key === item.key;
              const isDimmed = Boolean(popover) && !isActive;
              const ariaLabel =
                count > 0
                  ? `${item.label}, ${count} ${count === 1 ? "project" : "projects"}`
                  : item.label;

              return (
                <button
                  key={item.key}
                  type="button"
                  title={item.label}
                  aria-expanded={isActive}
                  onClick={(event) => handleToggleSkill(item, event.currentTarget)}
                  aria-label={ariaLabel}
                  className={cn(
                    "group relative flex w-[72px] flex-col items-center gap-2 rounded-xl text-center transition-opacity duration-150 sm:w-[78px]",
                    isActive && "z-20 opacity-100",
                    isDimmed && "opacity-30 hover:opacity-75",
                  )}
                >
                  <span
                    data-skill-circle
                    style={
                      isActive
                        ? {
                            borderColor: "var(--color-accent)",
                            backgroundColor: "var(--color-surface-hover)",
                          }
                        : undefined
                    }
                    className={cn(
                      "apple-surface relative flex h-14 w-14 items-center justify-center rounded-full transition-[transform,border-color,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:h-16 sm:w-16",
                      isActive
                        ? "scale-[1.04] motion-reduce:scale-100"
                        : "group-hover:scale-[1.04] group-hover:border-[var(--color-border-hover)] group-hover:bg-[var(--color-surface-hover)] motion-reduce:group-hover:scale-100",
                    )}
                  >
                    <SkillCircleIcon item={item} />
                    {count > 0 ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border bg-[var(--color-bg)] px-1 font-mono text-[10px] leading-none tabular-nums transition-colors duration-150",
                          isActive
                            ? "border-[var(--color-accent-border)] text-[var(--color-accent)]"
                            : "border-[var(--color-border-hover)] text-[var(--color-text-secondary)] group-hover:border-[var(--color-accent-border)] group-hover:text-[var(--color-accent)]",
                        )}
                      >
                        {count}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "w-full truncate text-xs transition-colors duration-150",
                      isActive
                        ? "font-medium text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)]",
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {renderFloatingCards()}
        </div>
      </div>

      <ProjectDetailsOverlay project={activeProject} onClose={handleCloseProject} />
    </section>
  );
}
