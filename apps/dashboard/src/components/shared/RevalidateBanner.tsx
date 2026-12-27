"use client";

import { useState } from "react";
import { syncAllLiveSite } from "@/lib/actions/sync";
import { Spinner } from "@/components/shared/Spinner";

interface RevalidateBannerProps {
  warning: string | null;
  onDismiss?: () => void;
}

export function RevalidateBanner({ warning, onDismiss }: RevalidateBannerProps) {
  const [retrying, setRetrying] = useState(false);
  const [prevWarning, setPrevWarning] = useState<string | null>(warning);
  const [resolvedForWarning, setResolvedForWarning] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (warning !== prevWarning) {
    setPrevWarning(warning);
    if (warning !== null) {
      setStatusMessage(null);
      setResolvedForWarning(null);
    }
  }

  const activeStatusMessage =
    warning === null || resolvedForWarning === warning ? statusMessage : null;

  if (!warning && !activeStatusMessage) return null;

  async function handleRetry() {
    setRetrying(true);
    setStatusMessage(null);
    setResolvedForWarning(null);
    try {
      const res = await syncAllLiveSite();
      setResolvedForWarning(warning);
      if (!res.ok) {
        setStatusMessage(res.error);
      } else if (res.revalidateWarning) {
        setStatusMessage(res.revalidateWarning);
      } else {
        setStatusMessage("Live site synced.");
        onDismiss?.();
      }
    } catch (err) {
      setResolvedForWarning(warning);
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to sync live site.",
      );
    } finally {
      setRetrying(false);
    }
  }

  const message = activeStatusMessage ?? warning;
  const isSuccess = activeStatusMessage === "Live site synced.";

  return (
    <div
      role="status"
      className={
        isSuccess
          ? "flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--color-success)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-success)]"
          : "flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--color-warning)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-warning)]"
      }
    >
      <span>{message}</span>
      <div className="flex items-center gap-2">
        {!isSuccess && (
          <button
            type="button"
            disabled={retrying}
            onClick={handleRetry}
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-md border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] disabled:opacity-50"
          >
            {retrying && <Spinner size="xs" />}
            <span>{retrying ? "Syncing..." : "Retry Sync"}</span>
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={() => {
              setStatusMessage(null);
              setResolvedForWarning(null);
              onDismiss();
            }}
            className="min-h-[36px] rounded-md px-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
