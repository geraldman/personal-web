"use client";

import { useState } from "react";
import { syncAllLiveSite } from "@/lib/actions/sync";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { Spinner } from "@/components/shared/Spinner";

export function SyncSiteButton() {
  const [syncing, setSyncing] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [syncedMsg, setSyncedMsg] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setWarning(null);
    setSyncedMsg(null);
    try {
      const res = await syncAllLiveSite();
      if (!res.ok) {
        setWarning(res.error);
      } else if (res.revalidateWarning) {
        setWarning(res.revalidateWarning);
      } else {
        setSyncedMsg("Live site synced across all CMS tags.");
      }
    } catch (err) {
      setWarning(err instanceof Error ? err.message : "Failed to sync live site.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={syncing}
          onClick={handleSync}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] disabled:opacity-50"
        >
          {syncing && <Spinner size="xs" />}
          <span>{syncing ? "Syncing..." : "Sync Live Site"}</span>
        </button>
        {syncedMsg && (
          <span className="text-xs text-[var(--color-success)]">{syncedMsg}</span>
        )}
      </div>
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />
    </div>
  );
}
