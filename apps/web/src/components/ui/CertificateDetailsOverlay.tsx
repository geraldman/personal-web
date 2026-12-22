"use client";

import Link from "next/link";
import { FiExternalLink } from "react-icons/fi";
import { ImageWithSkeleton } from "@/components/ui/ImageWithSkeleton";
import { ModalShell } from "@/components/ui/ModalShell";
import { cn } from "@/lib/utils";
import { CertificateData } from "@/types";

type CertificateDetailsOverlayProps = {
  certificate: CertificateData | null;
  onClose: () => void;
};

const statusDotTone: Record<CertificateData["status"], string> = {
  completed: "bg-[var(--color-success)]",
  "in-progress": "bg-[var(--color-warning)]",
  planned: "bg-[var(--color-text-muted)]",
};

export function CertificateDetailsOverlay({ certificate, onClose }: CertificateDetailsOverlayProps) {
  return (
    <ModalShell
      open={Boolean(certificate)}
      onClose={onClose}
      title={certificate?.title ?? ""}
      subtitle={certificate?.issuer}
      ariaLabel={certificate ? `${certificate.title} details` : "Certificate details"}
      maxWidthClass="max-w-2xl"
    >
      {certificate ? (
        <>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {certificate.summary}
          </p>

          {certificate.previewImage ? (
            <div className="relative mt-5 aspect-[16/9] w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)]">
              <ImageWithSkeleton
                src={certificate.previewImage}
                alt={`${certificate.title} document preview`}
                fill
                sizes="(min-width: 1280px) 42rem, (min-width: 768px) 80vw, 100vw"
                className="object-cover object-center"
              />
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
            <span
              aria-hidden="true"
              className={cn("h-2 w-2 rounded-full", statusDotTone[certificate.status])}
            />
            <span>{certificate.status}</span>
            <span aria-hidden="true">·</span>
            <span>{certificate.date}</span>
          </div>

          {certificate.credentialUrl ? (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--color-border)] pt-5">
              <Link
                href={certificate.credentialUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
              >
                View credential <FiExternalLink size={14} aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </>
      ) : null}
    </ModalShell>
  );
}
