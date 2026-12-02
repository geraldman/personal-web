import { computeTargetDimensions } from "@/lib/media/presets";

export const RASTER_INPUT_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/bmp",
] as const;

export function isConvertibleRasterMime(mimeType: string): boolean {
  return (RASTER_INPUT_MIMES as readonly string[]).includes(mimeType);
}

export interface WebpConversionResult {
  blob: Blob;
  originalBytes: number;
  convertedBytes: number;
  width: number;
  height: number;
}

async function encodeCanvasToWebp(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  quality: number,
): Promise<Blob> {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize OffscreenCanvas 2D context.");
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas.convertToBlob({ type: "image/webp", quality });
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize Canvas 2D context.");
  }
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error("Browser failed to encode image as WebP."));
          return;
        }
        resolve(result);
      },
      "image/webp",
      quality,
    );
  });
}

export async function convertImageToWebp(
  file: File,
  maxEdge: number,
  quality: number,
): Promise<WebpConversionResult> {
  const bitmap = await createImageBitmap(file);
  try {
    const target = computeTargetDimensions(bitmap.width, bitmap.height, maxEdge);
    const webpBlob = await encodeCanvasToWebp(bitmap, target.width, target.height, quality);

    if (webpBlob.size === 0 || webpBlob.type !== "image/webp") {
      if (file.type === "image/webp") {
        return {
          blob: file,
          originalBytes: file.size,
          convertedBytes: file.size,
          width: bitmap.width,
          height: bitmap.height,
        };
      }
      throw new Error("This browser does not support WebP canvas encoding.");
    }

    const wasResized = target.width !== bitmap.width || target.height !== bitmap.height;
    if (file.type === "image/webp" && !wasResized && file.size <= webpBlob.size) {
      return {
        blob: file,
        originalBytes: file.size,
        convertedBytes: file.size,
        width: bitmap.width,
        height: bitmap.height,
      };
    }

    return {
      blob: webpBlob,
      originalBytes: file.size,
      convertedBytes: webpBlob.size,
      width: target.width,
      height: target.height,
    };
  } finally {
    bitmap.close();
  }
}
