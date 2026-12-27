"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { syncAllLiveSite } from "@/lib/actions/sync";
import { NavLinkSpinner, Spinner } from "@/components/shared/Spinner";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/projects", label: "Projects" },
  { href: "/skills", label: "Skills & Logos" },
  { href: "/certificates", label: "Certificates" },
  { href: "/about", label: "About" },
  { href: "/links", label: "Hero, Links & Contact" },
];

export function Sidebar({ liveSiteUrl }: { liveSiteUrl: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/auth/login");
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  async function handleSyncAll() {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await syncAllLiveSite();
      if (!res.ok) {
        setSyncMessage({ ok: false, text: res.error });
      } else if (res.revalidateWarning) {
        setSyncMessage({ ok: false, text: res.revalidateWarning });
      } else {
        setSyncMessage({ ok: true, text: "Live site synced." });
      }
    } finally {
      setSyncing(false);
    }
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-4 md:sticky md:top-0 md:h-dvh md:max-h-dvh md:w-60 md:overflow-hidden md:border-b-0 md:border-r">
      <div className="mb-4 shrink-0 px-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
          Portfolio CMS
        </p>
        <p className="mt-1 text-sm font-semibold text-[var(--color-text-primary)]">
          geraldmanurung.site
        </p>
      </div>

      <div className="overlay-scrollbar min-h-0 flex-1 md:overflow-y-auto md:pr-1">
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex min-h-[44px] items-center justify-between gap-2 rounded-md px-3 text-sm transition-colors",
                  active
                    ? "bg-[var(--color-surface-hover)] font-medium text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]",
                )}
              >
                <span>{link.label}</span>
                <NavLinkSpinner size="xs" className="text-[var(--color-text-secondary)]" />
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-4 flex shrink-0 flex-col gap-2 border-t border-[var(--color-border)] pt-4">
        <button
          type="button"
          disabled={syncing}
          onClick={handleSyncAll}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] disabled:opacity-50"
        >
          {syncing && <Spinner size="xs" />}
          <span>{syncing ? "Syncing..." : "Sync Live Site"}</span>
        </button>

        {syncMessage && (
          <p
            className={cn(
              "px-1 text-xs",
              syncMessage.ok
                ? "text-[var(--color-success)]"
                : "text-[var(--color-warning)]",
            )}
          >
            {syncMessage.text}
          </p>
        )}

        <a
          href={liveSiteUrl}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-[44px] w-full items-center justify-center rounded-md border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)]"
        >
          View Live Site
        </a>

        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-muted)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {signingOut && <Spinner size="xs" />}
          <span>{signingOut ? "Signing out..." : "Sign out"}</span>
        </button>
      </div>
    </aside>
  );
}
