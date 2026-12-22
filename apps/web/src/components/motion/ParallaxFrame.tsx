"use client";

import { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "motion/react";

interface ParallaxFrameProps {
  children: React.ReactNode;
  offset?: [number, number];
  scaleRange?: [number, number];
  className?: string;
}

export function ParallaxFrame({
  children,
  offset = [-10, 14],
  scaleRange = [1.015, 0.985],
  className,
}: ParallaxFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], offset);
  const scale = useTransform(scrollYProgress, [0, 1], scaleRange);

  return (
    <div ref={containerRef} className={className}>
      <m.div style={prefersReducedMotion ? undefined : { y, scale }}>
        {children}
      </m.div>
    </div>
  );
}
