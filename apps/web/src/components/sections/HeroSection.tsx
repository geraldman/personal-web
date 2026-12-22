"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ImageWithSkeleton } from "@/components/ui/ImageWithSkeleton";
import type { CmsSiteProfile } from "@/types";

const DEFAULT_STATUS_MESSAGES = [
  "Available for new opportunities",
  "Engineering detection pipelines & hardened triage",
];

const DEFAULT_PORTRAIT_URL =
  "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/profile/portrait-gerald.webp";

export function HeroSection({ profile }: { profile?: CmsSiteProfile }) {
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
  const subtitle =
    profile?.hero_subtitle ??
    "Software & Security Engineer · Informatics Student.";
  const bio =
    profile?.hero_bio ??
    "I design resilient system architecture and security tooling—from end-to-end telemetry pipelines and detection engines to hardened AI triage workflows and production web apps.";
  const cvUrl = profile?.cv_url ?? "/assets/cv/GeraldManurung.pdf";
  const portraitUrl = profile?.portrait_url ?? DEFAULT_PORTRAIT_URL;

  return (
    <section className="px-5 pt-10 pb-12 sm:px-8 lg:pt-14 lg:pb-14">
      <div className="container-width grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center lg:gap-12">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2.5 text-sm text-[var(--color-text-secondary)]">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-success)]"
              aria-hidden="true"
            />
            <span>{activeStatus}</span>
          </p>

          <h1 className="mt-4 max-w-[18ch] text-[clamp(2.5rem,5vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-balance text-[var(--color-text-primary)]">
            {headline}
          </h1>

          <p className="mt-4 max-w-[58ch] text-lg font-normal leading-snug text-[var(--color-text-primary)]/90 sm:text-xl">
            {subtitle}
          </p>

          <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
            {bio}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button href="/#contact" variant="primary">
              Get in Touch
            </Button>
            <Button href={cvUrl} variant="outlined" download>
              Download CV
            </Button>
            <Button href="/#projects" variant="ghost" className="px-1 sm:px-3">
              Selected Builds
            </Button>
          </div>
        </div>

        <div className="w-full max-w-[14rem] sm:max-w-[16rem] lg:ml-auto lg:max-w-[20rem]">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            <ImageWithSkeleton
              src={portraitUrl}
              alt="Gerald Manurung"
              fill
              priority
              sizes="(min-width: 1024px) 20rem, (min-width: 640px) 16rem, 14rem"
              className="object-cover object-top"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
