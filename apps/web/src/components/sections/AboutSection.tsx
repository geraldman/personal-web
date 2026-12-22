import Link from "next/link";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { getStatTicker } from "@/lib/constants";
import type { CmsSiteProfile } from "@/types";

export async function AboutSection({
  profile,
  securityValues,
}: {
  profile?: CmsSiteProfile;
  securityValues?: string[];
}) {
  const principles = securityValues ?? profile?.security_values ?? [];
  const statTicker = await getStatTicker(profile?.static_stats);
  const title = profile?.home_about_title ?? "Engineer first. Security always.";
  const paragraphs =
    profile?.home_about_paragraphs && profile.home_about_paragraphs.length > 0
      ? profile.home_about_paragraphs
      : [
          "My approach is simple: ship value quickly, but never at the expense of trust. I like hard problems where architecture, usability, and security all compete for space.",
          "I combine product-minded development with defensive security engineering to design systems that are fast, maintainable, and hard to exploit.",
        ];

  return (
    <section
      id="about"
      className="scroll-mt-[var(--nav-height)] border-t border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-5 py-10 sm:px-8 lg:py-14"
    >
      <div className="container-width">
        <SectionHeader
          title={title}
          className="mb-6"
          action={
            <Link
              href="/about"
              className="inline-flex min-h-[44px] items-center px-1 text-sm font-medium text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
            >
              More about me
            </Link>
          }
        />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-12">
          <div className="min-w-0 max-w-[54ch] space-y-3.5 text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-[15px]">
            {paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          {principles.length > 0 ? (
            <div className="min-w-0 border-t border-[var(--color-border)] pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
                Engineering principles
              </h3>
              <ul className="mt-3.5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {principles.map((value, idx) => {
                  const separatorIndex = value.indexOf(" — ");
                  const hasLead = separatorIndex > 0;
                  const lead = hasLead ? value.slice(0, separatorIndex) : null;
                  const detail = hasLead ? value.slice(separatorIndex + 3) : value;

                  return (
                    <li key={`${value}-${idx}`} className="min-w-0">
                      {lead ? (
                        <>
                          <p className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)]">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                              aria-hidden="true"
                            />
                            <span>{lead}</span>
                          </p>
                          <p className="mt-1 pl-3.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                            {detail}
                          </p>
                        </>
                      ) : (
                        <p className="flex items-start gap-2 text-sm leading-snug text-[var(--color-text-secondary)]">
                          <span
                            className="mt-[0.48em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
                            aria-hidden="true"
                          />
                          <span>{detail}</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--color-border)] pt-6 sm:grid-cols-4">
          {statTicker.map((fact) => (
            <div key={fact.id} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-xs leading-snug text-[var(--color-text-muted)]">
                {fact.description}
              </dt>
              <dd className="font-mono text-2xl font-semibold tabular-nums text-[var(--color-text-primary)]">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
