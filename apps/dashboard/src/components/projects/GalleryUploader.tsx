"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ImageCropModal,
  type CropQueueResult,
} from "@/components/shared/ImageCropModal";
import { Spinner } from "@/components/shared/Spinner";
import { MEDIA_PRESETS } from "@/lib/media/presets";
import {
  convertImageToWebp,
  isConvertibleRasterMime,
} from "@/lib/media/convert-webp";
import { CARD_ASPECT, isCroppableImageUrl } from "@/lib/media/crop-geometry";
import { fetchExistingImageAsFile } from "@/lib/media/fetch-existing-image";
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
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [pendingBatch, setPendingBatch] = useState<File[] | null>(null);
  const [recropIndex, setRecropIndex] = useState<number | null>(null);
  const [loadingCropIndex, setLoadingCropIndex] = useState<number | null>(null);
  const [cropSessionKey, setCropSessionKey] = useState(0);

  const preset = MEDIA_PRESETS["project-image"];
  const cropAspect = preset.cropAspect ?? CARD_ASPECT;

  function queueFilesForCrop(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setCropError(null);
    setStatus(null);

    const fileArray = Array.from(files);
    const invalid = fileArray.find((f) => !isConvertibleRasterMime(f.type));
    if (invalid) {
      setError(`Unsupported gallery image type: ${invalid.type || invalid.name}`);
      return;
    }

    setRecropIndex(null);
    setPendingBatch(fileArray);
    setCropSessionKey((k) => k + 1);
  }

  async function handleRecropRow(index: number, url: string) {
    setLoadingCropIndex(index);
    setError(null);
    setCropError(null);
    setStatus(null);

    try {
      const file = await fetchExistingImageAsFile(
        url,
        `${entitySlug || "project"}-${index + 1}.webp`,
      );
      setRecropIndex(index);
      setPendingBatch([file]);
      setCropSessionKey((k) => k + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load gallery image for cropping.",
      );
    } finally {
      setLoadingCropIndex(null);
    }
  }

  async function handleCropConfirm(results: CropQueueResult[]) {
    if (results.length === 0) {
      setPendingBatch(null);
      setRecropIndex(null);
      return;
    }

    setUploading(true);
    setError(null);
    setCropError(null);
    setStatus(null);

    const nextUrls: string[] = [];
    const uploadedFiles = new Set<File>();
    let committed = images;
    let totalOrig = 0;
    let totalConv = 0;
    const isSingleReplace = recropIndex !== null && results.length === 1;

    try {
      const supabase = createClient();

      for (let i = 0; i < results.length; i++) {
        const { file, cropSpec } = results[i];
        setUploadProgress(
          results.length > 1
            ? `Uploading ${i + 1} / ${results.length}...`
            : "Converting & uploading...",
        );

        const converted = await convertImageToWebp(
          file,
          preset.maxEdge ?? 1920,
          preset.quality ?? 0.82,
          cropSpec,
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
        uploadedFiles.add(file);

        if (isSingleReplace && recropIndex !== null && recropIndex < committed.length) {
          const replaced = [...committed];
          replaced[recropIndex] = signJson.publicUrl;
          committed = replaced;
          onChange(committed);
        } else {
          committed = [...committed, signJson.publicUrl];
          onChange(committed);
        }
      }

      const savedPct = totalOrig > 0 ? Math.round((1 - totalConv / totalOrig) * 100) : 0;
      if (isSingleReplace && recropIndex !== null) {
        setStatus(
          `Updated gallery image #${recropIndex + 1} (${savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`} WebP).`,
        );
      } else {
        setStatus(
          `Added ${nextUrls.length} WebP image${nextUrls.length === 1 ? "" : "s"} (${savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}).`,
        );
      }

      setPendingBatch(null);
      setRecropIndex(null);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Gallery upload failed.";
      const message =
        nextUrls.length > 0
          ? `Added ${nextUrls.length} image${nextUrls.length === 1 ? "" : "s"} before error: ${reason}`
          : reason;
      if (uploadedFiles.size > 0 && pendingBatch) {
        const remaining = pendingBatch.filter((file) => !uploadedFiles.has(file));
        setPendingBatch(remaining.length > 0 ? remaining : null);
        if (remaining.length > 0) {
          setCropSessionKey((k) => k + 1);
        }
      }
      setCropError(message);
      setError(message);
    } finally {
      setUploading(false);
      setUploadProgress(null);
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
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        queueFilesForCrop(e.dataTransfer.files);
      }}
      className={`space-y-3 rounded-md border p-4 transition-colors ${
        dragActive
          ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)]"
          : "border-[var(--color-border)] bg-[var(--color-surface)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-text-secondary)]">
            Gallery Carousel Images ({images.length})
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Multi-select or drop PNG/JPG/WebP — crop or fit each image independently to 16:10 before upload.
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
              queueFilesForCrop(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading || loadingCropIndex !== null}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] disabled:opacity-50"
          >
            {uploading && <Spinner size="xs" />}
            <span>{uploading ? uploadProgress ?? "Converting & uploading..." : "+ Upload Gallery Images"}</span>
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
          {images.map((url, idx) => {
            const canCropRow = isCroppableImageUrl(url);
            const rowLoading = loadingCropIndex === idx;

            return (
              <div
                key={`${url}-${idx}`}
                className="flex items-center gap-3 rounded border border-[var(--color-border)] bg-[var(--color-bg)] p-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary project gallery preview */}
                <img
                  src={url}
                  alt={`Gallery ${idx + 1}`}
                  className="aspect-[16/10] w-20 shrink-0 rounded bg-[var(--color-bg-secondary)] object-cover"
                />
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-[var(--color-text-secondary)]">
                  {url}
                </span>
                <div className="flex items-center gap-1">
                  {canCropRow && (
                    <button
                      type="button"
                      disabled={uploading || loadingCropIndex !== null}
                      onClick={() => void handleRecropRow(idx, url)}
                      className="inline-flex items-center gap-1 rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-40"
                    >
                      {rowLoading && <Spinner size="xs" />}
                      <span>{rowLoading ? "Loading" : "Crop"}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={idx === 0 || uploading || loadingCropIndex !== null}
                    onClick={() => move(idx, -1)}
                    className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1 || uploading || loadingCropIndex !== null}
                    onClick={() => move(idx, 1)}
                    className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    disabled={uploading || loadingCropIndex !== null}
                    onClick={() => onChange(images.filter((_, i) => i !== idx))}
                    className="rounded border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-danger)] disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pendingBatch && pendingBatch.length > 0 ? (
        <ImageCropModal
          key={cropSessionKey}
          files={pendingBatch}
          aspect={cropAspect}
          maxEdge={preset.maxEdge ?? 1920}
          title={
            recropIndex !== null
              ? `Adjust Gallery Image #${recropIndex + 1}`
              : undefined
          }
          submitting={uploading}
          uploadProgress={uploadProgress}
          error={cropError}
          onCancel={() => {
            if (!uploading) {
              setPendingBatch(null);
              setRecropIndex(null);
              setCropError(null);
            }
          }}
          onConfirm={handleCropConfirm}
        />
      ) : null}
    </div>
  );
}
