"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  m,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { FiArrowUpRight, FiMenu, FiX } from "react-icons/fi";
import { NavbarProgress } from "@/components/layout/NavbarProgress";
import { NAV_LINKS } from "@/lib/constants";
import { APPLE_EASE, APPLE_SPRING, DURATION } from "@/lib/motion";
import { cn } from "@/lib/utils";

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname.startsWith(href);
}

export function Navbar() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const navLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const indicatorReadyRef = useRef(false);
  const indicatorX = useMotionValue(0);
  const indicatorWidth = useMotionValue(0);
  const indicatorOpacity = useMotionValue(0);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    const syncIndicator = (immediate: boolean) => {
      const activeLink = NAV_LINKS.find((link) => isActivePath(pathname, link.href));
      const el = activeLink ? navLinkRefs.current[activeLink.href] : null;
      if (!el || el.offsetWidth === 0) {
        indicatorOpacity.set(0);
        return null;
      }

      const inset = 12; // matches px-3 horizontal padding on each nav link
      const targetX = el.offsetLeft + inset;
      const targetWidth = Math.max(0, el.offsetWidth - inset * 2);

      if (immediate || !indicatorReadyRef.current || prefersReducedMotion) {
        indicatorX.set(targetX);
        indicatorWidth.set(targetWidth);
        indicatorOpacity.set(1);
        indicatorReadyRef.current = true;
        return null;
      }

      indicatorOpacity.set(1);
      const xControls = animate(indicatorX, targetX, APPLE_SPRING);
      const widthControls = animate(indicatorWidth, targetWidth, APPLE_SPRING);
      return () => {
        xControls.stop();
        widthControls.stop();
      };
    };

    const stopAnim = syncIndicator(false);
    const onResize = () => {
      syncIndicator(true);
    };
    window.addEventListener("resize", onResize);

    return () => {
      stopAnim?.();
      window.removeEventListener("resize", onResize);
    };
  }, [pathname, prefersReducedMotion, indicatorX, indicatorWidth, indicatorOpacity]);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        toggleButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <m.header
      layoutRoot
      className={cn(
        "sticky top-0 z-50 h-[var(--nav-height)] border-b border-[var(--color-border)]",
        mobileOpen ? "bg-[var(--color-bg)] md:bg-transparent" : "apple-glass",
      )}
    >
      <div className="container-width flex h-full items-center justify-between px-5 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          aria-label="Gerald Manurung — Home"
          className="inline-flex min-h-[44px] items-center rounded-sm transition-opacity duration-150 hover:opacity-80 md:justify-self-start"
        >
          <Image
            src="/assets/logo.png"
            alt=""
            width={32}
            height={32}
            priority
            className="h-7 w-auto"
          />
        </Link>

        <nav
          aria-label="Primary"
          className="relative hidden h-full items-center gap-1 md:flex md:justify-self-center"
        >
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href);

            return (
              <Link
                key={link.href}
                ref={(node) => {
                  navLinkRefs.current[link.href] = node;
                }}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-full items-center px-3 text-sm font-normal transition-colors duration-150",
                  active
                    ? "font-medium text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]",
                )}
              >
                {link.label}
              </Link>
            );
          })}
          <m.span
            data-nav-active-line
            aria-hidden="true"
            style={{
              x: indicatorX,
              width: indicatorWidth,
              opacity: indicatorOpacity,
            }}
            className="pointer-events-none absolute -bottom-px left-0 z-10 h-[2px] bg-[var(--color-accent)]"
          />
        </nav>

        <Link
          href="/#contact"
          className="hidden h-8 items-center gap-1 rounded-full bg-[var(--color-text-primary)] px-3.5 text-xs font-medium text-[#000000] transition-[background-color,transform] duration-150 hover:bg-white md:inline-flex md:justify-self-end"
        >
          Get in touch
          <FiArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        <button
          ref={toggleButtonRef}
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={
            mobileOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--color-text-primary)] transition-colors duration-150 hover:bg-white/[0.06] md:hidden"
        >
          <AnimatePresence mode="wait" initial={false}>
            {mobileOpen ? (
              <m.span
                key="nav-icon-close"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, rotate: -45, scale: 0.85 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 45, scale: 0.85 }}
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.14, ease: APPLE_EASE }}
                className="inline-flex"
              >
                <FiX className="h-5 w-5" aria-hidden="true" />
              </m.span>
            ) : (
              <m.span
                key="nav-icon-menu"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, rotate: 45, scale: 0.85 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -45, scale: 0.85 }}
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.14, ease: APPLE_EASE }}
                className="inline-flex"
              >
                <FiMenu className="h-5 w-5" aria-hidden="true" />
              </m.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <m.div
            key="mobile-nav-backdrop"
            aria-hidden="true"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: DURATION.fast, ease: APPLE_EASE }
            }
            onClick={() => setMobileOpen(false)}
            className="fixed inset-x-0 top-[var(--nav-height)] bottom-0 z-40 bg-black/60 md:hidden"
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen ? (
          <m.nav
            key="mobile-nav-drawer"
            id="mobile-nav"
            aria-label="Mobile"
            initial={
              prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: -12 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -10 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: APPLE_EASE }
            }
            className="absolute inset-x-0 top-full z-50 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-3.5 shadow-[0_24px_48px_rgba(0,0,0,0.9)] md:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {NAV_LINKS.map((link, index) => {
                const active = isActivePath(pathname, link.href);

                return (
                  <m.div
                    key={link.href}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: -6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : {
                            duration: DURATION.fast,
                            delay: index * 0.03,
                            ease: APPLE_EASE,
                          }
                    }
                  >
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "relative flex min-h-[44px] items-center rounded-xl px-3.5 text-[15px] font-normal transition-colors duration-150",
                        active
                          ? "bg-[var(--color-surface)] font-medium text-[var(--color-text-primary)]"
                          : "bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]",
                      )}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2.5 bottom-2.5 w-[2px] bg-[var(--color-accent)]"
                        />
                      ) : null}
                      {link.label}
                    </Link>
                  </m.div>
                );
              })}
              <m.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: -6 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: DURATION.fast,
                        delay: NAV_LINKS.length * 0.03,
                        ease: APPLE_EASE,
                      }
                }
              >
                <Link
                  href="/#contact"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--color-text-primary)] px-4 text-sm font-medium text-[#000000] transition-colors duration-150 hover:bg-white"
                >
                  Get in touch
                  <FiArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </m.div>
            </div>
          </m.nav>
        ) : null}
      </AnimatePresence>
      <NavbarProgress />
    </m.header>
  );
}
