export const PORTFOLIO_MEDIA_BUCKET = "portfolio-media";

export interface StorageRemovalClient {
  storage: {
    from(bucket: string): {
      remove(paths: string[]): Promise<{ error?: unknown }>;
    };
  };
}

/**
 * Extracts the bucket-relative object key if `url` points to a public object inside
 * this Supabase project's `portfolio-media` bucket; otherwise returns `null`.
 */
export function extractBucketObjectPath(
  url: string | null | undefined,
  supabaseUrl: string,
  bucket: string = PORTFOLIO_MEDIA_BUCKET,
): string | null {
  if (!url || !supabaseUrl) return null;

  const trimmedUrl = url.trim();
  const base = supabaseUrl.trim().replace(/\/+$/, "");
  const prefix = `${base}/storage/v1/object/public/${bucket}/`;

  if (!trimmedUrl.startsWith(prefix)) {
    return null;
  }

  const rest = trimmedUrl.slice(prefix.length).split("?")[0];
  if (!rest) return null;

  try {
    return decodeURIComponent(rest);
  } catch {
    return null;
  }
}

/**
 * Best-effort cleanup of an old Supabase Storage object when replaced or removed.
 * Never throws: DB mutations must succeed even if storage deletion fails.
 */
export async function deleteReplacedStorageAsset(
  supabase: StorageRemovalClient,
  oldUrl: string | null | undefined,
  newUrl: string | null | undefined = null,
): Promise<void> {
  if (!oldUrl || oldUrl === newUrl) return;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const objectPath = extractBucketObjectPath(oldUrl, supabaseUrl);
  if (!objectPath) return;

  try {
    const { error } = await supabase.storage.from(PORTFOLIO_MEDIA_BUCKET).remove([objectPath]);
    if (error) {
      console.warn("deleteReplacedStorageAsset failed:", error);
    }
  } catch (error) {
    console.warn("deleteReplacedStorageAsset failed:", error);
  }
}
