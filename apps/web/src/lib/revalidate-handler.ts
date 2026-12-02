import { timingSafeEqual } from "node:crypto";

export const ALLOWED_REVALIDATE_TAGS = [
  "projects",
  "skills",
  "certificates",
  "about",
  "profile",
] as const;

export type AllowedRevalidateTag = (typeof ALLOWED_REVALIDATE_TAGS)[number];

export interface HandleRevalidateDeps {
  secret: string | undefined;
  revalidateTagFn: (tag: string, profile: { expire?: number }) => void;
}

function constantTimeMatch(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

export async function handleRevalidateRequest(
  request: Request,
  deps: HandleRevalidateDeps,
): Promise<Response> {
  const secret = deps.secret?.trim() ?? "";
  if (!secret) {
    return Response.json(
      { error: "REVALIDATE_SECRET is not configured." },
      { status: 500 },
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim() ?? "";

  if (!token || !constantTimeMatch(secret, token)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const rawTags =
    body && typeof body === "object" && "tags" in body
      ? (body as { tags: unknown }).tags
      : null;

  if (!Array.isArray(rawTags) || rawTags.length === 0) {
    return Response.json(
      { error: "Request body must include a non-empty tags array." },
      { status: 400 },
    );
  }

  const allowedSet = new Set<string>(ALLOWED_REVALIDATE_TAGS);
  const validTags: AllowedRevalidateTag[] = [];

  for (const t of rawTags) {
    if (typeof t !== "string" || !allowedSet.has(t)) {
      return Response.json(
        { error: `Invalid revalidation tag: ${String(t)}` },
        { status: 400 },
      );
    }
    if (!validTags.includes(t as AllowedRevalidateTag)) {
      validTags.push(t as AllowedRevalidateTag);
    }
  }

  for (const tag of validTags) {
    deps.revalidateTagFn(tag, { expire: 0 });
  }

  return Response.json({ revalidated: validTags }, { status: 200 });
}
