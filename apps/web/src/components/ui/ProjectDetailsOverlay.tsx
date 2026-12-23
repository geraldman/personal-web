"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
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

export function ProjectDetailsOverlay({ project, onClose }: ProjectDetailsOverlayProps) {
  const [renderedProject, setRenderedProject] = useState<ProjectData | null>(project);
  if (project && project.id !== renderedProject?.id) {
    setRenderedProject(project);
  }
  const displayProject = project ?? renderedProject;

  const [selectedImage, setSelectedImage] = useState<{
    projectId: string;
    index: number;
  } | null>(null);

  const imageUrls = useMemo(() => {
    if (!displayProject) {
      return [];
    }

    if (displayProject.previewImages && displayProject.previewImages.length > 0) {
      return displayProject.previewImages.filter(Boolean);
    }

    return displayProject.previewImage ? [displayProject.previewImage] : [];
  }, [displayProject]);

  const activeImageIndex =
    displayProject && selectedImage?.projectId === displayProject.id
      ? selectedImage.index
      : 0;
  const activeImage = imageUrls[activeImageIndex] ?? imageUrls[0];
  const categorySubtitle = displayProject
    ? resolveCategoryLabel(displayProject.category, {
        itemLabel: displayProject.categoryLabel,
        fallbackLabels: CATEGORY_LABELS,
      })
    : undefined;
  const hasLinks = Boolean(
    displayProject &&
      (displayProject.githubUrl ||
        displayProject.liveUrl ||
        displayProject.writeupUrl ||
        displayProject.devpostUrl),
  );

  return (
    <ModalShell
      open={Boolean(project)}
      onClose={onClose}
      title={displayProject?.title ?? ""}
      subtitle={categorySubtitle}
      ariaLabel={displayProject ? `${displayProject.title} details` : "Project details"}
      maxWidthClass="max-w-3xl"
    >
      {displayProject ? (
        <>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {displayProject.description}
          </p>

          {activeImage ? (
            <div className="relative mt-5 aspect-[16/9] w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
              <ImageWithSkeleton
                src={activeImage}
                alt={`${displayProject.title} preview`}
                fill
                sizes="(min-width: 1280px) 48rem, (min-width: 768px) 80vw, 100vw"
                className="object-cover object-center"
              />
            </div>
          ) : null}

          {imageUrls.length > 1 ? (
            <div className="mt-3 flex flex-wrap gap-2">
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
                      "relative h-14 w-24 overflow-hidden rounded-lg border transition-colors duration-150",
                      isActive
                        ? "border-[var(--color-accent)]"
                        : "border-[var(--color-border)] hover:border-[var(--color-border-hover)]",
                    )}
                  >
                    <ImageWithSkeleton
                      src={imageUrl}
                      alt={`${displayProject.title} preview ${index + 1}`}
                      fill
                      sizes="96px"
                      className="object-cover object-center"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="mt-5 flex items-center gap-2 font-mono text-xs text-[var(--color-text-muted)]">
            <span
              aria-hidden="true"
              className={cn("h-2 w-2 rounded-full", statusDotStyle[displayProject.status])}
            />
            <span>{displayProject.status}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {displayProject.stack.map((item) => (
              <TechIcon
                key={`${displayProject.id}-modal-${item}`}
                name={item}
                skill={displayProject.resolvedStack?.find((s) => s.key === item)}
              />
            ))}
          </div>

          {hasLinks ? (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--color-border)] pt-5">
              {displayProject.githubUrl ? (
                <Link
                  href={displayProject.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  GitHub <FiExternalLink size={14} aria-hidden="true" />
                </Link>
              ) : null}
              {displayProject.liveUrl ? (
                <Link
                  href={displayProject.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  Live <FiExternalLink size={14} aria-hidden="true" />
                </Link>
              ) : null}
              {displayProject.writeupUrl ? (
                <Link
                  href={displayProject.writeupUrl}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  Writeup <FiExternalLink size={14} aria-hidden="true" />
                </Link>
              ) : null}
              {displayProject.devpostUrl ? (
                <Link
                  href={displayProject.devpostUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  Devpost <FiExternalLink size={14} aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </ModalShell>
  );
}
