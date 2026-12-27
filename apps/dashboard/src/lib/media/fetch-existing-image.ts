import { validateMediaUrl } from "@/lib/url-validation";
import {
  isCroppableImageUrl,
  MAX_RECROP_BYTES,
  validateFetchedRasterBlob,
} from "@/lib/media/crop-geometry";

const FETCH_TIMEOUT_MS = 15_000;

function extractFileName(url: string, fallback: string): string {
  const pathPart = url.split(/[?#]/)[0];
  const segment = pathPart.split("/").pop()?.trim();
  if (!segment) return fallback;
  return segment.replace(/[^a-zA-Z0-9._-]+/g, "-") || fallback;
}

/**
 * Safely fetches an already-uploaded raster image URL directly in the browser
 * for client-side re-cropping. Uses `credentials: "omit"`, strict MIME/size
 * checks, and a single timeout spanning both headers and body download — never
 * routes through a server-side proxy.
 */
export async function fetchExistingImageAsFile(
  rawUrl: string,
  fallbackName = "image.webp",
): Promise<File> {
  const trimmed = rawUrl.trim();
  const validated = validateMediaUrl(trimmed, "Image URL");
  if (!validated.ok || !validated.value) {
    throw new Error(validated.ok ? "No image URL to crop." : validated.error);
  }

  if (!isCroppableImageUrl(validated.value)) {
    throw new Error("Only PNG, JPEG, WebP, or BMP images can be cropped.");
  }

  const isRootRelative = validated.value.startsWith("/");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    let response: Response;
    try {
      response = await fetch(validated.value, {
        mode: isRootRelative ? "same-origin" : "cors",
        credentials: "omit",
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error("Timed out loading image for cropping.");
      }
      throw new Error(
        "Could not load this image for cropping due to CORS or network restrictions — upload the local file directly instead.",
      );
    }

    if (!response.ok) {
      if (isRootRelative && response.status === 404) {
        throw new Error(
          "Static /images/... files live on the portfolio site — upload the local image file to crop and replace it.",
        );
      }
      throw new Error(`Failed to load image for cropping (HTTP ${response.status}).`);
    }

    const contentLength = Number(response.headers.get("content-length") ?? "");
    if (Number.isFinite(contentLength) && contentLength > MAX_RECROP_BYTES) {
      throw new Error("Image exceeds the 20 MB limit for in-browser cropping.");
    }

    let blob: Blob;
    try {
      blob = await response.blob();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error("Timed out loading image for cropping.");
      }
      throw new Error("Failed to download image data for cropping.");
    }

    const blobCheck = validateFetchedRasterBlob(
      blob.type || response.headers.get("content-type"),
      blob.size,
      MAX_RECROP_BYTES,
    );
    if (!blobCheck.ok) {
      throw new Error(blobCheck.error);
    }

    return new File([blob], extractFileName(validated.value, fallbackName), {
      type: blobCheck.mime,
    });
  } finally {
    clearTimeout(timer);
  }
}
