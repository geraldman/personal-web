import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { getStatTicker } from "@/lib/constants";
import type { CmsSiteProfile, StatTickerIcon } from "@/types";
import { ReactNode } from "react";
import Image from "next/image";
import { FiActivity, FiCode, FiFolder, FiGitCommit } from "react-icons/fi";

const statIconClassName = "h-4 w-4 text-[var(--color-accent)]";

const STAT_ICON_MAP: Record<StatTickerIcon, ReactNode> = {
  projects: <FiFolder className={statIconClassName} aria-hidden="true" />,
  years: <FiCode className={statIconClassName} aria-hidden="true" />,
  commits: <FiGitCommit className={statIconClassName} aria-hidden="true" />,
  certificates: <FiActivity className={statIconClassName} aria-hidden="true" />,
};

export async function AboutSection({ profile }: { profile?: CmsSiteProfile }) {
  const statTicker = await getStatTicker(profile?.static_stats);
  const title = profile?.home_about_title ?? "Engineer first. Security always.";
  const paragraphs =
    profile?.home_about_paragraphs && profile.home_about_paragraphs.length > 0
      ? profile.home_about_paragraphs
      : [
          "My approach is simple: ship value quickly, but never at the expense of trust. I like hard problems where architecture, usability, and security all compete for space.",
          "I combine product-minded development with defensive security engineering to design systems that are fast, maintainable, and hard to exploit.",
        ];
  const portraitUrl =
    profile?.portrait_url ??
    "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/profile/portrait-gerald.webp";

  return (
    <AnimatedSection id="about" className="bg-[var(--color-bg-secondary)]">
      <div className="container-width grid gap-10 lg:grid-cols-5">
        <div className="order-last lg:order-first lg:col-span-3">
          <SectionHeader label="about" title={title} />
          {paragraphs.map((paragraph, idx) => (
            <p
              key={idx}
              className="mb-5 max-w-2xl text-sm text-[var(--color-text-secondary)] lg:text-base"
            >
              {paragraph}
            </p>
          ))}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {statTicker.map((fact) => (
              <div
                key={fact.id}
                className="group relative overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-6 transition-all duration-300 hover:border-[var(--color-accent)]/50 hover:shadow-2xl hover:shadow-[var(--color-accent-dim)]"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-accent-dim)]">
                  {STAT_ICON_MAP[fact.icon]}
                </div>
                <p className="font-mono text-lg uppercase tracking-[0.08em] text-[var(--color-text-primary)]">
                  {fact.value}
                </p>
                <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                  {fact.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="order-first flex align-middle lg:order-last lg:col-span-2">
          <div className="relative mx-auto flex w-full max-w-[16.5rem] overflow-hidden rounded-3xl transition-colors duration-[250ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] hover:border-[var(--color-text-primary)] sm:max-w-[19rem] md:max-w-[22rem] lg:mx-0 lg:max-w-none">
            <div className="relative aspect-[9/10] w-full">
              <Image
                src={portraitUrl}
                alt="Gerald portrait"
                fill
                sizes="(min-width: 1024px) 30vw, (min-width: 768px) 22rem, (min-width: 640px) 19rem, 16.5rem"
                className="cursor-pointer object-cover object-center grayscale transition-all duration-500 ease-in-out hover:grayscale-0"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}
