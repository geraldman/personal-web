"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiExternalLink } from "react-icons/fi";
import { ImageWithSkeleton } from "@/components/ui/ImageWithSkeleton";
import { ModalShell } from "@/components/ui/ModalShell";
import { TechIcon } from "@/components/ui/TechIcon";
import { resolveCategoryLabel } from "@/lib/category-utils";
import { CATEGORY_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ProjectData } from "@/types";

type ProjectDetailsOverlayProps = {
  project: ProjectData | null;
  onClose: () => void;
};

const statusDotStyle: Record<ProjectData["status"], string> = {
  live: "bg-[var(--color-success)]",
  "in-progress": "bg-[var(--color-warning)]",
  archived: "bg-[var(--color-text-muted)]",
};

const primaryLinkClass =
  "inline-flex min-h-[44px] lg:min-h-[40px] items-center gap-2 rounded-full bg-[var(--color-text-primary)] px-4 text-sm font-medium text-black transition-opacity duration-150 hover:opacity-90";

const secondaryLinkClass =
  "inline-flex min-h-[44px] lg:min-h-[40px] items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]";

export function ProjectDetailsOverlay({ project, onClose }: ProjectDetailsOverlayProps) {
  const [renderedProject, setRenderedProject] = useState<ProjectData | null>(project);
  if (project && project.id !== renderedProject?.id) {
    setRenderedProject(project);
  }
  const displayProject = project ?? renderedProject;
  const displayProjectId = displayProject?.id;
  const isOpen = Boolean(project);

  const [selectedImage, setSelectedImage] = useState<{
    projectId: string;
    index: number;
  } | null>(null);

  const descScrollRef = useRef<HTMLDivElement | null>(null);
  const [showScrollFade, setShowScrollFade] = useState(false);

  const imageUrls = useMemo(() => {
    if (!displayProject) {
      return [];
    }

    if (displayProject.previewImages && displayProject.previewImages.length > 0) {
      return displayProject.previewImages.filter(Boolean);
    }

    return displayProject.previewImage ? [displayProject.previewImage] : [];
  }, [displayProject]);

  const rawActiveIndex =
    displayProject && selectedImage?.projectId === displayProject.id
      ? selectedImage.index
      : 0;
  const activeImageIndex =
    imageUrls.length > 0 ? rawActiveIndex % imageUrls.length : 0;
  const activeImage = imageUrls[activeImageIndex] ?? imageUrls[0];
  const hasActiveImage = Boolean(activeImage);

  const updateScrollFade = useCallback(() => {
    const el = descScrollRef.current;
    if (!el) {
      setShowScrollFade(false);
      return;
    }

    const next = el.scrollHeight - el.clientHeight - el.scrollTop > 4;
    setShowScrollFade((prev) => (prev === next ? prev : next));
  }, []);

  useEffect(() => {
    const el = descScrollRef.current;
    if (isOpen && el) {
      el.scrollTop = 0;
    }
  }, [displayProjectId, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const el = descScrollRef.current;
    if (!el) return;

    const frame = window.requestAnimationFrame(updateScrollFade);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollFade)
        : null;
    observer?.observe(el);
    if (el.firstElementChild) {
      observer?.observe(el.firstElementChild);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [
    displayProjectId,
    displayProject?.description,
    hasActiveImage,
    isOpen,
    updateScrollFade,
  ]);

  useEffect(() => {
    if (!isOpen || !displayProjectId || imageUrls.length <= 1) return;

    const count = imageUrls.length;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      setSelectedImage((prev) => {
        const current = prev?.projectId === displayProjectId ? prev.index : 0;
        return {
          projectId: displayProjectId,
          index: (current + delta + count) % count,
        };
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, displayProjectId, imageUrls.length]);

  const categorySubtitle = displayProject
    ? resolveCategoryLabel(displayProject.category, {
        itemLabel: displayProject.categoryLabel,
        fallbackLabels: CATEGORY_LABELS,
      })
    : undefined;
  const headerSubtitle = displayProject ? (
    <span className="inline-flex flex-wrap items-center gap-2">
      {categorySubtitle ? (
        <>
          <span>{categorySubtitle}</span>
          <span aria-hidden="true">·</span>
        </>
      ) : null}
      <span className="inline-flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className={cn("h-2 w-2 rounded-full", statusDotStyle[displayProject.status])}
        />
        <span>{displayProject.status}</span>
      </span>
    </span>
  ) : undefined;
  const hasLinks = Boolean(
    displayProject &&
      (displayProject.githubUrl ||
        displayProject.liveUrl ||
        displayProject.writeupUrl ||
        displayProject.devpostUrl),
  );
  const primaryLink = displayProject?.liveUrl
    ? "live"
    : displayProject?.githubUrl
      ? "github"
      : null;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      title={displayProject?.title ?? ""}
      subtitle={headerSubtitle}
      ariaLabel={displayProject ? `${displayProject.title} details` : "Project details"}
      maxWidthClass="max-w-3xl lg:max-w-5xl"
    >
      {displayProject ? (
        <>
          {activeImage ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch lg:gap-6">
              <div className="min-w-0">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
                  <ImageWithSkeleton
                    src={activeImage}
                    alt={`${displayProject.title} preview`}
                    fill
                    sizes="(min-width: 1024px) 34rem, (min-width: 768px) 80vw, 100vw"
                    className="object-cover object-center"
                  />
                  {imageUrls.length > 1 ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2.5 top-2.5 rounded-full border border-[var(--color-border)] bg-black/70 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-[var(--color-text-primary)] backdrop-blur-sm"
                    >
                      {activeImageIndex + 1} / {imageUrls.length}
                    </span>
                  ) : null}
                </div>

                {imageUrls.length > 1 ? (
                  <div className="rail-scroll mt-2.5 flex gap-2 overflow-x-auto">
                    {imageUrls.map((imageUrl, index) => {
                      const isActive = index === activeImageIndex;

                      return (
                        <button
                          key={`${displayProject.id}-preview-${index}`}
                          type="button"
                          onClick={() =>
                            setSelectedImage({ projectId: displayProject.id, index })
                          }
                          aria-pressed={isActive}
                          aria-label={`Show preview image ${index + 1}`}
                          className={cn(
                            "relative h-11 w-[72px] shrink-0 overflow-hidden rounded-lg border transition-colors duration-150 focus-visible:outline-offset-[-2px]",
                            isActive
                              ? "border-[var(--color-accent)]"
                              : "border-[var(--color-border)] hover:border-[var(--color-border-hover)]",
                          )}
                        >
                          <ImageWithSkeleton
                            src={imageUrl}
                            alt={`${displayProject.title} preview ${index + 1}`}
                            fill
                            sizes="72px"
                            className="object-cover object-center"
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              <div className="relative min-w-0">
                <div className="flex flex-col lg:absolute lg:inset-0">
                  <div
                    ref={descScrollRef}
                    onScroll={updateScrollFade}
                    tabIndex={0}
                    role="region"
                    aria-label="Project description"
                    data-project-description-scroll
                    className="overlay-scrollbar min-h-0 flex-1 rounded-lg focus-visible:outline-offset-[-2px] lg:overflow-y-auto lg:pr-2"
                  >
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {displayProject.description}
                    </p>
                  </div>
                  {showScrollFade ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-10 bg-gradient-to-t from-[var(--color-surface)] via-[var(--color-surface)]/80 to-transparent lg:block"
                    />
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div
                ref={descScrollRef}
                onScroll={updateScrollFade}
                tabIndex={0}
                role="region"
                aria-label="Project description"
                data-project-description-scroll
                className="overlay-scrollbar rounded-lg focus-visible:outline-offset-[-2px] lg:max-h-[42vh] lg:overflow-y-auto lg:pr-2"
              >
                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {displayProject.description}
                </p>
              </div>
              {showScrollFade ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-10 bg-gradient-to-t from-[var(--color-surface)] via-[var(--color-surface)]/80 to-transparent lg:block"
                />
              ) : null}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-4 border-t border-[var(--color-border)] pt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            <div className="flex flex-wrap items-center gap-2">
              {displayProject.stack.map((item) => (
                <TechIcon
                  key={`${displayProject.id}-modal-${item}`}
                  name={item}
                  skill={displayProject.resolvedStack?.find((s) => s.key === item)}
                />
              ))}
            </div>

            {hasLinks ? (
              <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0 lg:justify-end">
                {displayProject.liveUrl ? (
                  <Link
                    href={displayProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={
                      primaryLink === "live" ? primaryLinkClass : secondaryLinkClass
                    }
                  >
                    Live <FiExternalLink size={14} aria-hidden="true" />
                  </Link>
                ) : null}
                {displayProject.githubUrl ? (
                  <Link
                    href={displayProject.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={
                      primaryLink === "github" ? primaryLinkClass : secondaryLinkClass
                    }
                  >
                    GitHub <FiExternalLink size={14} aria-hidden="true" />
                  </Link>
                ) : null}
                {displayProject.writeupUrl ? (
                  <Link href={displayProject.writeupUrl} className={secondaryLinkClass}>
                    Writeup <FiExternalLink size={14} aria-hidden="true" />
                  </Link>
                ) : null}
                {displayProject.devpostUrl ? (
                  <Link
                    href={displayProject.devpostUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={secondaryLinkClass}
                  >
                    Devpost <FiExternalLink size={14} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </ModalShell>
  );
}
