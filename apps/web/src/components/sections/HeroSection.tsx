"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TopographyBackground } from "@/components/ui/reactBackground";
import type { CmsSiteProfile } from "@/types";

const DEFAULT_STATUS_MESSAGES = [
  "Available for new opportunities",
  "Currently building Assetra",
];

function computeStatusWidth(message: string): string {
  const maxCh = Math.max(24, message.length + 10);
  return `clamp(12.5rem, 70vw, ${maxCh}ch)`;
}

export function HeroSection({ profile }: { profile?: CmsSiteProfile }) {
  const heroRef = useRef<HTMLElement | null>(null);
  const isHeroInView = useInView(heroRef, { amount: 0.1 });
  const [statusIndex, setStatusIndex] = useState(0);
  const [isHeroReady, setIsHeroReady] = useState(false);

  const statusMessages =
    profile?.hero_status_messages && profile.hero_status_messages.length > 0
      ? profile.hero_status_messages
      : DEFAULT_STATUS_MESSAGES;
  const activeIndex = statusIndex % statusMessages.length;
  const activeStatus = statusMessages[activeIndex] ?? DEFAULT_STATUS_MESSAGES[0];

  useEffect(() => {
    if (statusMessages.length <= 1) return;
    const interval = window.setInterval(() => {
      setStatusIndex((current) => (current + 1) % statusMessages.length);
    }, 5000);

    return () => {
      window.clearInterval(interval);
    };
  }, [statusMessages.length]);

  useEffect(() => {
    const phase = document.documentElement.dataset.appBootPhase;

    if (phase === "capsule" || phase === "normal") {
      setIsHeroReady(true);
      return;
    }

    const handleBootCapsule = () => {
      setIsHeroReady(true);
    };

    window.addEventListener("app:boot-capsule", handleBootCapsule);
    return () => {
      window.removeEventListener("app:boot-capsule", handleBootCapsule);
    };
  }, []);

  const headline = profile?.hero_headline ?? "Hi, I'm Gerald";
  const subtitle =
    profile?.hero_subtitle ??
    "Security-focused Informatics Student & Full-Stack Engineer.";
  const bio =
    profile?.hero_bio ??
    "Full-stack engineer and Google Student Ambassador focused on defensive security. I design resilient, high-performance systems while specializing in AI-driven compliance tool and secure messaging protocols.";
  const cvUrl = profile?.cv_url ?? "/assets/cv/GeraldManurung.pdf";

  return (
    <section ref={heroRef} className="relative isolate min-h-screen overflow-hidden">
      <TopographyBackground
        className="pointer-events-none absolute inset-0 z-0 scale-[1.06]"
        lineCount={15}
        sampleStep={5}
        maxDpr={1.5}
        strokeWidth={1.5}
        lineColor="rgba(120, 120, 120, 0.5)"
        paused={!isHeroReady || !isHeroInView}
      />

      <div className="relative z-20 flex min-h-[100vh] items-center">
        <div className="container-width flex w-full flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
          <p className="animate-hero-fade-in-up mb-4 inline-flex w-fit items-center rounded-full border border-[var(--color-border)] bg-[var(--color-accent-dim)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)] sm:px-4 sm:text-xs sm:tracking-[0.16em]">
            <motion.span
              className="relative inline-flex h-[1.25rem] items-center overflow-hidden"
              animate={{ width: computeStatusWidth(activeStatus) }}
              transition={{ duration: 0.45, ease: [0, 0, 0.2, 1] }}
            >
              <span className="absolute inset-0 flex items-center justify-center gap-2 whitespace-nowrap">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--color-success)] px-1" />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeStatus}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                  >
                    {activeStatus}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.span>
          </p>

          <h1 className="animate-hero-fade-in-up animation-delay-120 text-gradient text-5xl font-semibold leading-[1.05] sm:text-6xl lg:text-7xl xl:text-8xl">
            {headline}
          </h1>

          <p className="animate-hero-fade-in-up animation-delay-240 mt-5 max-w-2xl text-base text-[var(--color-text-secondary)] lg:text-xl">
            {subtitle}
          </p>

          <p className="animate-hero-fade-in-up animation-delay-360 mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base lg:text-lg">
            {bio}
          </p>

          <div className="animate-hero-fade-in-up animation-delay-480 mt-8 flex flex-wrap justify-center gap-3">
            <Button href="/#contact" variant="primary">
              Get in Touch
            </Button>
            <Button href={cvUrl} variant="outlined" download>
              Download CV
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
