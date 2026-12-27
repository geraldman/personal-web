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

export function resolveFitBackgroundColor(): string {
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    const token = window
      .getComputedStyle(document.documentElement)
      .getPropertyValue("--color-bg-secondary")
      .trim();
    if (token) return token;
  }
  return "#0a0a10";
}

export interface WebpConversionResult {
  blob: Blob;
  originalBytes: number;
  convertedBytes: number;
  width: number;
  height: number;
}

export type WebpCropSpec =
  | {
      mode: "crop";
      sx: number;
      sy: number;
      sw: number;
      sh: number;
      outWidth: number;
      outHeight: number;
    }
  | {
      mode: "fit";
      dx: number;
      dy: number;
      dw: number;
      dh: number;
      outWidth: number;
      outHeight: number;
      backgroundColor: string;
    };

function drawBitmapOnContext(
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  width: number,
  height: number,
  cropSpec?: WebpCropSpec,
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (!cropSpec) {
    ctx.drawImage(bitmap, 0, 0, width, height);
    return;
  }

  if (cropSpec.mode === "crop") {
    ctx.drawImage(
      bitmap,
      cropSpec.sx,
      cropSpec.sy,
      cropSpec.sw,
      cropSpec.sh,
      0,
      0,
      width,
      height,
    );
    return;
  }

  ctx.fillStyle = cropSpec.backgroundColor;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, cropSpec.dx, cropSpec.dy, cropSpec.dw, cropSpec.dh);
}

async function encodeCanvasToWebp(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  quality: number,
  cropSpec?: WebpCropSpec,
): Promise<Blob> {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize OffscreenCanvas 2D context.");
    }
    drawBitmapOnContext(ctx, bitmap, width, height, cropSpec);
    return canvas.convertToBlob({ type: "image/webp", quality });
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize Canvas 2D context.");
  }
  drawBitmapOnContext(ctx, bitmap, width, height, cropSpec);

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
  cropSpec?: WebpCropSpec,
): Promise<WebpConversionResult> {
  const bitmap = await createImageBitmap(file);
  try {
    const target = cropSpec
      ? { width: Math.max(1, Math.round(cropSpec.outWidth)), height: Math.max(1, Math.round(cropSpec.outHeight)) }
      : computeTargetDimensions(bitmap.width, bitmap.height, maxEdge);

    const webpBlob = await encodeCanvasToWebp(
      bitmap,
      target.width,
      target.height,
      quality,
      cropSpec,
    );

    if (webpBlob.size === 0 || webpBlob.type !== "image/webp") {
      if (!cropSpec && file.type === "image/webp") {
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

    if (!cropSpec) {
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
