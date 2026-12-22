"use client";

import { m, useReducedMotion } from "motion/react";
import { APPLE_EASE, DURATION, VIEWPORT_ONCE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface RevealMaskProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "span";
}

export function RevealMask({
  children,
  delay = 0,
  className,
  as = "div",
}: RevealMaskProps) {
  const prefersReducedMotion = useReducedMotion();
  const initial = prefersReducedMotion
    ? { opacity: 1, y: 0 }
    : { opacity: 0, y: "100%" };
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: DURATION.slow, delay, ease: APPLE_EASE };
  const outerClassName = cn(
    as === "span" && "block",
    "overflow-hidden pb-3 -mb-3 pr-2 -mr-2",
    className,
  );

  if (as === "span") {
    return (
      <span className={outerClassName}>
        <m.span
          className="block"
          initial={initial}
          whileInView={{ opacity: 1, y: "0%" }}
          viewport={VIEWPORT_ONCE}
          transition={transition}
        >
          {children}
        </m.span>
      </span>
    );
  }

  return (
    <div className={outerClassName}>
      <m.div
        initial={initial}
        whileInView={{ opacity: 1, y: "0%" }}
        viewport={VIEWPORT_ONCE}
        transition={transition}
      >
        {children}
      </m.div>
    </div>
  );
}

interface RevealFadeProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

export function RevealFade({
  children,
  delay = 0,
  y = 18,
  className,
}: RevealFadeProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <m.div
      className={className}
      initial={
        prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: DURATION.base, delay, ease: APPLE_EASE }
      }
    >
      {children}
    </m.div>
  );
}
