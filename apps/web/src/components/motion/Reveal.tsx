"use client";

import { useRef } from "react";
import { m, useInView, useReducedMotion } from "motion/react";
import { APPLE_EASE, DURATION } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface RevealMaskProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "span";
  immediate?: boolean;
}

export function RevealMask({
  children,
  delay = 0,
  className,
  as = "div",
  immediate = false,
}: RevealMaskProps) {
  const prefersReducedMotion = useReducedMotion();
  const outerDivRef = useRef<HTMLDivElement | null>(null);
  const outerSpanRef = useRef<HTMLSpanElement | null>(null);

  // Observe the stationary outer wrapper (not the translated child inside overflow-hidden)
  const isInView = useInView(as === "span" ? outerSpanRef : outerDivRef, {
    once: true,
    amount: "some",
  });

  const shouldReveal = Boolean(prefersReducedMotion || immediate || isInView);
  const initial = prefersReducedMotion
    ? { opacity: 1, y: "0%" }
    : { opacity: 0, y: "100%" };
  const target = shouldReveal ? { opacity: 1, y: "0%" } : initial;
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
      <span ref={outerSpanRef} className={outerClassName}>
        <m.span
          className="block"
          initial={initial}
          animate={target}
          transition={transition}
        >
          {children}
        </m.span>
      </span>
    );
  }

  return (
    <div ref={outerDivRef} className={outerClassName}>
      <m.div initial={initial} animate={target} transition={transition}>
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
  immediate?: boolean;
}

export function RevealFade({
  children,
  delay = 0,
  y = 18,
  className,
  immediate = false,
}: RevealFadeProps) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, {
    once: true,
    amount: "some",
  });

  const shouldReveal = Boolean(prefersReducedMotion || immediate || isInView);
  const initial = prefersReducedMotion
    ? { opacity: 1, y: 0 }
    : { opacity: 0, y };

  return (
    <m.div
      ref={ref}
      className={className}
      initial={initial}
      animate={shouldReveal ? { opacity: 1, y: 0 } : initial}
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
