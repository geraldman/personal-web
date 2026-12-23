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
  const pendingHashRef = useRef<string>("");
  const cancelScrollRef = useRef<(() => void) | null>(null);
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

    const scrollToHash = (hash: string, behavior: ScrollBehavior) => {
      if (!hash || hash.length <= 1) return false;
      let targetId: string;
      try {
        targetId = decodeURIComponent(hash.slice(1));
      } catch {
        targetId = hash.slice(1);
      }
      const el = document.getElementById(targetId);
      if (!el) return false;
      el.scrollIntoView({ behavior, block: "start" });
      return true;
    };

    let scrollFrame = 0;
    let hashTimer: number | null = null;
    if (pathnameChanged) {
      const targetHash = window.location.hash || pendingHashRef.current;
      pendingHashRef.current = "";

      if (targetHash) {
        scrollToHash(targetHash, "instant");
        scrollFrame = window.requestAnimationFrame(() => {
          scrollToHash(targetHash, "instant");
        });
        hashTimer = window.setTimeout(() => {
          scrollToHash(targetHash, "instant");
        }, 120);
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        scrollFrame = window.requestAnimationFrame(() => {
          if (!window.location.hash && window.scrollY > 0) {
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
          }
        });
      }
    }

    const progressFrame = window.requestAnimationFrame(() => {
      finishProgress();
    });

    return () => {
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      if (hashTimer !== null) window.clearTimeout(hashTimer);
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
      if (!rawHref) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;

      // Same-page hash link (e.g. clicking "Get in touch" while already on /):
      // glide smoothly with Apple-style deceleration even if the hash is already active.
      if (
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search
      ) {
        if (nextUrl.hash && nextUrl.hash.length > 1) {
          let targetId: string;
          try {
            targetId = decodeURIComponent(nextUrl.hash.slice(1));
          } catch {
            targetId = nextUrl.hash.slice(1);
          }
          const targetEl = document.getElementById(targetId);
          if (targetEl) {
            event.preventDefault();
            cancelScrollRef.current?.();
            window.history.replaceState(
              window.history.state,
              "",
              `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`,
            );

            const reducedMotion = window.matchMedia(
              "(prefers-reduced-motion: reduce)",
            ).matches;
            if (reducedMotion) {
              targetEl.scrollIntoView({ behavior: "auto", block: "start" });
              return;
            }

            const startY = window.scrollY;
            const scrollMarginTop =
              Number.parseFloat(getComputedStyle(targetEl).scrollMarginTop) ||
              52;
            const maxScroll = Math.max(
              0,
              document.documentElement.scrollHeight - window.innerHeight,
            );
            const targetY = Math.min(
              maxScroll,
              Math.max(
                0,
                startY +
                  targetEl.getBoundingClientRect().top -
                  scrollMarginTop,
              ),
            );
            const deltaY = targetY - startY;
            if (Math.abs(deltaY) < 2) return;

            const duration = Math.min(
              920,
              Math.max(520, Math.round(Math.abs(deltaY) * 0.34)),
            );
            const startTime = performance.now();
            let rafId = 0;

            const stop = () => {
              if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              }
              window.removeEventListener("wheel", stop);
              window.removeEventListener("touchstart", stop);
              window.removeEventListener("keydown", stop);
              if (cancelScrollRef.current === stop) {
                cancelScrollRef.current = null;
              }
            };

            cancelScrollRef.current = stop;
            window.addEventListener("wheel", stop, { passive: true });
            window.addEventListener("touchstart", stop, { passive: true });
            window.addEventListener("keydown", stop);

            const step = (now: number) => {
              const t = Math.min(1, (now - startTime) / duration);
              // Quartic ease-out for a silky, feathered landing into the section
              const eased = 1 - Math.pow(1 - t, 4);
              window.scrollTo({
                top: startY + deltaY * eased,
                left: 0,
                behavior: "instant",
              });

              if (t < 1) {
                rafId = window.requestAnimationFrame(step);
              } else {
                stop();
              }
            };

            rafId = window.requestAnimationFrame(step);
          }
        }
        return;
      }

      cancelScrollRef.current?.();
      pendingHashRef.current = nextUrl.hash;
      startProgress();
    };

    const onPopState = () => {
      cancelScrollRef.current?.();
      if (window.location.pathname !== lastPathnameRef.current) {
        startProgress();
      }
    };

    // Capture phase ensures we start before Next.js <Link> intercepts the click
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);

    return () => {
      cancelScrollRef.current?.();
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
