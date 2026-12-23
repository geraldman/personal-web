"use client";

import { useCallback, useRef } from "react";
import { cn } from "@/lib/utils";

interface SpotlightSurfaceProps {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "article" | "li";
}

export function SpotlightSurface({
  children,
  className,
  as = "div",
}: SpotlightSurfaceProps) {
  const surfaceRef = useRef<HTMLElement | null>(null);

  const setRef = useCallback((node: HTMLElement | null) => {
    surfaceRef.current = node;
  }, []);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      const el = surfaceRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      el.style.setProperty("--my", `${event.clientY - rect.top}px`);
      el.style.setProperty("--spotlight-opacity", "1");
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    const el = surfaceRef.current;
    if (!el) return;
    el.style.setProperty("--spotlight-opacity", "0");
  }, []);

  const sharedClassName = cn(
    "apple-surface relative overflow-hidden rounded-3xl",
    className,
  );

  const sheen = (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-[var(--spotlight-opacity,0)] transition-opacity duration-300 ease-out"
      style={{
        background:
          "radial-gradient(420px circle at var(--mx, 50%) var(--my, 0%), rgba(255, 255, 255, 0.055), transparent 60%)",
      }}
    />
  );

  if (as === "article") {
    return (
      <article
        ref={setRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={sharedClassName}
      >
        {children}
        {sheen}
      </article>
    );
  }

  if (as === "li") {
    return (
      <li
        ref={setRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={sharedClassName}
      >
        {children}
        {sheen}
      </li>
    );
  }

  return (
    <div
      ref={setRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={sharedClassName}
    >
      {children}
      {sheen}
    </div>
  );
}
