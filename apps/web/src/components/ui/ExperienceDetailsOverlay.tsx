"use client";

import Link from "next/link";
import { FiExternalLink } from "react-icons/fi";
import { ModalShell } from "@/components/ui/ModalShell";
import type { TimelineItem } from "@/types";

type ExperienceDetailsOverlayProps = {
  experience: TimelineItem | null;
  onClose: () => void;
};

export function ExperienceDetailsOverlay({
  experience,
  onClose,
}: ExperienceDetailsOverlayProps) {
  const subtitle = experience
    ? [experience.org, experience.period].filter(Boolean).join(" · ")
    : undefined;

  const isExternal = Boolean(experience?.linkUrl?.startsWith("http"));

  return (
    <ModalShell
      open={Boolean(experience)}
      onClose={onClose}
      title={experience?.title ?? ""}
      subtitle={subtitle || undefined}
      ariaLabel={experience ? `${experience.title} details` : "Experience details"}
      maxWidthClass="max-w-2xl"
    >
      {experience ? (
        <div className="space-y-5">
          {experience.highlights.length > 0 ? (
            <ul className="space-y-3 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
              {experience.highlights.map((highlight, index) => (
                <li key={`${experience.id}-detail-${index}`} className="flex gap-3">
                  <span
                    className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                    aria-hidden="true"
                  />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {experience.linkUrl ? (
            <div className="border-t border-[var(--color-border)] pt-4">
              <Link
                href={experience.linkUrl}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noreferrer" : undefined}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-[border-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:text-[var(--color-accent)]"
              >
                <span>{experience.linkLabel || "View details"}</span>
                <FiExternalLink size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </ModalShell>
  );
}
