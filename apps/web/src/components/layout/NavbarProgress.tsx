"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type ProgressPhase = "idle" | "loading" | "finishing";

function NavbarProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [phase, setPhase] = useState<ProgressPhase>("idle");
  const [runId, setRunId] = useState(0);

  const phaseRef = useRef<ProgressPhase>("idle");
  const lastRouteKeyRef = useRef(routeKey);
  const lastPathnameRef = useRef(pathname);
  const finishTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const finishProgress = useCallback(() => {
    if (phaseRef.current !== "loading") return;
    clearTimers();
    phaseRef.current = "finishing";
    setPhase("finishing");

    finishTimerRef.current = window.setTimeout(() => {
      phaseRef.current = "idle";
      setPhase("idle");
      finishTimerRef.current = null;
    }, 260);
  }, [clearTimers]);

  const startProgress = useCallback(() => {
    clearTimers();
    phaseRef.current = "loading";
    setPhase("loading");
    setRunId((id) => id + 1);

    safetyTimerRef.current = window.setTimeout(() => {
      finishProgress();
    }, 8000);
  }, [clearTimers, finishProgress]);

  useEffect(() => {
    if (lastRouteKeyRef.current === routeKey) return;
    lastRouteKeyRef.current = routeKey;
    lastPathnameRef.current = pathname;
    const frame = window.requestAnimationFrame(() => {
      finishProgress();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [routeKey, pathname, finishProgress]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;

      // Ignore pure hash scrolls or clicks targeting the current exact path + query
      if (
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search
      ) {
        return;
      }

      startProgress();
    };

    const onPopState = () => {
      if (window.location.pathname !== lastPathnameRef.current) {
        startProgress();
      }
    };

    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);

    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
      clearTimers();
    };
  }, [startProgress, clearTimers]);

  if (phase === "idle") {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] overflow-hidden"
    >
      <div
        key={runId}
        className={cn(
          "h-full w-full origin-left bg-[var(--color-accent)] transition-[transform,opacity] duration-200 ease-out",
          phase === "loading" && "nav-progress-trickle opacity-100",
          phase === "finishing" && "scale-x-100 opacity-0",
        )}
      />
    </div>
  );
}

export function NavbarProgress() {
  return (
    <Suspense fallback={null}>
      <NavbarProgressInner />
    </Suspense>
  );
}
