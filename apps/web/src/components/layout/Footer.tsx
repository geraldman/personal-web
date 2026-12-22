import Image from "next/image";
import Link from "next/link";
import { FiGitCommit } from "react-icons/fi";
import { SOCIAL_LINKS } from "@/lib/constants";
import type { SocialLink } from "@/types";

export function Footer({
  socialLinks = SOCIAL_LINKS,
}: {
  socialLinks?: SocialLink[];
}) {
  const commitSha =
    process.env.NEXT_PUBLIC_GIT_SHA ??
    process.env.VERCEL_GIT_COMMIT_SHA ??
    process.env.GIT_COMMIT_SHA;
  const shortSha = commitSha ? commitSha.slice(0, 7) : null;
  const commitHref = commitSha
    ? `https://github.com/geraldman/personal-web/commit/${commitSha}`
    : null;

  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-7 sm:px-8 sm:py-8">
      <div className="container-width flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-start">
          <div className="flex items-center gap-3">
            <Image
              src="/assets/logo.png"
              alt=""
              width={28}
              height={28}
              className="h-7 w-auto"
            />
            <p className="text-sm text-[var(--color-text-muted)]">
              © <span className="tabular-nums">{new Date().getFullYear()}</span>{" "}
              Gerald Manurung
            </p>
          </div>

          {commitHref && shortSha ? (
            <Link
              href={commitHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View commit ${shortSha}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs tabular-nums text-[var(--color-text-muted)] transition-colors duration-150 hover:text-[var(--color-accent)] sm:hidden"
            >
              <FiGitCommit className="h-3.5 w-3.5" aria-hidden="true" />
              {shortSha}
            </Link>
          ) : null}
        </div>

        <nav
          aria-label="Social links"
          className="flex w-full flex-wrap items-center gap-x-6 gap-y-1 border-t border-[var(--color-border)] pt-3 sm:w-auto sm:border-t-0 sm:pt-0"
        >
          {socialLinks.map((link) => {
            const isExternal = link.href.startsWith("http");

            return (
              <Link
                key={link.href}
                href={link.href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className="inline-flex min-h-[44px] items-center text-sm text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-accent)]"
              >
                {link.label}
              </Link>
            );
          })}
          {commitHref && shortSha ? (
            <Link
              href={commitHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View commit ${shortSha}`}
              className="hidden min-h-[44px] items-center gap-1.5 font-mono text-xs tabular-nums text-[var(--color-text-muted)] transition-colors duration-150 hover:text-[var(--color-accent)] sm:inline-flex"
            >
              <FiGitCommit className="h-3.5 w-3.5" aria-hidden="true" />
              {shortSha}
            </Link>
          ) : null}
        </nav>
      </div>
    </footer>
  );
}
