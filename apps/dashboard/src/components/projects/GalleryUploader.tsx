"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MEDIA_PRESETS } from "@/lib/media/presets";
import { convertImageToWebp, isConvertibleRasterMime } from "@/lib/media/convert-webp";
import { PORTFOLIO_MEDIA_BUCKET } from "@/lib/storage-cleanup";

interface GalleryUploaderProps {
  entitySlug: string;
  images: string[];
  onChange: (images: string[]) => void;
}

export function GalleryUploader({ entitySlug, images, onChange }: GalleryUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [manualUrl, setManualUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const preset = MEDIA_PRESETS["project-image"];

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    setStatus(null);

    const nextUrls: string[] = [];
    let committed = images;
    let totalOrig = 0;
    let totalConv = 0;

    try {
      const supabase = createClient();

      for (const file of Array.from(files)) {
        if (!isConvertibleRasterMime(file.type)) {
          throw new Error(`Unsupported gallery image type: ${file.type || file.name}`);
        }

        const converted = await convertImageToWebp(
          file,
          preset.maxEdge ?? 1920,
          preset.quality ?? 0.82,
        );
        totalOrig += converted.originalBytes;
        totalConv += converted.convertedBytes;

        const signRes = await fetch("/api/upload/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slot: "project-image",
            entitySlug: entitySlug || "project",
            mimeType: "image/webp",
            sizeBytes: converted.blob.size,
          }),
        });
        const signJson = await signRes.json();
        if (!signRes.ok) {
          throw new Error(signJson.error ?? "Failed to request gallery upload URL.");
        }

        const { error: uploadError } = await supabase.storage
          .from(PORTFOLIO_MEDIA_BUCKET)
          .uploadToSignedUrl(signJson.path, signJson.token, converted.blob, {
            contentType: "image/webp",
            cacheControl: "31536000",
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        nextUrls.push(signJson.publicUrl);
        committed = [...committed, signJson.publicUrl];
        onChange(committed);
      }

      const savedPct = totalOrig > 0 ? Math.round((1 - totalConv / totalOrig) * 100) : 0;
      setStatus(
        `Added ${nextUrls.length} WebP image${nextUrls.length === 1 ? "" : "s"} (${savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}).`,
      );
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Gallery upload failed.";
      setError(
        nextUrls.length > 0
          ? `Added ${nextUrls.length} image${nextUrls.length === 1 ? "" : "s"} before error: ${reason}`
          : reason,
      );
    } finally {
      setUploading(false);
    }
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-text-secondary)]">
            Gallery Carousel Images ({images.length})
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Multi-select PNG/JPG/WebP — automatically resized to max 1920px WebP before upload.
          </p>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={preset.acceptAttr}
            className="hidden"
            onChange={(e) => {
              void uploadFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="min-h-[40px] rounded-md border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] disabled:opacity-50"
          >
            {uploading ? "Converting & uploading..." : "+ Upload Gallery Images"}
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="Or add existing path/URL (e.g. /images/assetra/assetra1.png)"
          className="min-h-[38px] flex-1 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 font-mono text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
        />
        <button
          type="button"
          onClick={() => {
            const trimmed = manualUrl.trim();
            if (!trimmed) return;
            onChange([...images, trimmed]);
            setManualUrl("");
          }}
          className="min-h-[38px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]"
        >
          Add URL
        </button>
      </div>

      {status && <p className="text-xs text-[var(--color-success)]">{status}</p>}
      {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}

      {images.length > 0 && (
        <div className="space-y-2">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="flex items-center gap-3 rounded border border-[var(--color-border)] bg-[var(--color-bg)] p-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary project gallery preview */}
              <img
                src={url}
                alt={`Gallery ${idx + 1}`}
                className="h-12 w-20 shrink-0 rounded object-cover"
              />
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-[var(--color-text-secondary)]">
                {url}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === images.length - 1}
                  onClick={() => move(idx, 1)}
                  className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-danger)]"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
