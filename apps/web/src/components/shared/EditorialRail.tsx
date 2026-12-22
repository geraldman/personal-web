"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { cn } from "@/lib/utils";

interface EditorialRailProps {
  id?: string;
  title: string;
  description?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

export function EditorialRail({
  id,
  title,
  description,
  viewAllHref,
  viewAllLabel = "View all",
  ariaLabel,
  className,
  children,
}: EditorialRailProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const targetLeftRef = useRef<number | null>(null);
  const resetTargetTimerRef = useRef<number | null>(null);

  const [hasOverflow, setHasOverflow] = useState(false);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const syncScrollState = useCallback((overrideLeft?: number) => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const current = overrideLeft ?? el.scrollLeft;

    setHasOverflow(maxScroll > 4);
    setCanScrollPrev(current > 4);
    setCanScrollNext(maxScroll > 4 && current < maxScroll - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    syncScrollState();

    const onScroll = () => {
      syncScrollState();
    };

    const onScrollEnd = () => {
      targetLeftRef.current = null;
      syncScrollState();
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", onScrollEnd, { passive: true });

    const observer = new ResizeObserver(() => {
      targetLeftRef.current = null;
      syncScrollState();
    });
    observer.observe(el);

    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", onScrollEnd);
      observer.disconnect();
      if (resetTargetTimerRef.current !== null) {
        window.clearTimeout(resetTargetTimerRef.current);
      }
    };
  }, [syncScrollState]);

  const scrollByDirection = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (maxScroll <= 4) return;

    const firstCard = el.firstElementChild as HTMLElement | null;
    const computed = window.getComputedStyle(el);
    const gap = Number.parseFloat(computed.columnGap || computed.gap || "20") || 20;
    const stride = firstCard
      ? Math.round(firstCard.getBoundingClientRect().width + gap)
      : Math.max(280, Math.round(el.clientWidth * 0.45));

    const baseLeft = targetLeftRef.current ?? el.scrollLeft;
    let nextLeft = Math.max(0, Math.min(maxScroll, baseLeft + direction * stride));

    // Snap flush to start or end when remaining sliver is tiny (prevents dead half-step clicks)
    if (direction === 1 && maxScroll - nextLeft < stride * 0.35) {
      nextLeft = maxScroll;
    } else if (direction === -1 && nextLeft < stride * 0.35) {
      nextLeft = 0;
    }

    targetLeftRef.current = nextLeft;
    syncScrollState(nextLeft);

    if (resetTargetTimerRef.current !== null) {
      window.clearTimeout(resetTargetTimerRef.current);
    }
    resetTargetTimerRef.current = window.setTimeout(() => {
      targetLeftRef.current = null;
      syncScrollState();
    }, 450);

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      left: nextLeft,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const controls = (
    <div className="flex items-center gap-3">
      {viewAllHref ? (
        <Link
          href={viewAllHref}
          className="inline-flex min-h-[44px] items-center px-1 text-sm font-medium text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
        >
          {viewAllLabel}
        </Link>
      ) : null}

      {hasOverflow ? (
        <div
          className="flex items-center gap-1.5"
          role="group"
          aria-label={`${title} navigation`}
        >
          <button
            type="button"
            onClick={() => scrollByDirection(-1)}
            disabled={!canScrollPrev}
            aria-label={`Scroll ${title} left`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] transition-[border-color,background-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <FiChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection(1)}
            disabled={!canScrollNext}
            aria-label={`Scroll ${title} right`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] transition-[border-color,background-color,color] duration-150 hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <FiChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );

  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-[var(--nav-height)] border-t border-[var(--color-border)] px-5 py-14 sm:px-8 lg:py-20",
        className,
      )}
    >
      <div className="container-width">
        <SectionHeader title={title} description={description} action={controls} />

        <div
          ref={trackRef}
          tabIndex={0}
          role="region"
          aria-label={ariaLabel ?? title}
          className="rail-scroll flex snap-x snap-proximity gap-5 overflow-x-auto overscroll-x-contain pb-2"
        >
          {children}
        </div>
      </div>
    </section>
  );
}
