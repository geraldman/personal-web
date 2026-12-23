"use client";

import { ImageWithSkeleton } from "@/components/ui/ImageWithSkeleton";
import { CertificateData } from "@/types";
import { cn } from "@/lib/utils";

interface CertificateCardProps {
  certificate: CertificateData;
  onOpenDetails?: (certificate: CertificateData) => void;
}

const statusDotTone: Record<CertificateData["status"], string> = {
  completed: "bg-[var(--color-success)]",
  "in-progress": "bg-[var(--color-warning)]",
  planned: "bg-[var(--color-text-muted)]",
};

export function CertificateCard({ certificate, onOpenDetails }: CertificateCardProps) {
  const isInteractive = Boolean(onOpenDetails);

  const content = (
    <>
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
        <div className="relative h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.03]">
          {certificate.previewImage ? (
            <ImageWithSkeleton
              src={certificate.previewImage}
              alt={`${certificate.title} document preview`}
              fill
              sizes="(min-width: 1024px) 41vw, (min-width: 640px) 54vw, 84vw"
              className="object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mono text-xs text-[var(--color-text-muted)]">
              Document preview
            </div>
          )}
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-[var(--color-specular-top)]"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-mono text-xs text-[var(--color-text-muted)]">
            {certificate.issuer}
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
            <span
              aria-hidden="true"
              className={cn("h-1.5 w-1.5 rounded-full", statusDotTone[certificate.status])}
            />
            {certificate.status}
          </span>
        </div>

        <h3 className="mt-1.5 text-lg font-medium leading-snug tracking-[-0.02em] text-[var(--color-text-primary)]">
          {certificate.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {certificate.summary}
        </p>

        <p className="mt-auto pt-4 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
          {certificate.date}
        </p>
      </div>
    </>
  );

  const handleOpenDetails = () => {
    onOpenDetails?.(certificate);
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl apple-surface transition-[border-color,background-color] duration-200 hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)]">
      {isInteractive ? (
        <button
          type="button"
          onClick={handleOpenDetails}
          className="flex flex-1 flex-col rounded-3xl text-left focus-visible:outline-offset-[-2px]"
          aria-label={`View details for ${certificate.title}`}
        >
          {content}
        </button>
      ) : (
        <div className="flex flex-1 flex-col">{content}</div>
      )}
    </article>
  );
}
