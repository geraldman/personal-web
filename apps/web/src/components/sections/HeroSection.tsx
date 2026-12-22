"use client";

import { m, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { ParallaxFrame } from "@/components/motion/ParallaxFrame";
import { RoleTypewriter } from "@/components/motion/RoleTypewriter";
import { Button } from "@/components/ui/Button";
import { ImageWithSkeleton } from "@/components/ui/ImageWithSkeleton";
import { APPLE_EASE } from "@/lib/motion";
import type { CmsSiteProfile, StatTickerItem } from "@/types";

const DEFAULT_STATUS_MESSAGES = [
  "Available for new opportunities",
  "Engineering detection pipelines & hardened triage",
];

const DEFAULT_PORTRAIT_URL = "/assets/gerald-potrait.png";

const HERO_ROLES = ["Software Engineer", "Security Engineer"] as const;

const DEFAULT_STATS: StatTickerItem[] = [
  {
    id: "projects",
    value: "7+",
    description: "Shipped projects",
    icon: "projects",
  },
  {
    id: "years",
    value: "2+",
    description: "Years building",
    icon: "years",
  },
  {
    id: "commits",
    value: "—",
    description: "GitHub commits",
    icon: "commits",
  },
  {
    id: "certificates",
    value: "99%",
    description: "Uptime target",
    icon: "certificates",
  },
];

function parseCredentialLine(subtitle?: string): string | null {
  if (subtitle === undefined) {
    return "Informatics Student @ President University";
  }

  const trimmed = subtitle.trim();
  if (!trimmed) return null;

  const dotIndex = trimmed.indexOf("·");
  if (dotIndex !== -1) {
    const segment = trimmed.slice(dotIndex + 1).trim();
    return segment.length > 0 ? segment : null;
  }

  if (trimmed.replace(/\.$/, "").toLowerCase() === "software & security engineer") {
    return null;
  }

  return trimmed;
}

export function HeroSection({
  profile,
  stats,
}: {
  profile?: CmsSiteProfile;
  stats?: StatTickerItem[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const [statusIndex, setStatusIndex] = useState(0);

  const statusMessages =
    profile?.hero_status_messages && profile.hero_status_messages.length > 0
      ? profile.hero_status_messages
      : DEFAULT_STATUS_MESSAGES;
  const activeStatus =
    statusMessages[statusIndex % statusMessages.length] ??
    DEFAULT_STATUS_MESSAGES[0];

  useEffect(() => {
    if (statusMessages.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => {
      setStatusIndex((current) => (current + 1) % statusMessages.length);
    }, 5000);

    return () => {
      window.clearInterval(interval);
    };
  }, [statusMessages.length]);

  const headline = profile?.hero_headline ?? "Hi, I'm Gerald";
  const credentialLine = parseCredentialLine(profile?.hero_subtitle);
  const bio =
    profile?.hero_bio ??
    "I design resilient system architecture and security tooling—from end-to-end telemetry pipelines and detection engines to hardened AI triage workflows and production web apps.";
  const cvUrl = profile?.cv_url ?? "/assets/cv/GeraldManurung.pdf";
  const portraitUrl = profile?.portrait_url ?? DEFAULT_PORTRAIT_URL;
  const displayStats = stats && stats.length > 0 ? stats : DEFAULT_STATS;
  const enterFromTop = (offsetY: number, delay: number, duration = 0.52) => ({
    initial: prefersReducedMotion
      ? { opacity: 1, y: 0 }
      : { opacity: 0, y: -offsetY },
    animate: { opacity: 1, y: 0 },
    transition: prefersReducedMotion
      ? { duration: 0 }
      : { duration, delay, ease: APPLE_EASE },
  });

  return (
    <section className="relative overflow-x-clip bg-[var(--color-bg)] px-5 pt-8 pb-8 sm:px-8 sm:pt-10 lg:pt-12 lg:pb-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 58% at 76% 36%, rgba(255, 255, 255, 0.045) 0%, rgba(255, 255, 255, 0.014) 46%, transparent 76%)",
        }}
      />

      <div className="container-width relative">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center lg:gap-10">
          <div className="min-w-0">
            <m.div {...enterFromTop(18, 0, 0.52)}>
              <p className="inline-flex items-center gap-2.5 text-sm text-[var(--color-text-secondary)]">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-success)]"
                  aria-hidden="true"
                />
                <span>{activeStatus}</span>
              </p>

              <h1 className="font-display mt-4 text-[var(--color-text-primary)]">
                <span className="block text-[clamp(2.9rem,5.6vw,5rem)] font-normal leading-[0.98] tracking-[0.025em] text-balance">
                  {headline}
                </span>
                <span className="mt-1 block">
                  <RoleTypewriter
                    roles={HERO_ROLES}
                    srText="Software & Security Engineer"
                    className="text-[clamp(2.25rem,5.2vw,4.65rem)] font-normal italic leading-[1.04] tracking-[0.03em] text-[var(--color-text-primary)]"
                  />
                </span>
              </h1>
            </m.div>

            <m.div {...enterFromTop(14, 0.08, 0.5)}>
              {credentialLine ? (
                <p className="mt-4 max-w-[54ch] text-base font-medium leading-snug text-[var(--color-text-primary)]/90 sm:text-lg">
                  {credentialLine}
                </p>
              ) : null}

              <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
                {bio}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button href="/#contact" variant="primary">
                  <span>Get in Touch</span>
                  <FiArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Button>
                <Button href={cvUrl} variant="outlined" download>
                  Download CV
                </Button>
                <Button href="/#projects" variant="ghost" className="px-1 sm:px-3">
                  Selected Builds
                </Button>
              </div>
            </m.div>
          </div>

          <m.div
            {...enterFromTop(18, 0, 0.52)}
            className="mx-auto w-full max-w-[15rem] sm:max-w-[17rem] lg:mx-0 lg:ml-auto lg:max-w-[19rem]"
          >
            <ParallaxFrame
              offset={[-8, 12]}
              scaleRange={[1.015, 0.99]}
              className="w-full"
            >
              <div className="apple-surface relative aspect-[4/5] w-full overflow-hidden rounded-3xl">
                <ImageWithSkeleton
                  src={portraitUrl}
                  alt="Gerald Manurung"
                  fill
                  priority
                  sizes="(min-width: 1024px) 19rem, (min-width: 640px) 17rem, 15rem"
                  className="object-cover object-[48%_22%]"
                />
                <div
                  aria-hidden="true"
                  className="apple-specular-top pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/12"
                />
              </div>
            </ParallaxFrame>
          </m.div>
        </div>

        <m.div {...enterFromTop(12, 0.15, 0.48)}>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--color-border)] pt-6 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-[var(--color-border)] lg:mt-9">
            {displayStats.map((stat) => (
              <div
                key={stat.id}
                className="flex min-w-0 flex-col-reverse justify-end sm:px-6 sm:first:pl-0 sm:last:pr-0"
              >
                <dt className="mt-1.5 font-mono text-[11px] uppercase leading-snug tracking-[0.08em] text-[var(--color-text-muted)]">
                  {stat.description}
                </dt>
                <dd className="text-[clamp(1.75rem,2.6vw,2.35rem)] font-semibold leading-[1.05] tracking-[-0.03em] tabular-nums text-[var(--color-text-primary)]">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </m.div>
      </div>
    </section>
  );
}
