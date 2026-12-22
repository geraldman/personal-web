import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";
import { RevealFade } from "@/components/motion/Reveal";
import { SpotlightSurface } from "@/components/motion/SpotlightSurface";
import type { CmsSiteProfile } from "@/types";

const DEFAULT_PARAGRAPHS = [
  "My approach is simple: ship value quickly, but never at the expense of trust. I like hard problems where architecture, usability, and security all compete for space.",
  "I combine product-minded development with defensive security engineering to design systems that are fast, maintainable, and hard to exploit.",
];

function splitOpeningSentence(text: string): {
  lead: string | null;
  rest: string;
} {
  const idx = text.indexOf(". ");
  if (idx <= 0) {
    return { lead: null, rest: text };
  }
  return {
    lead: text.slice(0, idx + 1),
    rest: text.slice(idx + 1),
  };
}

export function AboutSection({
  profile,
  securityValues,
}: {
  profile?: CmsSiteProfile;
  securityValues?: string[];
}) {
  const principles = securityValues ?? profile?.security_values ?? [];
  const title = profile?.home_about_title ?? "Engineer first. Security always.";
  const paragraphs =
    profile?.home_about_paragraphs && profile.home_about_paragraphs.length > 0
      ? profile.home_about_paragraphs
      : DEFAULT_PARAGRAPHS;

  return (
    <section
      id="about"
      className="scroll-mt-[var(--nav-height)] border-t border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-5 py-12 sm:px-8 lg:py-16"
    >
      <div className="container-width">
        <div
          className={
            principles.length > 0
              ? "grid gap-4 lg:grid-cols-2 lg:items-stretch"
              : "grid gap-4"
          }
        >
          <SpotlightSurface className="flex h-full min-w-0 flex-col rounded-3xl p-6 sm:p-8">
            <RevealFade className="relative z-10 flex h-full flex-col justify-between gap-6">
              <div>
                <h2 className="font-display text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.05] tracking-[0.02em] text-balance text-[var(--color-text-primary)]">
                  {title}
                </h2>

                <div className="mt-4 max-w-[54ch] space-y-3 text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
                  {paragraphs.map((paragraph, idx) => {
                    if (idx === 0) {
                      const { lead, rest } = splitOpeningSentence(paragraph);
                      if (lead) {
                        return (
                          <p key={idx}>
                            <span className="text-[var(--color-text-primary)]">
                              {lead}
                            </span>
                            {rest}
                          </p>
                        );
                      }
                    }
                    return <p key={idx}>{paragraph}</p>;
                  })}
                </div>
              </div>

              <Link
                href="/about"
                className="group inline-flex min-h-[44px] w-fit items-center gap-1.5 text-sm font-medium text-[var(--color-text-primary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
              >
                <span>More about me</span>
                <FiArrowUpRight
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--color-text-muted)] transition-[transform,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)] motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
                />
              </Link>
            </RevealFade>
          </SpotlightSurface>

          {principles.length > 0 ? (
            <div className="flex min-w-0 flex-col">
              <h3 className="sr-only">Engineering principles</h3>
              <ul className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-4">
                {principles.map((value, idx) => {
                  const separatorIndex = value.indexOf(" — ");
                  const hasLead = separatorIndex > 0;
                  const lead = hasLead ? value.slice(0, separatorIndex) : null;
                  const rawDetail = hasLead
                    ? value.slice(separatorIndex + 3)
                    : value;
                  const detail =
                    hasLead && rawDetail.length > 0
                      ? rawDetail.charAt(0).toUpperCase() + rawDetail.slice(1)
                      : rawDetail;

                  return (
                    <SpotlightSurface
                      key={`${value}-${idx}`}
                      as="li"
                      className="flex h-full min-w-0 flex-col justify-center rounded-2xl px-5 py-4"
                    >
                      <RevealFade
                        delay={Math.min(idx * 0.06, 0.24)}
                        y={14}
                        className="relative z-10 flex flex-col gap-1.5"
                      >
                        {lead ? (
                          <>
                            <p className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug tracking-[-0.015em] text-[var(--color-text-primary)]">
                              <span
                                className="mt-[0.46em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                                aria-hidden="true"
                              />
                              <span>{lead}</span>
                            </p>
                            <p className="pl-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                              {detail}
                            </p>
                          </>
                        ) : (
                          <p className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                            <span
                              className="mt-[0.5em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                              aria-hidden="true"
                            />
                            <span>{detail}</span>
                          </p>
                        )}
                      </RevealFade>
                    </SpotlightSurface>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
