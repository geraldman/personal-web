"use client";

import { useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { FiExternalLink } from "react-icons/fi";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ExperienceDetailsOverlay } from "@/components/ui/ExperienceDetailsOverlay";
import { ImageWithSkeleton } from "@/components/ui/ImageWithSkeleton";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";
import type { CmsAboutSection, CmsSiteProfile, TimelineItem } from "@/types";

const MARKDOWN_COMPONENTS = {
  h1: (props: React.ComponentPropsWithoutRef<"h1">) => (
    <h3
      className="mt-6 text-xl font-semibold tracking-[-0.015em] text-[var(--color-text-primary)]"
      {...props}
    />
  ),
  h2: (props: React.ComponentPropsWithoutRef<"h2">) => (
    <h4
      className="mt-5 text-lg font-semibold tracking-[-0.015em] text-[var(--color-text-primary)]"
      {...props}
    />
  ),
  h3: (props: React.ComponentPropsWithoutRef<"h3">) => (
    <h5
      className="mt-4 text-base font-semibold text-[var(--color-text-primary)]"
      {...props}
    />
  ),
  p: (props: React.ComponentPropsWithoutRef<"p">) => (
    <p
      className="mt-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)] first:mt-0 sm:text-base"
      {...props}
    />
  ),
  a: (props: React.ComponentPropsWithoutRef<"a">) => (
    <a
      className="text-[var(--color-text-primary)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--color-accent)]"
      target="_blank"
      rel="noreferrer"
      {...props}
    />
  ),
  ul: (props: React.ComponentPropsWithoutRef<"ul">) => (
    <ul
      className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base"
      {...props}
    />
  ),
  ol: (props: React.ComponentPropsWithoutRef<"ol">) => (
    <ol
      className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base"
      {...props}
    />
  ),
  blockquote: (props: React.ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote
      className="mt-4 border-l-2 border-[var(--color-border-hover)] pl-4 text-[15px] leading-relaxed text-[var(--color-text-muted)]"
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
    <div id="detailed-about" className="bg-[var(--color-bg)]">
      <section className="px-5 pt-10 pb-14 sm:px-8 lg:pt-14 lg:pb-16">
        <div className="container-width grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start lg:gap-14">
          <div className="min-w-0">
            <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-balance text-[var(--color-text-primary)]">
              {profile.detailed_about_title}
            </h1>

            <div className="mt-6 max-w-[62ch] space-y-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
              {profile.detailed_about_paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="relative mx-auto aspect-[4/5] w-full max-w-[20rem] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] lg:mx-0 lg:ml-auto lg:max-w-[22rem]">
            <ImageWithSkeleton
              src={profile.portrait_url}
              alt={`${profile.owner_name} portrait`}
              fill
              sizes="(min-width: 1024px) 22rem, 20rem"
              className="object-cover object-top"
              priority
            />
          </div>
        </div>
      </section>

      {sections.map((section) => (
        <section
          key={section.id}
          className="border-t border-[var(--color-border)] px-5 py-14 sm:px-8 lg:py-16"
        >
          <div className="container-width">
            <SectionHeader
              title={section.title}
              description={section.description ?? undefined}
            />

            {section.layout_type === "timeline" ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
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
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveExperience(timelineItem)}
                      aria-label={`View details for ${item.title}`}
                      className="group flex h-full min-h-[44px] flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)]"
                    >
                      {item.period ? (
                        <span className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                          {item.period}
                        </span>
                      ) : null}
                      <h3 className="mt-2 text-lg font-medium leading-[1.3] tracking-[-0.015em] text-[var(--color-text-primary)] transition-colors duration-150 group-hover:text-[var(--color-accent)]">
                        {item.title}
                      </h3>
                      {item.subtitle ? (
                        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                          {item.subtitle}
                        </p>
                      ) : null}
                      {item.highlights.length > 0 ? (
                        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                          {item.highlights.slice(0, 2).map((highlight, index) => (
                            <li key={`${item.id}-${index}`} className="flex gap-2.5">
                              <span
                                className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                                aria-hidden="true"
                              />
                              <span className="line-clamp-2">{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {item.highlights.length > 2 ? (
                        <span className="mt-auto pt-4 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                          +{item.highlights.length - 2} more
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {section.layout_type === "cards" ? (
              <div className="grid gap-5 md:grid-cols-2">
                {section.items.map((item) => {
                  const isExternal = Boolean(item.link_url?.startsWith("http"));

                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-[border-color] duration-150 hover:border-[var(--color-border-hover)]"
                    >
                      <div>
                        {item.period ? (
                          <p className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                            {item.period}
                          </p>
                        ) : null}
                        <h3 className="mt-2 text-lg font-medium leading-[1.3] tracking-[-0.015em] text-[var(--color-text-primary)]">
                          {item.title}
                        </h3>
                        {item.subtitle ? (
                          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                            {item.subtitle}
                          </p>
                        ) : null}
                        {item.highlights.length > 0 ? (
                          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                            {item.highlights.map((highlight, index) => (
                              <li key={`${item.id}-h-${index}`} className="flex gap-2.5">
                                <span
                                  className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                                  aria-hidden="true"
                                />
                                <span>{highlight}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>

                      {item.link_url ? (
                        <div className="mt-5">
                          <Link
                            href={item.link_url}
                            target={isExternal ? "_blank" : undefined}
                            rel={isExternal ? "noreferrer" : undefined}
                            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
                          >
                            <span>{item.link_label || "View Link"}</span>
                            <FiExternalLink size={14} aria-hidden="true" />
                          </Link>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : null}

            {section.layout_type === "markdown" ? (
              <div className="max-w-[65ch]">
                <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                  {section.body_markdown ?? ""}
                </ReactMarkdown>
              </div>
            ) : null}
          </div>
        </section>
      ))}

      <ExperienceDetailsOverlay experience={activeExperience} onClose={handleCloseOverlay} />
    </div>
  );
}
