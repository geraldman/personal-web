"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type ProgressPhase = "idle" | "loading" | "completing" | "fading";

function NavbarProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [phase, setPhase] = useState<ProgressPhase>("idle");
  const [runId, setRunId] = useState(0);

  const phaseRef = useRef<ProgressPhase>("idle");
  const lastRouteKeyRef = useRef(routeKey);
  const lastPathnameRef = useRef(pathname);
  const completeTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (completeTimerRef.current !== null) {
      window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const finishProgress = useCallback(() => {
    if (phaseRef.current !== "loading") return;
    clearTimers();

    // Sweep cleanly to 100% while still fully visible, then fade out
    phaseRef.current = "completing";
    setPhase("completing");

    completeTimerRef.current = window.setTimeout(() => {
      phaseRef.current = "fading";
      setPhase("fading");

      fadeTimerRef.current = window.setTimeout(() => {
        phaseRef.current = "idle";
        setPhase("idle");
        fadeTimerRef.current = null;
      }, 220);

      completeTimerRef.current = null;
    }, 200);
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
    const pathnameChanged = lastPathnameRef.current !== pathname;
    const routeChanged = lastRouteKeyRef.current !== routeKey;

    if (!routeChanged) return;

    lastRouteKeyRef.current = routeKey;
    lastPathnameRef.current = pathname;

    // Guarantee top-of-page scroll on tab/route changes without a hash target
    let scrollFrame = 0;
    if (pathnameChanged && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      scrollFrame = window.requestAnimationFrame(() => {
        if (!window.location.hash && window.scrollY > 0) {
          window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        }
      });
    }

    const progressFrame = window.requestAnimationFrame(() => {
      finishProgress();
    });

    return () => {
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      window.cancelAnimationFrame(progressFrame);
    };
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

      // Ignore clicks targeting the current exact path + query (e.g. same-page hash)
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

    // Capture phase ensures we start before Next.js <Link> intercepts the click
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);

    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      clearTimers();
    };
  }, [startProgress, clearTimers]);

  if (phase === "idle") {
    return null;
  }

  return (
    <div
      data-nav-progress={phase}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px z-20 h-[2px] overflow-hidden"
    >
      <div
        key={runId}
        className={cn(
          "h-full w-full origin-left bg-[var(--color-accent)]",
          phase === "loading" && "nav-progress-trickle opacity-100",
          phase === "completing" &&
            "scale-x-100 opacity-100 transition-transform duration-200 ease-out",
          phase === "fading" &&
            "scale-x-100 opacity-0 transition-opacity duration-200 ease-out",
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
