export const REVALIDATE_TAGS = [
  "projects",
  "skills",
  "certificates",
  "about",
  "profile",
] as const;

export type RevalidateTag = (typeof REVALIDATE_TAGS)[number];

export interface RevalidateResult {
  ok: boolean;
  warning?: string;
}

export interface TriggerRevalidateDeps {
  fetchImpl?: typeof fetch;
  webSiteUrl?: string;
  secret?: string;
  timeoutMs?: number;
}

export async function triggerRevalidate(
  tags: RevalidateTag[],
  deps: TriggerRevalidateDeps = {},
): Promise<RevalidateResult> {
  const uniqueTags = Array.from(new Set(tags));
  if (uniqueTags.length === 0) {
    return { ok: true };
  }

  const webSiteUrl = (deps.webSiteUrl ?? process.env.WEB_SITE_URL ?? "").trim().replace(/\/+$/, "");
  const secret = (deps.secret ?? process.env.REVALIDATE_SECRET ?? "").trim();

  if (!webSiteUrl || !secret) {
    return {
      ok: false,
      warning:
        "Saved to database, but live site sync is skipped because WEB_SITE_URL or REVALIDATE_SECRET is not configured.",
    };
  }

  const fetchImpl = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? 5000;

  try {
    const response = await fetchImpl(`${webSiteUrl}/api/revalidate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tags: uniqueTags }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      return {
        ok: false,
        warning: `Saved to database, but live site sync returned HTTP ${response.status}${body ? `: ${body}` : "."}`,
      };
    }

    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      warning: `Saved to database, but live site sync failed (${message}).`,
    };
  }
}
