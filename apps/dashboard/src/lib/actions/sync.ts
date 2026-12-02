"use server";

import { requireOwnerClient } from "@/lib/supabase/require-owner";
import { REVALIDATE_TAGS, triggerRevalidate } from "@/lib/revalidate";
import type { ActionResult } from "@/lib/cms-types";

export async function syncAllLiveSite(): Promise<ActionResult> {
  await requireOwnerClient();

  const result = await triggerRevalidate([...REVALIDATE_TAGS]);
  if (!result.ok) {
    return {
      ok: true,
      revalidateWarning: result.warning,
    };
  }

  return { ok: true };
}
