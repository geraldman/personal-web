import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="bg-[var(--color-bg)] px-5 py-20 sm:px-8 lg:py-32">
      <div className="container-width">
        <div className="max-w-xl">
          <p className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
            404
          </p>
          <h1 className="font-display mt-3 text-[clamp(2.8rem,6vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-balance text-[var(--color-text-primary)]">
            Page not found
          </h1>
          <p className="mt-4 max-w-[50ch] text-[15px] leading-[1.65] text-[var(--color-text-secondary)] sm:text-[17px]">
            The page you requested does not exist or may have moved.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button href="/" variant="primary" size="md">
              Back home
            </Button>
            <Button href="/projects" variant="outlined" size="md">
              View projects
            </Button>
            <Button href="/#contact" variant="ghost" size="md">
              Contact
            </Button>
          </div>

          <nav
            aria-label="Suggested pages"
            className="mt-10 border-t border-[var(--color-border)] pt-6"
          >
            <p className="text-xs font-medium text-[var(--color-text-muted)]">
              Suggested pages
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--color-text-secondary)]">
              <li>
                <Link
                  href="/about"
                  className="inline-flex min-h-[44px] items-center transition-colors duration-150 hover:text-[var(--color-accent)]"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/projects"
                  className="inline-flex min-h-[44px] items-center transition-colors duration-150 hover:text-[var(--color-accent)]"
                >
                  Projects
                </Link>
              </li>
              <li>
                <Link
                  href="/blog"
                  className="inline-flex min-h-[44px] items-center transition-colors duration-150 hover:text-[var(--color-accent)]"
                >
                  Blog
                </Link>
              </li>
              <li>
                <Link
                  href="/certificates"
                  className="inline-flex min-h-[44px] items-center transition-colors duration-150 hover:text-[var(--color-accent)]"
                >
                  Certificates
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
