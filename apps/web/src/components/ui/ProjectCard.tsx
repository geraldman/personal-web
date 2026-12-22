"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ProjectData } from "@/types";
import { ImageWithSkeleton } from "@/components/ui/ImageWithSkeleton";
import { TechIcon } from "@/components/ui/TechIcon";
import { resolveVideoMimeType } from "@/lib/cms-url";
import { cn } from "@/lib/utils";

interface ProjectCardProps {
  project: ProjectData;
  eagerImage?: boolean;
  onOpenDetails?: (project: ProjectData) => void;
}

const statusDotStyle: Record<ProjectData["status"], string> = {
  live: "bg-[var(--color-success)]",
  "in-progress": "bg-[var(--color-warning)]",
  archived: "bg-[var(--color-text-muted)]",
};

export function ProjectCard({ project, eagerImage = false, onOpenDetails }: ProjectCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const shownStack = project.stack.slice(0, 5);
  const hiddenCount = project.stack.length > 5 ? project.stack.length - 5 : 0;
  const hasHoverMedia = Boolean(project.previewVideo || project.previewGif);
  const primaryImage = project.previewImage ?? project.previewImages?.[0];
  const hasLinks = Boolean(
    project.githubUrl || project.liveUrl || project.writeupUrl || project.devpostUrl,
  );

  const handleOpenDetails = () => {
    onOpenDetails?.(project);
  };

  const handlePreviewStart = () => {
    if (!project.previewVideo || !videoRef.current) {
      return;
    }

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    videoRef.current.currentTime = 0;
    void videoRef.current.play().catch(() => {
      // Static preview remains visible if playback is blocked.
    });
  };

  const handlePreviewStop = () => {
    if (!project.previewVideo || !videoRef.current) {
      return;
    }

    videoRef.current.pause();
    videoRef.current.currentTime = 0;
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl apple-surface transition-[border-color,background-color] duration-200 hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)]">
      <button
        type="button"
        onClick={handleOpenDetails}
        className={cn(
          "flex flex-1 flex-col text-left focus-visible:outline-offset-[-2px]",
          hasLinks ? "rounded-t-3xl" : "rounded-3xl",
        )}
        aria-label={`View details for ${project.title}`}
      >
        <div
          className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)]"
          onMouseEnter={handlePreviewStart}
          onMouseLeave={handlePreviewStop}
          onFocus={handlePreviewStart}
          onBlur={handlePreviewStop}
        >
          <div className="relative h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.03]">
            {primaryImage ? (
              <ImageWithSkeleton
                src={primaryImage}
                alt={`${project.title} preview`}
                fill
                loading={eagerImage ? "eager" : "lazy"}
                sizes="(min-width: 1024px) 41vw, (min-width: 640px) 54vw, 84vw"
                className={cn(
                  "object-cover object-center",
                  hasHoverMedia &&
                    "motion-safe:group-hover:opacity-0 motion-safe:group-focus-within:opacity-0",
                )}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-mono text-xs text-[var(--color-text-muted)]">
                Preview unavailable
              </div>
            )}

            {project.previewGif && !project.previewVideo ? (
              <Image
                src={project.previewGif}
                alt={`${project.title} animated preview`}
                fill
                sizes="(min-width: 1024px) 41vw, (min-width: 640px) 54vw, 84vw"
                unoptimized
                className="pointer-events-none object-cover object-center opacity-0 transition-opacity duration-300 motion-safe:group-hover:opacity-100 motion-safe:group-focus-within:opacity-100"
              />
            ) : null}

            {project.previewVideo ? (
              <video
                ref={videoRef}
                muted
                loop
                playsInline
                preload="metadata"
                poster={primaryImage}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 motion-safe:group-hover:opacity-100 motion-safe:group-focus-within:opacity-100"
              >
                <source
                  src={project.previewVideo}
                  type={resolveVideoMimeType(project.previewVideo)}
                />
              </video>
            ) : null}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-[var(--color-specular-top)]"
          />
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-medium leading-snug tracking-[-0.02em] text-[var(--color-text-primary)]">
              {project.title}
            </h3>
            <span className="inline-flex shrink-0 items-center gap-1.5 pt-1 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
              <span
                aria-hidden="true"
                className={cn("h-1.5 w-1.5 rounded-full", statusDotStyle[project.status])}
              />
              {project.status}
            </span>
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {project.description}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
            {shownStack.map((item) => (
              <TechIcon
                key={`${project.id}-${item}`}
                name={item}
                skill={project.resolvedStack?.find((s) => s.key === item)}
              />
            ))}
            {hiddenCount > 0 ? (
              <span className="inline-flex h-8 items-center px-1.5 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                +{hiddenCount}
              </span>
            ) : null}
          </div>
        </div>
      </button>

      {hasLinks ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[var(--color-border)] px-5 py-0.5 text-sm sm:px-6">
          {project.githubUrl ? (
            <Link
              href={project.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
            >
              GitHub
            </Link>
          ) : null}
          {project.liveUrl ? (
            <Link
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
            >
              Live
            </Link>
          ) : null}
          {project.writeupUrl ? (
            <Link
              href={project.writeupUrl}
              className="inline-flex min-h-[44px] items-center text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
            >
              Writeup
            </Link>
          ) : null}
          {project.devpostUrl ? (
            <Link
              href={project.devpostUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
            >
              Devpost
            </Link>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
