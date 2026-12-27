"use client";

import { useId, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ImageCropModal,
  type CropQueueResult,
} from "@/components/shared/ImageCropModal";
import { Spinner } from "@/components/shared/Spinner";
import { MEDIA_PRESETS, type MediaSlot } from "@/lib/media/presets";
import {
  convertImageToWebp,
  isConvertibleRasterMime,
  type WebpCropSpec,
} from "@/lib/media/convert-webp";
import { isCroppableImageUrl } from "@/lib/media/crop-geometry";
import { fetchExistingImageAsFile } from "@/lib/media/fetch-existing-image";
import { PORTFOLIO_MEDIA_BUCKET } from "@/lib/storage-cleanup";

interface MediaUploaderProps {
  slot: MediaSlot;
  entitySlug: string;
  value: string;
  onChange: (url: string) => void;
  label: string;
  helperText?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaUploader({
  slot,
  entitySlug,
  value,
  onChange,
  label,
  helperText,
}: MediaUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const preset = MEDIA_PRESETS[slot];
  const cropAspect = preset.cropAspect;

  const [uploading, setUploading] = useState(false);
  const [loadingExistingCrop, setLoadingExistingCrop] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [badge, setBadge] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [pendingCropFiles, setPendingCropFiles] = useState<File[] | null>(null);
  const [cropSessionKey, setCropSessionKey] = useState(0);

  async function processAndUpload(
    file: File,
    cropSpec?: WebpCropSpec,
  ): Promise<boolean> {
    setUploading(true);
    setError(null);
    setCropError(null);
    setBadge(null);

    try {
      const isSvg =
        file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");

      if (isSvg) {
        if (!preset.allowedMimes.includes("image/svg+xml")) {
          throw new Error(`SVG files are not allowed for ${slot}.`);
        }

        const form = new FormData();
        form.set("slot", slot);
        form.set("entitySlug", entitySlug || "item");
        form.set("file", file);

        const res = await fetch("/api/upload/svg", { method: "POST", body: form });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error ?? "SVG upload failed.");
        }

        setBadge(`Sanitized SVG (${formatBytes(file.size)})`);
        onChange(json.publicUrl);
        return true;
      }

      let uploadFile: Blob = file;
      let uploadMime = file.type;
      let savingsBadge: string | null = null;

      if (
        (preset.kind === "raster" || preset.kind === "raster-or-svg") &&
        isConvertibleRasterMime(file.type)
      ) {
        const converted = await convertImageToWebp(
          file,
          preset.maxEdge ?? 1920,
          preset.quality ?? 0.85,
          cropSpec,
        );
        uploadFile = converted.blob;
        uploadMime = "image/webp";

        const pct =
          converted.originalBytes > 0
            ? Math.round((1 - converted.convertedBytes / converted.originalBytes) * 100)
            : 0;
        const origExt = (file.type.split("/")[1] || "IMG").toUpperCase();
        const modeTag = cropSpec
          ? cropSpec.mode === "fit"
            ? `${converted.width}×${converted.height} Fit · `
            : `${converted.width}×${converted.height} Crop · `
          : "";
        savingsBadge = `${modeTag}${formatBytes(converted.originalBytes)} ${origExt} -> ${formatBytes(converted.convertedBytes)} WebP (${pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`})`;
      } else {
        savingsBadge = `Uploaded ${formatBytes(file.size)}`;
      }

      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slot,
          entitySlug: entitySlug || "item",
          mimeType: uploadMime,
          sizeBytes: uploadFile.size,
        }),
      });

      const signJson = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signJson.error ?? "Failed to request upload URL.");
      }

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(PORTFOLIO_MEDIA_BUCKET)
        .uploadToSignedUrl(signJson.path, signJson.token, uploadFile, {
          contentType: uploadMime,
          cacheControl: "31536000",
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      setBadge(savingsBadge);
      onChange(signJson.publicUrl);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      if (cropSpec) {
        setCropError(msg);
      } else {
        setError(msg);
      }
      return false;
    } finally {
      setUploading(false);
    }
  }

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    const isSvg =
      file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");

    if (cropAspect && !isSvg && isConvertibleRasterMime(file.type)) {
      setError(null);
      setCropError(null);
      setPendingCropFiles([file]);
      setCropSessionKey((k) => k + 1);
      return;
    }

    void processAndUpload(file);
  }

  async function handleRecropExisting() {
    if (!cropAspect || !value) return;
    setLoadingExistingCrop(true);
    setError(null);
    setCropError(null);
    try {
      const file = await fetchExistingImageAsFile(
        value,
        `${entitySlug || slot}.webp`,
      );
      setPendingCropFiles([file]);
      setCropSessionKey((k) => k + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load existing image for cropping.",
      );
    } finally {
      setLoadingExistingCrop(false);
    }
  }

  async function handleCropConfirm(results: CropQueueResult[]) {
    const first = results[0];
    if (!first) {
      setPendingCropFiles(null);
      return;
    }
    const ok = await processAndUpload(first.file, first.cropSpec);
    if (ok) {
      setPendingCropFiles(null);
    }
  }

  const isVideo = slot === "project-video";
  const isPdf = slot === "profile-cv";
  const canRecrop = Boolean(cropAspect && value && isCroppableImageUrl(value));

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-xs font-medium uppercase tracking-wider text-[var(--color-text-secondary)]"
      >
        {label}
      </label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col gap-3 rounded-md border border-dashed p-3 transition-colors ${
          dragActive
            ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)]"
            : "border-[var(--color-border)] bg-[var(--color-surface)]"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept={preset.acceptAttr}
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading || loadingExistingCrop}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)] disabled:opacity-50"
          >
            {uploading && <Spinner size="xs" />}
            <span>{uploading ? "Converting & uploading..." : "Choose or drop file"}</span>
          </button>

          {canRecrop && (
            <button
              type="button"
              disabled={uploading || loadingExistingCrop}
              onClick={() => void handleRecropExisting()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
            >
              {loadingExistingCrop && <Spinner size="xs" />}
              <span>{loadingExistingCrop ? "Loading..." : "Crop"}</span>
            </button>
          )}

          {value && (
            <button
              type="button"
              disabled={uploading || loadingExistingCrop}
              onClick={() => {
                setBadge(null);
                setError(null);
                onChange("");
              }}
              className="min-h-[40px] rounded-md px-2 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-danger)] disabled:opacity-40"
            >
              Clear
            </button>
          )}

          {badge && (
            <span className="rounded-full border border-[var(--color-border)] px-2.5 py-1 font-mono text-[11px] text-[var(--color-success)]">
              {badge}
            </span>
          )}
        </div>

        <input
          id={inputId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste URL / repo-relative path (e.g. /images/...)"
          className="min-h-[40px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 font-mono text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
        />

        {value && !isVideo && !isPdf && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- supports arbitrary preview URLs and SVGs */}
            <img
              src={value}
              alt={`${label} preview`}
              className={
                cropAspect
                  ? "aspect-[16/10] w-28 shrink-0 rounded border border-[var(--color-border)] bg-[var(--color-bg-secondary)] object-cover"
                  : "h-16 w-24 shrink-0 rounded border border-[var(--color-border)] bg-[var(--color-bg)] object-contain p-1"
              }
            />
            <span className="min-w-0 truncate font-mono text-xs text-[var(--color-text-muted)]">
              {value}
            </span>
          </div>
        )}

        {value && isVideo && (
          <video
            src={value}
            controls
            muted
            className="max-h-36 rounded border border-[var(--color-border)] bg-[var(--color-bg)]"
          />
        )}

        {value && isPdf && (
          <p className="font-mono text-xs text-[var(--color-text-secondary)]">
            Current PDF: {value}
          </p>
        )}

        {helperText && (
          <p className="text-xs text-[var(--color-text-muted)]">{helperText}</p>
        )}
        {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}
      </div>

      {pendingCropFiles && cropAspect ? (
        <ImageCropModal
          key={cropSessionKey}
          files={pendingCropFiles}
          aspect={cropAspect}
          maxEdge={preset.maxEdge ?? 1920}
          title={`Adjust ${label}`}
          submitting={uploading}
          uploadProgress="Converting & uploading..."
          error={cropError}
          onCancel={() => {
            if (!uploading) {
              setPendingCropFiles(null);
              setCropError(null);
            }
          }}
          onConfirm={handleCropConfirm}
        />
      ) : null}
    </div>
  );
}
