"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Spinner } from "@/components/shared/Spinner";
import {
  resolveFitBackgroundColor,
  type WebpCropSpec,
} from "@/lib/media/convert-webp";
import {
  applyDragDelta,
  clampCropState,
  computeCropOutputDimensions,
  computeCropSourceRect,
  computeFitDrawRect,
  computePreviewCssStyle,
  createDefaultCropState,
  MAX_CROP_ZOOM,
  MAX_FIT_SCALE,
  MIN_CROP_ZOOM,
  MIN_FIT_SCALE,
  type CropMode,
  type CropState,
} from "@/lib/media/crop-geometry";
import { cn } from "@/lib/utils";

export interface CropQueueResult {
  file: File;
  cropSpec: WebpCropSpec;
}

export interface ImageCropModalProps {
  files: File[];
  aspect: number;
  maxEdge: number;
  title?: string;
  submitting?: boolean;
  uploadProgress?: string | null;
  error?: string | null;
  onCancel: () => void;
  onConfirm: (results: CropQueueResult[]) => Promise<void> | void;
}

interface MediaMeta {
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  error: string | null;
}

interface EditableItemState {
  crop: CropState;
  skipped: boolean;
}

async function readImageDimensions(
  file: File,
  objectUrl: string,
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    try {
      return { width: bitmap.width, height: bitmap.height };
    } finally {
      bitmap.close();
    }
  }

  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error(`Could not decode image: ${file.name}`));
    img.src = objectUrl;
  });
}

function pointerDistance(
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function ImageCropModal({
  files,
  aspect,
  maxEdge,
  title,
  submitting = false,
  uploadProgress = null,
  error = null,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [showSafeGuide, setShowSafeGuide] = useState(true);
  const [mediaMetas, setMediaMetas] = useState<MediaMeta[]>([]);
  const [itemStates, setItemStates] = useState<EditableItemState[]>(() =>
    files.map(() => ({
      crop: createDefaultCropState("crop"),
      skipped: false,
    })),
  );

  const safeIndex = Math.min(activeIndex, Math.max(0, files.length - 1));
  const currentFile = files[safeIndex];
  const currentMeta = mediaMetas[safeIndex];
  const currentItem = itemStates[safeIndex] ?? {
    crop: createDefaultCropState("crop"),
    skipped: false,
  };

  // Load object URLs and natural dimensions asynchronously (Strict Mode safe).
  useEffect(() => {
    let cancelled = false;
    const urls = files.map((file) => URL.createObjectURL(file));

    void Promise.all(
      files.map(async (file, index): Promise<MediaMeta> => {
        try {
          const { width, height } = await readImageDimensions(file, urls[index]);
          return {
            objectUrl: urls[index],
            naturalWidth: width,
            naturalHeight: height,
            error: null,
          };
        } catch (err) {
          return {
            objectUrl: urls[index],
            naturalWidth: 0,
            naturalHeight: 0,
            error: err instanceof Error ? err.message : `Failed to load ${file.name}`,
          };
        }
      }),
    ).then((metas) => {
      if (!cancelled) {
        setMediaMetas(metas);
      }
    });

    return () => {
      cancelled = true;
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [files]);

  // Body scroll lock and Escape-to-close while modal is open.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        e.preventDefault();
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onCancel, submitting]);

  // Non-passive wheel listener on the crop stage for smooth zoom/scale.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent) {
      if (submitting || currentItem.skipped) return;
      e.preventDefault();
      const natW = currentMeta?.naturalWidth ?? 0;
      const natH = currentMeta?.naturalHeight ?? 0;
      if (natW <= 0 || natH <= 0) return;

      setItemStates((prev) =>
        prev.map((item, idx) => {
          if (idx !== safeIndex) return item;
          if (item.crop.mode === "fit") {
            const nextScale = item.crop.fitScale - e.deltaY * 0.0004;
            return {
              ...item,
              crop: clampCropState(
                { ...item.crop, fitScale: nextScale },
                natW,
                natH,
                aspect,
              ),
            };
          }
          const nextZoom = item.crop.zoom - e.deltaY * 0.0018;
          return {
            ...item,
            crop: clampCropState(
              { ...item.crop, zoom: nextZoom },
              natW,
              natH,
              aspect,
            ),
          };
        }),
      );
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [aspect, currentItem.skipped, currentMeta?.naturalHeight, currentMeta?.naturalWidth, safeIndex, submitting]);

  if (typeof document === "undefined" || files.length === 0) {
    return null;
  }

  function updateCurrentCrop(updater: (crop: CropState) => CropState) {
    const natW = currentMeta?.naturalWidth ?? 1;
    const natH = currentMeta?.naturalHeight ?? 1;
    setItemStates((prev) =>
      prev.map((item, idx) =>
        idx === safeIndex
          ? {
              ...item,
              crop: clampCropState(updater(item.crop), natW, natH, aspect),
            }
          : item,
      ),
    );
  }

  function setMode(mode: CropMode) {
    updateCurrentCrop((crop) => ({ ...crop, mode }));
  }

  function resetCurrent() {
    updateCurrentCrop((crop) => createDefaultCropState(crop.mode));
  }

  function toggleSkip(index: number) {
    setItemStates((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, skipped: !item.skipped } : item,
      ),
    );
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (submitting || currentItem.skipped) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      setDragging(true);
      pinchDistRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      pinchDistRef.current = pointerDistance(p1, p2);
      setDragging(false);
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (submitting || !pointersRef.current.has(e.pointerId)) return;
    const prevPoint = pointersRef.current.get(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const natW = currentMeta?.naturalWidth ?? 0;
    const natH = currentMeta?.naturalHeight ?? 0;
    if (natW <= 0 || natH <= 0) return;

    if (pointersRef.current.size === 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = pointerDistance(p1, p2);
      const prevDist = pinchDistRef.current;
      pinchDistRef.current = dist;

      if (prevDist && prevDist > 0) {
        const ratio = dist / prevDist;
        updateCurrentCrop((crop) =>
          crop.mode === "fit"
            ? { ...crop, fitScale: crop.fitScale * ratio }
            : { ...crop, zoom: crop.zoom * ratio },
        );
      }
      return;
    }

    if (pointersRef.current.size === 1 && prevPoint && stageRef.current) {
      const dx = e.clientX - prevPoint.x;
      const dy = e.clientY - prevPoint.y;
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      updateCurrentCrop((crop) =>
        applyDragDelta(crop, dx, dy, rect.width, rect.height, natW, natH, aspect),
      );
    }
  }

  function handlePointerEnd(e: React.PointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      setDragging(false);
    }
  }

  const isMulti = files.length > 1;
  const allLoaded = mediaMetas.length === files.length;

  const includedIndices = files
    .map((_, idx) => idx)
    .filter((idx) => !itemStates[idx]?.skipped && (mediaMetas[idx]?.naturalWidth ?? 0) > 0);

  const hasDims = Boolean(currentMeta && currentMeta.naturalWidth > 0 && currentMeta.naturalHeight > 0);

  const previewStyle = hasDims
    ? computePreviewCssStyle(
        currentItem.crop,
        currentMeta.naturalWidth,
        currentMeta.naturalHeight,
        aspect,
      )
    : null;

  const outputDims = hasDims
    ? currentItem.crop.mode === "crop"
      ? (() => {
          const src = computeCropSourceRect(
            currentItem.crop,
            currentMeta.naturalWidth,
            currentMeta.naturalHeight,
            aspect,
          );
          return computeCropOutputDimensions(src.sw, src.sh, maxEdge, aspect);
        })()
      : (() => {
          const fit = computeFitDrawRect(
            currentItem.crop,
            currentMeta.naturalWidth,
            currentMeta.naturalHeight,
            maxEdge,
            aspect,
          );
          return { width: fit.outWidth, height: fit.outHeight };
        })()
    : null;

  function handleConfirm() {
    if (submitting || includedIndices.length === 0) return;
    const fitBg = resolveFitBackgroundColor();

    const results: CropQueueResult[] = includedIndices.map((idx) => {
      const file = files[idx];
      const meta = mediaMetas[idx];
      const state = itemStates[idx].crop;

      if (state.mode === "crop") {
        const src = computeCropSourceRect(
          state,
          meta.naturalWidth,
          meta.naturalHeight,
          aspect,
        );
        const dims = computeCropOutputDimensions(src.sw, src.sh, maxEdge, aspect);
        const cropSpec: WebpCropSpec = {
          mode: "crop",
          sx: src.sx,
          sy: src.sy,
          sw: src.sw,
          sh: src.sh,
          outWidth: dims.width,
          outHeight: dims.height,
        };
        return { file, cropSpec };
      }

      const fit = computeFitDrawRect(
        state,
        meta.naturalWidth,
        meta.naturalHeight,
        maxEdge,
        aspect,
      );
      const cropSpec: WebpCropSpec = {
        mode: "fit",
        dx: fit.dx,
        dy: fit.dy,
        dw: fit.dw,
        dh: fit.dh,
        outWidth: fit.outWidth,
        outHeight: fit.outHeight,
        backgroundColor: fitBg,
      };
      return { file, cropSpec };
    });

    void onConfirm(results);
  }

  const aspectLabel = Math.abs(aspect - 16 / 10) < 0.01 ? "16:10" : `${aspect.toFixed(2)}:1`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ?? "Adjust image framing"}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 sm:p-5"
    >
      <div className="overlay-scrollbar flex max-h-[94vh] w-full max-w-3xl flex-col overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--color-text-primary)] sm:text-lg">
              {title ?? (isMulti ? `Adjust Images (${safeIndex + 1} / ${files.length})` : "Adjust Image Framing")}
            </h2>
            <p className="mt-0.5 truncate font-mono text-xs text-[var(--color-text-muted)]">
              {currentFile.name}
              {hasDims ? ` · ${currentMeta.naturalWidth} × ${currentMeta.naturalHeight}px source` : " · Loading dimensions..."}
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="min-h-[36px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-40"
          >
            Close
          </button>
        </div>

        {/* Mode selector & guides */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-0.5">
            <button
              type="button"
              disabled={submitting || currentItem.skipped}
              onClick={() => setMode("crop")}
              className={cn(
                "min-h-[34px] rounded px-3 text-xs font-medium transition-colors disabled:opacity-40",
                currentItem.crop.mode === "crop"
                  ? "bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]",
              )}
            >
              Crop {aspectLabel}
            </button>
            <button
              type="button"
              disabled={submitting || currentItem.skipped}
              onClick={() => setMode("fit")}
              className={cn(
                "min-h-[34px] rounded px-3 text-xs font-medium transition-colors disabled:opacity-40",
                currentItem.crop.mode === "fit"
                  ? "bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]",
              )}
            >
              Fit Whole Image
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowSafeGuide((v) => !v)}
              className={cn(
                "min-h-[34px] rounded-md border px-2.5 text-xs transition-colors",
                showSafeGuide
                  ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                  : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]",
              )}
            >
              Hover-safe guide
            </button>

            {isMulti && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => toggleSkip(safeIndex)}
                className={cn(
                  "min-h-[34px] rounded-md border px-2.5 text-xs font-medium transition-colors",
                  currentItem.skipped
                    ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                    : "border-[var(--color-border)] text-[var(--color-danger)] hover:border-[var(--color-danger)]",
                )}
              >
                {currentItem.skipped ? "Restore Image" : "Skip Image"}
              </button>
            )}
          </div>
        </div>

        {/* Interactive 16:10 crop / fit stage */}
        <div className="mt-3 flex justify-center rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            style={{ aspectRatio: String(aspect) }}
            className={cn(
              "relative w-full max-w-[600px] overflow-hidden rounded border border-[var(--color-border-hover)] bg-[var(--color-bg-secondary)] select-none touch-none",
              currentItem.crop.mode === "crop" && !currentItem.skipped
                ? dragging
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : "cursor-default",
            )}
          >
            {currentMeta?.error ? (
              <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs text-[var(--color-danger)]">
                {currentMeta.error}
              </div>
            ) : previewStyle && currentMeta ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview for interactive canvas crop */}
                <img
                  src={currentMeta.objectUrl}
                  alt={currentFile.name}
                  draggable={false}
                  style={{
                    width: `${previewStyle.widthPct}%`,
                    height: `${previewStyle.heightPct}%`,
                    left: `${previewStyle.leftPct}%`,
                    top: `${previewStyle.topPct}%`,
                  }}
                  className={cn(
                    "pointer-events-none absolute max-w-none",
                    currentItem.skipped && "opacity-25 grayscale",
                  )}
                />

                {/* Rule-of-thirds overlay in crop mode */}
                {currentItem.crop.mode === "crop" && !currentItem.skipped && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                  >
                    <div className="absolute inset-y-0 left-1/3 w-px bg-[var(--color-border)] opacity-60" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-[var(--color-border)] opacity-60" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-[var(--color-border)] opacity-60" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-[var(--color-border)] opacity-60" />
                  </div>
                )}

                {/* 3% card hover zoom safe-zone guide */}
                {showSafeGuide && !currentItem.skipped && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[1.5%] rounded-sm border border-dashed border-[var(--color-accent)] opacity-35"
                  />
                )}

                {currentItem.skipped && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
                    <span className="rounded-full border border-[var(--color-border-hover)] bg-[var(--color-surface)] px-3 py-1 font-mono text-xs text-[var(--color-text-secondary)]">
                      Skipped — will not upload
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center gap-2 text-xs text-[var(--color-text-muted)]">
                <Spinner size="sm" />
                <span>Loading preview...</span>
              </div>
            )}
          </div>
        </div>

        {/* Sliders & output readout */}
        <div className="mt-3 flex flex-col gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:flex-row sm:items-center sm:justify-between">
          {currentItem.crop.mode === "crop" ? (
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <label className="flex flex-1 items-center gap-3 text-xs text-[var(--color-text-secondary)]">
                <span className="shrink-0 uppercase tracking-wider">Zoom</span>
                <input
                  type="range"
                  min={MIN_CROP_ZOOM}
                  max={MAX_CROP_ZOOM}
                  step={0.01}
                  disabled={submitting || currentItem.skipped || !hasDims}
                  value={currentItem.crop.zoom}
                  onChange={(e) => {
                    const nextZoom = Number(e.target.value);
                    updateCurrentCrop((crop) => ({ ...crop, zoom: nextZoom }));
                  }}
                  className="h-1.5 flex-1 cursor-pointer accent-[var(--color-accent)] disabled:opacity-40"
                />
                <span className="w-12 text-right font-mono text-xs text-[var(--color-text-primary)]">
                  {currentItem.crop.zoom.toFixed(2)}×
                </span>
              </label>

              <button
                type="button"
                disabled={submitting || currentItem.skipped}
                onClick={resetCurrent}
                className="min-h-[32px] rounded border border-[var(--color-border)] px-2.5 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-40"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <label className="flex min-w-[180px] flex-1 items-center gap-3 text-xs text-[var(--color-text-secondary)]">
                <span className="shrink-0 uppercase tracking-wider">Fit Scale</span>
                <input
                  type="range"
                  min={MIN_FIT_SCALE}
                  max={MAX_FIT_SCALE}
                  step={0.01}
                  disabled={submitting || currentItem.skipped || !hasDims}
                  value={currentItem.crop.fitScale}
                  onChange={(e) => {
                    const nextScale = Number(e.target.value);
                    updateCurrentCrop((crop) => ({ ...crop, fitScale: nextScale }));
                  }}
                  className="h-1.5 flex-1 cursor-pointer accent-[var(--color-accent)] disabled:opacity-40"
                />
                <span className="w-11 text-right font-mono text-xs text-[var(--color-text-primary)]">
                  {Math.round(currentItem.crop.fitScale * 100)}%
                </span>
              </label>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={submitting || currentItem.skipped}
                  onClick={() => updateCurrentCrop((crop) => ({ ...crop, fitScale: 1 }))}
                  className={cn(
                    "min-h-[30px] rounded border px-2 text-xs",
                    Math.abs(currentItem.crop.fitScale - 1) < 0.005
                      ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]",
                  )}
                >
                  100%
                </button>
                <button
                  type="button"
                  disabled={submitting || currentItem.skipped}
                  onClick={() => updateCurrentCrop((crop) => ({ ...crop, fitScale: 0.94 }))}
                  className={cn(
                    "min-h-[30px] rounded border px-2 text-xs",
                    Math.abs(currentItem.crop.fitScale - 0.94) < 0.005
                      ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]",
                  )}
                >
                  94% Safe
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-2 font-mono text-[11px] text-[var(--color-text-muted)] sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
            <span>
              {currentItem.crop.mode === "crop"
                ? "Drag to pan · Scroll to zoom"
                : "Full image preserved · Dark card padding"}
            </span>
            {outputDims && (
              <span className="shrink-0 text-[var(--color-text-secondary)]">
                {outputDims.width} × {outputDims.height} WebP
              </span>
            )}
          </div>
        </div>

        {/* Multi-image batch queue strip */}
        {isMulti && (
          <div className="mt-4 space-y-2 border-t border-[var(--color-border)] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--color-text-secondary)]">
                Batch queue — adjust each image independently ({includedIndices.length} of{" "}
                {files.length} will upload)
              </span>
              <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                Image {safeIndex + 1} / {files.length}
              </span>
            </div>

            <div className="overlay-scrollbar flex gap-2 overflow-x-auto pb-1">
              {files.map((file, idx) => {
                const meta = mediaMetas[idx];
                const state = itemStates[idx];
                const isActive = idx === safeIndex;
                const badgeText = meta?.error
                  ? "Error"
                  : state?.skipped
                    ? "Skip"
                    : state?.crop.mode === "fit"
                      ? "Fit"
                      : "Crop";

                return (
                  <button
                    key={`${file.name}-${file.size}-${idx}`}
                    type="button"
                    disabled={submitting}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "flex w-28 shrink-0 flex-col gap-1 rounded-md border p-1.5 text-left transition-colors",
                      isActive
                        ? "border-[var(--color-border-hover)] bg-[var(--color-surface-hover)]"
                        : "border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-border-hover)]",
                      state?.skipped && "opacity-55",
                    )}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded bg-[var(--color-bg-secondary)]">
                      {meta?.objectUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- local blob queue thumbnail
                        <img
                          src={meta.objectUrl}
                          alt={`Queue ${idx + 1}: ${file.name}`}
                          className={cn(
                            "h-full w-full",
                            state?.crop.mode === "fit" ? "object-contain" : "object-cover",
                          )}
                        />
                      ) : null}
                      <span className="absolute left-1 top-1 rounded bg-black/75 px-1 font-mono text-[10px] text-[var(--color-text-primary)]">
                        #{idx + 1}
                      </span>
                      <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 font-mono text-[10px] text-[var(--color-text-secondary)]">
                        {badgeText}
                      </span>
                    </div>
                    <span className="truncate font-mono text-[10px] text-[var(--color-text-muted)]">
                      {file.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-3 text-xs text-[var(--color-danger)]">{error}</p>
        )}

        {/* Modal footer actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onCancel}
              className="min-h-[40px] rounded-md border border-[var(--color-border)] px-3.5 text-xs font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text-primary)] disabled:opacity-40"
            >
              Cancel
            </button>

            {isMulti && (
              <>
                <button
                  type="button"
                  disabled={submitting || safeIndex === 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  className="min-h-[40px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] disabled:opacity-35"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  disabled={submitting || safeIndex >= files.length - 1}
                  onClick={() => setActiveIndex((i) => Math.min(files.length - 1, i + 1))}
                  className="min-h-[40px] rounded-md border border-[var(--color-border)] px-3 text-xs text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)] disabled:opacity-35"
                >
                  Next →
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={submitting || !allLoaded || includedIndices.length === 0}
            onClick={handleConfirm}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-4 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
          >
            {submitting && <Spinner size="xs" />}
            <span>
              {submitting
                ? uploadProgress ?? "Cropping & uploading..."
                : isMulti
                  ? `Crop & Upload (${includedIndices.length})`
                  : "Apply & Upload"}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
