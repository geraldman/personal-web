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
  const [selectedImage, setSelectedImage] = useState<{
    projectId: string;
    index: number;
  } | null>(null);

  const imageUrls = useMemo(() => {
    if (!project) {
      return [];
    }

    if (project.previewImages && project.previewImages.length > 0) {
      return project.previewImages.filter(Boolean);
    }

    return project.previewImage ? [project.previewImage] : [];
  }, [project]);

  const activeImageIndex =
    project && selectedImage?.projectId === project.id ? selectedImage.index : 0;
  const activeImage = imageUrls[activeImageIndex] ?? imageUrls[0];
  const categorySubtitle = project
    ? resolveCategoryLabel(project.category, {
        itemLabel: project.categoryLabel,
        fallbackLabels: CATEGORY_LABELS,
      })
    : undefined;
  const hasLinks = Boolean(
    project &&
      (project.githubUrl || project.liveUrl || project.writeupUrl || project.devpostUrl),
  );

  return (
    <ModalShell
      open={Boolean(project)}
      onClose={onClose}
      title={project?.title ?? ""}
      subtitle={categorySubtitle}
      ariaLabel={project ? `${project.title} details` : "Project details"}
      maxWidthClass="max-w-3xl"
    >
      {project ? (
        <>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {project.description}
          </p>

          {activeImage ? (
            <div className="relative mt-5 aspect-[16/9] w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
              <ImageWithSkeleton
                src={activeImage}
                alt={`${project.title} preview`}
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
                    key={`${project.id}-preview-${index}`}
                    type="button"
                    onClick={() => setSelectedImage({ projectId: project.id, index })}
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
                      alt={`${project.title} preview ${index + 1}`}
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
              className={cn("h-2 w-2 rounded-full", statusDotStyle[project.status])}
            />
            <span>{project.status}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {project.stack.map((item) => (
              <TechIcon
                key={`${project.id}-modal-${item}`}
                name={item}
                skill={project.resolvedStack?.find((s) => s.key === item)}
              />
            ))}
          </div>

          {hasLinks ? (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--color-border)] pt-5">
              {project.githubUrl ? (
                <Link
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  GitHub <FiExternalLink size={14} aria-hidden="true" />
                </Link>
              ) : null}
              {project.liveUrl ? (
                <Link
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  Live <FiExternalLink size={14} aria-hidden="true" />
                </Link>
              ) : null}
              {project.writeupUrl ? (
                <Link
                  href={project.writeupUrl}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
                >
                  Writeup <FiExternalLink size={14} aria-hidden="true" />
                </Link>
              ) : null}
              {project.devpostUrl ? (
                <Link
                  href={project.devpostUrl}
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
