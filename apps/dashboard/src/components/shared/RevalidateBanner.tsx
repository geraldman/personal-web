"use client";

import { useState } from "react";
import { syncAllLiveSite } from "@/lib/actions/sync";

interface RevalidateBannerProps {
  warning: string | null;
  onDismiss?: () => void;
}

export function RevalidateBanner({ warning, onDismiss }: RevalidateBannerProps) {
  const [retrying, setRetrying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!warning && !statusMessage) return null;

  async function handleRetry() {
    setRetrying(true);
    setStatusMessage(null);
    try {
      const res = await syncAllLiveSite();
      if (!res.ok) {
        setStatusMessage(res.error);
      } else if (res.revalidateWarning) {
        setStatusMessage(res.revalidateWarning);
      } else {
        setStatusMessage("Live site synced.");
        onDismiss?.();
      }
    } finally {
      setRetrying(false);
    }
  }

  const message = statusMessage ?? warning;
  const isSuccess = statusMessage === "Live site synced.";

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
            className="min-h-[36px] rounded-md border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] disabled:opacity-50"
          >
            {retrying ? "Syncing..." : "Retry Sync"}
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={() => {
              setStatusMessage(null);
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
