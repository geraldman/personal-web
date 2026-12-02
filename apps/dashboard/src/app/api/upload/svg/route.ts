import { NextResponse, type NextRequest } from "next/server";
import { requireOwnerApi } from "@/lib/supabase/require-owner";
import { PORTFOLIO_MEDIA_BUCKET } from "@/lib/storage-cleanup";
import { buildStoragePath, isMediaSlot, validateUploadMeta } from "@/lib/media/presets";
import { sanitizeSvg } from "@/lib/media/sanitize-svg";

export async function POST(request: NextRequest) {
  const auth = await requireOwnerApi();
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const slot = String(formData.get("slot") ?? "");
  const entitySlug = String(formData.get("entitySlug") ?? "item");
  const file = formData.get("file");

  if (!isMediaSlot(slot)) {
    return NextResponse.json({ error: "Invalid upload slot." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing SVG file." }, { status: 400 });
  }

  const metaCheck = validateUploadMeta(slot, "image/svg+xml", file.size);
  if (!metaCheck.ok) {
    return NextResponse.json({ error: metaCheck.error }, { status: 400 });
  }

  const rawText = await file.text();
  const sanitized = sanitizeSvg(rawText);
  if (!sanitized.ok) {
    return NextResponse.json({ error: sanitized.error }, { status: 400 });
  }

  const path = buildStoragePath(slot, entitySlug, "svg");
  const bytes = new TextEncoder().encode(sanitized.svg);

  const { error } = await auth.supabase.storage
    .from(PORTFOLIO_MEDIA_BUCKET)
    .upload(path, bytes, {
      contentType: "image/svg+xml",
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: pub } = auth.supabase.storage
    .from(PORTFOLIO_MEDIA_BUCKET)
    .getPublicUrl(path);

  return NextResponse.json({
    path,
    publicUrl: pub.publicUrl,
  });
}
