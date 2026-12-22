"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { NavbarProgress } from "@/components/layout/NavbarProgress";
import { NAV_LINKS } from "@/lib/constants";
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
    <header className="sticky top-0 z-50 h-[var(--nav-height)] border-b border-[var(--color-border)] bg-[var(--color-bg)]/95">
      <div className="container-width flex h-full items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          aria-label="Gerald Manurung — Home"
          className="inline-flex min-h-[44px] items-center rounded-sm transition-opacity duration-150 hover:opacity-80"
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

        <nav aria-label="Primary" className="hidden h-full items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-full items-center px-3 text-[15px] font-normal transition-colors duration-150",
                  active
                    ? "font-medium text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]",
                )}
              >
                {link.label}
                {active ? (
                  <span
                    data-nav-active-line
                    aria-hidden="true"
                    className="absolute inset-x-3 -bottom-px z-10 h-[2px] bg-[var(--color-accent)]"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <button
          ref={toggleButtonRef}
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={
            mobileOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--color-text-primary)] transition-colors duration-150 hover:bg-[var(--color-surface)] md:hidden"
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
          className="absolute inset-x-0 top-[calc(100%+1px)] border-b border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-3 md:hidden"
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
                    "relative flex min-h-[44px] items-center rounded-lg px-3 text-[15px] font-normal transition-colors duration-150",
                    active
                      ? "bg-[var(--color-surface)] font-medium text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]",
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
          </div>
        </nav>
      ) : null}
      <NavbarProgress />
    </header>
  );
}
