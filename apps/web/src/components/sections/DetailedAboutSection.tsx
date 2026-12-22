"use client";

import { useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { FiExternalLink } from "react-icons/fi";
import { RevealFade, RevealMask } from "@/components/motion/Reveal";
import { SpotlightSurface } from "@/components/motion/SpotlightSurface";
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
      className="break-words rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--color-text-primary)]"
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
      <section className="px-5 pt-10 pb-14 sm:px-8 lg:pt-16 lg:pb-20">
        <div className="container-width grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center lg:gap-14">
          <div className="min-w-0">
            <RevealMask>
              <h1 className="font-display text-[clamp(2.6rem,5vw,4.25rem)] font-normal leading-[1.02] tracking-[-0.02em] text-balance text-[var(--color-text-primary)]">
                {profile.detailed_about_title}
              </h1>
            </RevealMask>

            <RevealFade delay={0.08}>
              <div className="mt-6 max-w-[60ch] space-y-4 text-[15px] leading-[1.65] text-[var(--color-text-secondary)] sm:text-[17px]">
                {profile.detailed_about_paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </RevealFade>
          </div>

          <RevealFade delay={0.12} className="min-w-0">
            <div className="apple-surface relative mx-auto aspect-[4/5] w-full max-w-[18rem] overflow-hidden rounded-3xl sm:max-w-[20rem] lg:mx-0 lg:ml-auto lg:max-w-[22rem]">
              <ImageWithSkeleton
                src={profile.portrait_url}
                alt={`${profile.owner_name} portrait`}
                fill
                sizes="(min-width: 1024px) 22rem, 20rem"
                className="object-cover object-top brightness-[0.94] contrast-[1.04] saturate-[0.94]"
                priority
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse 72% 72% at 50% 38%, transparent 45%, rgba(0, 0, 0, 0.52) 100%), linear-gradient(to top, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.12) 28%, transparent 52%)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10"
              />
            </div>
          </RevealFade>
        </div>
      </section>

      {sections.map((section) => (
        <section
          key={section.id}
          className="border-t border-[var(--color-border)] px-5 py-14 sm:px-8 lg:py-20"
        >
          <div className="container-width">
            <SectionHeader
              title={section.title}
              description={section.description ?? undefined}
            />

            {section.layout_type === "timeline" ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
                {section.items.map((item, idx) => {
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
                    <RevealFade
                      key={item.id}
                      delay={Math.min(idx * 0.05, 0.2)}
                      className="h-full"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveExperience(timelineItem)}
                        aria-label={`View details for ${item.title}`}
                        className="apple-surface group flex h-full min-h-[44px] w-full flex-col rounded-2xl p-5 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)] sm:rounded-3xl sm:p-6"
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
                    </RevealFade>
                  );
                })}
              </div>
            ) : null}

            {section.layout_type === "cards" ? (
              <div className="grid gap-5 md:grid-cols-2">
                {section.items.map((item, idx) => {
                  const isExternal = Boolean(item.link_url?.startsWith("http"));

                  return (
                    <RevealFade
                      key={item.id}
                      delay={Math.min(idx * 0.05, 0.2)}
                      className="h-full"
                    >
                      <SpotlightSurface
                        as="article"
                        className="flex h-full flex-col justify-between p-6 transition-[border-color] duration-150 hover:border-[var(--color-border-hover)] sm:p-7"
                      >
                        <div className="relative z-10">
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
                          <div className="relative z-10 mt-5">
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
                      </SpotlightSurface>
                    </RevealFade>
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
