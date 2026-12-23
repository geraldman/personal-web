"use client";

import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { FiArrowUpRight, FiX } from "react-icons/fi";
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

const emptySubscribe = () => () => {};

interface SkillsSectionProps {
  skills: CmsSkillItem[];
  securityValues?: string[];
  projects?: ProjectData[];
  title?: string;
  description?: string;
}

interface ActivePopover {
  skill: CmsSkillItem;
  isMobileSheet: boolean;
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
  if (item.icon_kind === "uploaded" && Boolean(item.icon_ref.trim())) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- supports uploaded SVG and WebP brand logos */
      <img
        src={item.icon_ref}
        alt=""
        width={24}
        height={24}
        loading="lazy"
        decoding="async"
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
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const visibleSkills = useMemo(
    () => skills.filter((s) => s.show_in_marquee !== false),
    [skills],
  );

  const filterOptions = useMemo(
    () => buildSkillFilterOptions(visibleSkills),
    [visibleSkills],
  );

  const filteredSkills = useMemo(() => {
    if (activeCategory === "all") return visibleSkills;
    return visibleSkills.filter(
      (item) => resolveSkillCategory(item.key, item.category) === activeCategory,
    );
  }, [visibleSkills, activeCategory]);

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
        lastTriggerRef.current?.focus();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (popover.isMobileSheet) return;
      const target = event.target as Node | null;
      if (!target) return;
      if (clusterRef.current && !clusterRef.current.contains(target)) {
        setPopover(null);
      }
    };

    const onResize = () => {
      setPopover(null);
    };

    let prevOverflow = "";
    if (popover.isMobileSheet) {
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
      if (popover.isMobileSheet) {
        document.body.style.overflow = prevOverflow;
      }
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

    lastTriggerRef.current = buttonEl;
    const isMobileSheet = window.innerWidth < 640;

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
      isMobileSheet,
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
    const activePopover = popover;
    if (!activePopover || activePopover.isMobileSheet) return null;

    const { skill, anchor } = activePopover;
    const visibleProjects = skill.relatedProjects.slice(0, 6);
    const remainingCount = Math.max(0, skill.relatedProjects.length - 6);
    const isScrollable = visibleProjects.length > 3;

    const openOnLeft = anchor.containerWidth - anchor.right < 330;
    const nearTop = anchor.top < 110;
    const nearBottom = anchor.containerHeight - anchor.bottom < 110;
    const slideX = openOnLeft ? 10 : -10;
    const slideY = 0;

    const verticalStyle: React.CSSProperties = nearTop
      ? { top: `${Math.max(0, anchor.top)}px` }
      : nearBottom
        ? { bottom: "0px" }
        : {
            top: `${anchor.centerY}px`,
            transform: "translateY(-50%)",
          };

    const containerStyle: React.CSSProperties = openOnLeft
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
        key={skill.key}
        role="region"
        aria-label={`Projects using ${skill.label}`}
        style={containerStyle}
        className={cn(
          "absolute z-30 flex w-[300px]",
          nearTop ? "items-start" : nearBottom ? "items-end" : "items-center",
          openOnLeft && "flex-row-reverse",
        )}
      >
        <m.span
          aria-hidden="true"
          initial={prefersReducedMotion ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { scaleX: 0, opacity: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.18, ease: APPLE_EASE }
          }
          className={cn(
            "h-px w-3 shrink-0 bg-[var(--color-accent-border)]",
            openOnLeft ? "origin-right" : "origin-left",
            nearTop && "mt-8",
            nearBottom && "mb-8",
          )}
        />

        <m.div
          initial={
            prefersReducedMotion
              ? { opacity: 1, x: 0, y: 0, scale: 1 }
              : { opacity: 0, x: slideX, y: slideY, scale: 0.96 }
          }
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, x: slideX * 0.7, y: slideY * 0.7, scale: 0.96 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: DURATION.fast, ease: APPLE_EASE }
          }
          className="flex w-full flex-col gap-2"
        >
          {visibleProjects.length > 0 ? (
            <ul
              className={cn(
                "flex flex-col gap-2",
                isScrollable &&
                  "overlay-scrollbar max-h-[272px] overflow-y-auto overscroll-contain pr-1.5",
              )}
            >
              {visibleProjects.map((related, index) => {
                const fullProject = projectById.get(related.id);
                const excerpt = fullProject?.description
                  ?.replace(/\s+/g, " ")
                  .trim();

                return (
                  <m.li
                    key={related.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1, x: 0 }
                        : { opacity: 0, x: slideX * 0.6 }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : {
                            duration: DURATION.fast,
                            delay: Math.min(index, 3) * 0.04,
                            ease: APPLE_EASE,
                          }
                    }
                    className="min-w-0 shrink-0"
                  >
                    {fullProject ? (
                      <m.button
                        type="button"
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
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
                      </m.button>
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
                  </m.li>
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
              const isDimmed =
                Boolean(popover) && !popover?.isMobileSheet && !isActive;
              const ariaLabel =
                count > 0
                  ? `${item.label}, ${count} ${count === 1 ? "project" : "projects"}`
                  : item.label;

              return (
                <m.button
                  key={item.key}
                  type="button"
                  title={item.label}
                  aria-expanded={isActive}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.93 }}
                  transition={prefersReducedMotion ? { duration: 0 } : APPLE_SPRING}
                  onClick={(event) => handleToggleSkill(item, event.currentTarget)}
                  aria-label={ariaLabel}
                  className={cn(
                    "group relative flex w-[72px] flex-col items-center gap-2 rounded-xl text-center transition-opacity duration-200 sm:w-[78px]",
                    isActive && "z-20 opacity-100",
                    isDimmed && "opacity-30 hover:opacity-75",
                  )}
                >
                  <m.span
                    data-skill-circle
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { scale: isActive ? 1.07 : 1 }
                    }
                    transition={prefersReducedMotion ? { duration: 0 } : APPLE_SPRING}
                    style={
                      isActive
                        ? {
                            borderColor: "var(--color-accent)",
                            backgroundColor: "var(--color-surface-hover)",
                          }
                        : undefined
                    }
                    className={cn(
                      "apple-surface relative flex h-14 w-14 items-center justify-center rounded-full transition-[border-color,background-color] duration-200 sm:h-16 sm:w-16",
                      !isActive &&
                        "group-hover:scale-[1.04] group-hover:border-[var(--color-border-hover)] group-hover:bg-[var(--color-surface-hover)] motion-reduce:group-hover:scale-100",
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
                  </m.span>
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
                </m.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">{renderFloatingCards()}</AnimatePresence>
        </div>
      </div>

      {isClient
        ? createPortal(
            <AnimatePresence>
              {popover?.isMobileSheet ? (
                <m.div
                  key="skills-mobile-sheet-backdrop"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: DURATION.fast, ease: APPLE_EASE }
                  }
                  onClick={() => {
                    setPopover(null);
                    lastTriggerRef.current?.focus();
                  }}
                  className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm sm:hidden"
                >
                  <m.div
                    key={popover.skill.key}
                    role="region"
                    aria-label={`Projects using ${popover.skill.label}`}
                    initial={prefersReducedMotion ? { y: 0 } : { y: "100%" }}
                    animate={{ y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.28, ease: APPLE_EASE }
                    }
                    onClick={(event) => event.stopPropagation()}
                    className="fixed inset-x-0 bottom-0 z-[81] mx-auto flex max-w-lg flex-col rounded-t-3xl border-t border-[var(--color-border-hover)] bg-[#0b0b0d] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_56px_rgba(0,0,0,0.85)]"
                  >
                    <span
                      aria-hidden="true"
                      className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20"
                    />

                    <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="apple-surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                          <SkillCircleIcon item={popover.skill} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-base font-semibold leading-tight text-[var(--color-text-primary)]">
                            {popover.skill.label}
                          </p>
                          <p className="mt-0.5 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                            {popover.skill.relatedProjects.length}{" "}
                            {popover.skill.relatedProjects.length === 1
                              ? "project"
                              : "projects"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setPopover(null);
                          lastTriggerRef.current?.focus();
                        }}
                        aria-label="Close projects sheet"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]"
                      >
                        <FiX size={18} aria-hidden="true" />
                      </button>
                    </div>

                    {popover.skill.relatedProjects.length > 0 ? (
                      <ul className="overlay-scrollbar flex max-h-[45vh] flex-col gap-2.5 overflow-y-auto overscroll-contain pr-1">
                        {popover.skill.relatedProjects
                          .slice(0, 6)
                          .map((related) => {
                            const fullProject = projectById.get(related.id);
                            const excerpt = fullProject?.description
                              ?.replace(/\s+/g, " ")
                              .trim();

                            return (
                              <li key={related.id} className="min-w-0 shrink-0">
                                {fullProject ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSelectProject(fullProject)
                                    }
                                    className="apple-surface group flex min-h-[44px] w-full flex-col justify-center gap-1 rounded-2xl px-4 py-3 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--color-accent-border)] hover:bg-[var(--color-surface-hover)]"
                                  >
                                    <span className="flex w-full items-center gap-2">
                                      <span
                                        aria-hidden="true"
                                        className={cn(
                                          "h-1.5 w-1.5 shrink-0 rounded-full",
                                          statusDotStyle[fullProject.status],
                                        )}
                                      />
                                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--color-text-primary)]">
                                        {related.title}
                                      </span>
                                      <FiArrowUpRight
                                        size={15}
                                        aria-hidden="true"
                                        className="shrink-0 text-[var(--color-text-muted)]"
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
                                    href={`/projects?tech=${encodeURIComponent(popover.skill.key)}`}
                                    onClick={() => setPopover(null)}
                                    className="apple-surface flex min-h-[44px] w-full items-center gap-2 rounded-2xl px-4 py-3 text-left text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-accent-border)] hover:text-[var(--color-accent)]"
                                  >
                                    <span className="min-w-0 flex-1 truncate">
                                      {related.title}
                                    </span>
                                    <FiArrowUpRight
                                      size={15}
                                      aria-hidden="true"
                                      className="shrink-0 text-[var(--color-text-muted)]"
                                    />
                                  </Link>
                                )}
                              </li>
                            );
                          })}
                      </ul>
                    ) : (
                      <p className="apple-surface rounded-2xl px-4 py-3.5 text-xs leading-relaxed text-[var(--color-text-muted)]">
                        No public projects linked yet.
                      </p>
                    )}

                    {popover.skill.relatedProjects.length > 6 ? (
                      <Link
                        href={`/projects?tech=${encodeURIComponent(popover.skill.key)}`}
                        onClick={() => setPopover(null)}
                        className="mt-3.5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[var(--color-accent-border)] bg-[var(--color-accent-dim)] px-4 text-xs font-medium text-[var(--color-accent)] transition-[border-color,background-color] duration-150 hover:border-[var(--color-accent)]"
                      >
                        <span>
                          and {popover.skill.relatedProjects.length - 6} more…
                        </span>
                        <FiArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    ) : null}
                  </m.div>
                </m.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}

      <ProjectDetailsOverlay project={activeProject} onClose={handleCloseProject} />
    </section>
  );
}
