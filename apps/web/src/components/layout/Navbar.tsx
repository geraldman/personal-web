"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import { FiArrowUpRight, FiMenu, FiX } from "react-icons/fi";
import { NavbarProgress } from "@/components/layout/NavbarProgress";
import { NAV_LINKS } from "@/lib/constants";
import { APPLE_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname.startsWith(href);
}

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setMobileOpen(false);
  }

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
      className="apple-glass sticky top-0 z-50 h-[var(--nav-height)] border-b border-[var(--color-border)]"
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
          className="hidden h-full items-center gap-1 md:flex md:justify-self-center"
        >
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href);

            return (
              <Link
                key={link.href}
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
                {active ? (
                  <m.span
                    layoutId="nav-active-indicator"
                    data-nav-active-line
                    aria-hidden="true"
                    transition={APPLE_SPRING}
                    className="absolute inset-x-3 -bottom-px z-10 h-[2px] bg-[var(--color-accent)]"
                  />
                ) : null}
              </Link>
            );
          })}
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
          {mobileOpen ? (
            <FiX className="h-5 w-5" aria-hidden="true" />
          ) : (
            <FiMenu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="apple-glass absolute inset-x-0 top-[calc(100%+1px)] border-b border-[var(--color-border)] px-5 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActivePath(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "relative flex min-h-[44px] items-center rounded-xl px-3 text-[15px] font-normal transition-colors duration-150",
                    active
                      ? "bg-white/[0.06] font-medium text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--color-text-primary)]",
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
              );
            })}
            <Link
              href="/#contact"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--color-text-primary)] px-4 text-sm font-medium text-[#000000] transition-colors duration-150 hover:bg-white"
            >
              Get in touch
              <FiArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      ) : null}
      <NavbarProgress />
    </m.header>
  );
}
