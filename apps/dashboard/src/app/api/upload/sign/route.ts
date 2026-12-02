import { NextResponse, type NextRequest } from "next/server";
import { requireOwnerApi } from "@/lib/supabase/require-owner";
import { PORTFOLIO_MEDIA_BUCKET } from "@/lib/storage-cleanup";
import {
  buildStoragePath,
  extensionForMime,
  isMediaSlot,
  validateUploadMeta,
} from "@/lib/media/presets";

export async function POST(request: NextRequest) {
  const auth = await requireOwnerApi();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const { slot, entitySlug, mimeType, sizeBytes } = body as {
    slot?: string;
    entitySlug?: string;
    mimeType?: string;
    sizeBytes?: number;
  };

  if (!slot || !isMediaSlot(slot)) {
    return NextResponse.json({ error: "Invalid upload slot." }, { status: 400 });
  }

  if (!mimeType || mimeType === "image/svg+xml") {
    return NextResponse.json(
      { error: "SVG uploads must use /api/upload/svg for server-side sanitization." },
      { status: 400 },
    );
  }

  const check = validateUploadMeta(slot, mimeType, Number(sizeBytes));
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const path = buildStoragePath(
    slot,
    typeof entitySlug === "string" ? entitySlug : "item",
    extensionForMime(mimeType),
  );

  const { data, error } = await auth.supabase.storage
    .from(PORTFOLIO_MEDIA_BUCKET)
    .createSignedUploadUrl(path);

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to create signed upload URL." },
      { status: 500 },
    );
  }

  const { data: pub } = auth.supabase.storage
    .from(PORTFOLIO_MEDIA_BUCKET)
    .getPublicUrl(path);

  return NextResponse.json({
    path: data.path,
    signedUrl: data.signedUrl,
    token: data.token,
    publicUrl: pub.publicUrl,
  });
}
