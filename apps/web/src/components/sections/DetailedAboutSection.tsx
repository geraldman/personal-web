"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { FiExternalLink } from "react-icons/fi";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ExperienceDetailsOverlay } from "@/components/ui/ExperienceDetailsOverlay";
import type { CmsAboutSection, CmsSiteProfile, TimelineItem } from "@/types";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";

const MARKDOWN_COMPONENTS = {
  h1: (props: React.ComponentPropsWithoutRef<"h1">) => (
    <h3 className="mt-6 text-xl font-semibold text-[var(--color-text-primary)]" {...props} />
  ),
  h2: (props: React.ComponentPropsWithoutRef<"h2">) => (
    <h4 className="mt-5 text-lg font-semibold text-[var(--color-text-primary)]" {...props} />
  ),
  h3: (props: React.ComponentPropsWithoutRef<"h3">) => (
    <h5 className="mt-4 text-base font-semibold text-[var(--color-text-primary)]" {...props} />
  ),
  p: (props: React.ComponentPropsWithoutRef<"p">) => (
    <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)] lg:text-base" {...props} />
  ),
  a: (props: React.ComponentPropsWithoutRef<"a">) => (
    <a
      className="text-[var(--color-text-primary)] underline hover:text-[var(--color-accent)]"
      target="_blank"
      rel="noreferrer"
      {...props}
    />
  ),
  ul: (props: React.ComponentPropsWithoutRef<"ul">) => (
    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[var(--color-text-secondary)]" {...props} />
  ),
  ol: (props: React.ComponentPropsWithoutRef<"ol">) => (
    <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-[var(--color-text-secondary)]" {...props} />
  ),
  blockquote: (props: React.ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote
      className="mt-3 border-l-2 border-[var(--color-border-hover)] pl-4 text-sm text-[var(--color-text-muted)]"
      {...props}
    />
  ),
  code: (props: React.ComponentPropsWithoutRef<"code">) => (
    <code
      className="rounded bg-[var(--color-surface-hover)] px-1.5 py-0.5 font-mono text-xs text-[var(--color-text-primary)]"
      {...props}
    />
  ),
};

export function DetailedAboutSection({
  profile,
  sections,
}: {
  profile: CmsSiteProfile;
  sections: CmsAboutSection[];
}) {
  const [activeExperience, setActiveExperience] = useState<TimelineItem | null>(null);

  const { handleCloseOverlay } = useOverlayHistory({
    activeItem: activeExperience,
    setActiveItem: setActiveExperience,
    paramName: "experience",
  });

  return (
    <AnimatedSection id="detailed-about" className="bg-[var(--color-bg-secondary)]">
      <div className="container-width grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <SectionHeader label="about" title={profile.detailed_about_title} />

          <div className="space-y-5 text-sm text-[var(--color-text-secondary)] lg:text-base">
            {profile.detailed_about_paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>

        <div className="flex items-start justify-center lg:justify-end">
          <div className="relative w-full max-w-[18rem] overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] sm:max-w-[20rem] lg:max-w-none">
            <div className="relative aspect-[9/10] w-full">
              <Image
                src={profile.portrait_url}
                alt="Gerald portrait"
                fill
                sizes="(min-width: 1024px) 30vw, (min-width: 768px) 20rem, 18rem"
                className="object-cover object-top"
                priority
              />
            </div>
          </div>
        </div>
      </div>

      {sections.map((section) => (
        <div key={section.id} className="container-width mt-12">
          <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 md:p-8">
            <SectionHeader
              label={section.eyebrow_label}
              title={section.title}
              description={section.description ?? undefined}
            />

            {section.layout_type === "timeline" && (
              <div className="relative mt-10">
                <div
                  className="absolute left-3 top-0 h-full w-px bg-[var(--color-border)] lg:left-0 lg:top-6 lg:h-px lg:w-full"
                  aria-hidden="true"
                />
                <div className="space-y-8 lg:grid lg:grid-cols-4 lg:gap-6 lg:space-y-0">
                  {section.items.map((item) => {
                    const timelineItem: TimelineItem = {
                      id: item.id,
                      title: item.title,
                      org: item.subtitle ?? "",
                      period: item.period ?? "",
                      highlights: item.highlights,
                      linkUrl: item.link_url ?? undefined,
                      linkLabel: item.link_label ?? undefined,
                    };

                    return (
                      <div
                        key={item.id}
                        className="relative pl-10 lg:flex lg:h-full lg:flex-col lg:pl-0 lg:pt-12"
                      >
                        <span
                          className="absolute left-[6px] top-1.5 h-3 w-3 rounded-full border border-[var(--color-border-hover)] bg-[var(--color-accent)] lg:left-1/2 lg:top-6 lg:-translate-x-1/2 lg:-translate-y-1/2"
                          aria-hidden="true"
                        />
                        <div className="glass flex flex-1 flex-col rounded-2xl p-4 transition-transform duration-200 hover:scale-[1.02] hover:border-[var(--color-border-hover)]">
                          <button
                            type="button"
                            onClick={() => setActiveExperience(timelineItem)}
                            className="flex w-full flex-1 flex-col rounded-xl text-left outline-none focus:outline-none focus-visible:outline-none"
                            aria-label={`View details for ${item.title}`}
                          >
                            {item.period && (
                              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                                {item.period}
                              </p>
                            )}
                            <h3 className="mt-2 text-lg font-semibold text-[var(--color-text-primary)]">
                              {item.title}
                            </h3>
                            {item.subtitle && (
                              <p className="mt-1 truncate text-sm text-[var(--color-text-secondary)]">
                                {item.subtitle}
                              </p>
                            )}
                            <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
                              {item.highlights.slice(0, 2).map((highlight, index) => (
                                <li key={`${item.id}-${index}`} className="flex gap-2">
                                  <span
                                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                                    aria-hidden="true"
                                  />
                                  <span className="line-clamp-2">{highlight}</span>
                                </li>
                              ))}
                            </ul>
                            {item.highlights.length > 2 ? (
                              <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                                +{item.highlights.length - 2} more
                              </p>
                            ) : null}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {section.layout_type === "cards" && (
              <div className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-6">
                {section.items.map((item) => (
                  <article
                    key={item.id}
                    className="glass flex flex-col justify-between rounded-2xl p-5 transition-colors duration-200 hover:border-[var(--color-border-hover)]"
                  >
                    <div>
                      {item.period && (
                        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                          {item.period}
                        </p>
                      )}
                      <h3 className="mt-2 text-lg font-semibold text-[var(--color-text-primary)]">
                        {item.title}
                      </h3>
                      {item.subtitle && (
                        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                          {item.subtitle}
                        </p>
                      )}
                      {item.highlights.length > 0 && (
                        <ul className="mt-4 space-y-2 text-sm text-[var(--color-text-secondary)]">
                          {item.highlights.map((highlight, index) => (
                            <li key={`${item.id}-h-${index}`} className="flex gap-2">
                              <span
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                                aria-hidden="true"
                              />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {item.link_url && (
                      <div className="mt-5">
                        <Link
                          href={item.link_url}
                          target={item.link_url.startsWith("http") ? "_blank" : undefined}
                          rel={item.link_url.startsWith("http") ? "noreferrer" : undefined}
                          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-accent)]"
                        >
                          {item.link_label || "View Link"} <FiExternalLink size={14} />
                        </Link>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            {section.layout_type === "markdown" && (
              <div className="mt-6 max-w-3xl">
                <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                  {section.body_markdown ?? ""}
                </ReactMarkdown>
              </div>
            )}
          </div>
        </div>
      ))}

      <ExperienceDetailsOverlay experience={activeExperience} onClose={handleCloseOverlay} />
    </AnimatedSection>
  );
}
