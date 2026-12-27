import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyDragDelta,
  CARD_ASPECT,
  clampCropState,
  computeCropOutputDimensions,
  computeCropSourceRect,
  computeFitDrawRect,
  computePreviewCssStyle,
  createDefaultCropState,
  isCroppableImageUrl,
  MAX_RECROP_BYTES,
  validateFetchedRasterBlob,
} from "../src/lib/media/crop-geometry.ts";

describe("crop geometry (16:10 project & certificate cards)", () => {
  it("centers a 1920x1080 screenshot inside 16:10 crop and clamps pan to image bounds", () => {
    const initial = createDefaultCropState("crop");
    const rect = computeCropSourceRect(initial, 1920, 1080, CARD_ASPECT);

    assert.equal(Math.round(rect.sw), 1728);
    assert.equal(Math.round(rect.sh), 1080);
    assert.equal(Math.round(rect.sx), 96);
    assert.equal(Math.round(rect.sy), 0);

    // Drag far right (image moves right -> viewport shifts to left edge sx = 0)
    const pannedLeft = applyDragDelta(initial, 5000, 0, 800, 500, 1920, 1080, CARD_ASPECT);
    const leftRect = computeCropSourceRect(pannedLeft, 1920, 1080, CARD_ASPECT);
    assert.equal(Math.round(leftRect.sx), 0);
    assert.equal(Math.round(leftRect.sy), 0);

    // Drag far left (viewport shifts to right edge sx = 1920 - 1728 = 192)
    const pannedRight = applyDragDelta(initial, -5000, 0, 800, 500, 1920, 1080, CARD_ASPECT);
    const rightRect = computeCropSourceRect(pannedRight, 1920, 1080, CARD_ASPECT);
    assert.equal(Math.round(rightRect.sx), 192);
  });

  it("fits a 1920x800 ultrawide image inside 1920x1200 without trimming edges", () => {
    const state = createDefaultCropState("fit");
    const fit = computeFitDrawRect(state, 1920, 800, 1920, CARD_ASPECT);

    assert.equal(fit.outWidth, 1920);
    assert.equal(fit.outHeight, 1200);
    assert.equal(Math.round(fit.dw), 1920);
    assert.equal(Math.round(fit.dh), 800);
    assert.equal(Math.round(fit.dx), 0);
    assert.equal(Math.round(fit.dy), 200);

    // 94% hover-safe fit scale adds uniform padding around all edges
    const safeFit = computeFitDrawRect({ ...state, fitScale: 0.94 }, 1920, 800, 1920, CARD_ASPECT);
    assert.equal(safeFit.outWidth, 1920);
    assert.equal(safeFit.outHeight, 1200);
    assert.ok(safeFit.dx > 50);
    assert.ok(safeFit.dy > 200);
  });

  it("handles tall portrait images in both crop and fit modes within maxEdge", () => {
    const cropRect = computeCropSourceRect(
      createDefaultCropState("crop"),
      1000,
      2000,
      CARD_ASPECT,
    );
    assert.equal(Math.round(cropRect.sw), 1000);
    assert.equal(Math.round(cropRect.sh), 625);
    assert.equal(Math.round(cropRect.sx), 0);
    assert.equal(Math.round(cropRect.sy), 688);

    const fit = computeFitDrawRect(
      createDefaultCropState("fit"),
      1000,
      2000,
      1920,
      CARD_ASPECT,
    );
    assert.equal(fit.outWidth, 1920);
    assert.equal(fit.outHeight, 1200);
    assert.equal(Math.round(fit.dw), 600);
    assert.equal(Math.round(fit.dh), 1200);
    assert.equal(Math.round(fit.dx), 660);
    assert.equal(Math.round(fit.dy), 0);
  });

  it("never upscales small cropped images and caps oversized ones at maxEdge", () => {
    assert.deepEqual(computeCropOutputDimensions(800, 500, 1920, CARD_ASPECT), {
      width: 800,
      height: 500,
    });
    assert.deepEqual(computeCropOutputDimensions(3200, 2000, 1920, CARD_ASPECT), {
      width: 1920,
      height: 1200,
    });
    assert.deepEqual(computeCropOutputDimensions(3200, 2000, 1600, CARD_ASPECT), {
      width: 1600,
      height: 1000,
    });
  });

  it("keeps preview CSS percentages in exact parity with crop and fit draw rects", () => {
    const cropState = { ...createDefaultCropState("crop"), zoom: 2, cx: 0.7, cy: 0.3 };
    const rect = computeCropSourceRect(cropState, 1920, 1080, CARD_ASPECT);
    const css = computePreviewCssStyle(cropState, 1920, 1080, CARD_ASPECT);

    // Source left edge (sx) maps to 0% of viewport: leftPct + (sx / natW) * widthPct === 0
    const mappedLeft = css.leftPct + (rect.sx / 1920) * css.widthPct;
    const mappedRight = css.leftPct + ((rect.sx + rect.sw) / 1920) * css.widthPct;
    const mappedTop = css.topPct + (rect.sy / 1080) * css.heightPct;
    const mappedBottom = css.topPct + ((rect.sy + rect.sh) / 1080) * css.heightPct;

    assert.ok(Math.abs(mappedLeft - 0) < 1e-6);
    assert.ok(Math.abs(mappedRight - 100) < 1e-6);
    assert.ok(Math.abs(mappedTop - 0) < 1e-6);
    assert.ok(Math.abs(mappedBottom - 100) < 1e-6);

    // Fit mode parity on ultrawide 1920x800
    const fitState = createDefaultCropState("fit");
    const fitRect = computeFitDrawRect(fitState, 1920, 800, 1920, CARD_ASPECT);
    const fitCss = computePreviewCssStyle(fitState, 1920, 800, CARD_ASPECT);
    assert.ok(Math.abs(fitCss.widthPct - (fitRect.dw / fitRect.outWidth) * 100) < 1e-6);
    assert.ok(Math.abs(fitCss.heightPct - (fitRect.dh / fitRect.outHeight) * 100) < 1e-6);
    assert.ok(Math.abs(fitCss.topPct - (fitRect.dy / fitRect.outHeight) * 100) < 1e-6);
  });

  it("defensively clamps NaN and extreme values", () => {
    const clamped = clampCropState(
      { mode: "crop", cx: Number.NaN, cy: 99, zoom: 50, fitScale: -2 },
      1920,
      1080,
      CARD_ASPECT,
    );
    assert.equal(clamped.zoom, 4);
    assert.equal(clamped.fitScale, 0.75);
    assert.ok(clamped.cx >= 0 && clamped.cx <= 1);
    assert.ok(clamped.cy >= 0 && clamped.cy <= 1);
  });

  it("validates croppable image URLs and rejects unsafe or non-raster formats", () => {
    assert.equal(
      isCroppableImageUrl("https://abc.supabase.co/storage/v1/object/public/portfolio-media/projects/demo/1.webp"),
      true,
    );
    assert.equal(isCroppableImageUrl("/images/project/cover.png"), true);
    assert.equal(isCroppableImageUrl("https://abc.supabase.co/logo.svg"), false);
    assert.equal(isCroppableImageUrl("https://abc.supabase.co/demo.gif"), false);
    assert.equal(isCroppableImageUrl("https://abc.supabase.co/demo.webm"), false);
    assert.equal(isCroppableImageUrl("https://abc.supabase.co/cv.pdf"), false);
    assert.equal(isCroppableImageUrl("javascript:alert(1)"), false);
    assert.equal(isCroppableImageUrl("//evil.example/img.png"), false);
    assert.equal(isCroppableImageUrl("http://insecure.example/img.png"), false);
    assert.equal(isCroppableImageUrl(""), false);
  });

  it("enforces MIME allowlist and size cap on fetched re-crop blobs", () => {
    assert.deepEqual(validateFetchedRasterBlob("image/webp; charset=binary", 1024), {
      ok: true,
      mime: "image/webp",
    });
    assert.equal(validateFetchedRasterBlob("image/svg+xml", 1024).ok, false);
    assert.equal(validateFetchedRasterBlob("text/html", 1024).ok, false);
    assert.equal(validateFetchedRasterBlob("image/png", 0).ok, false);
    assert.equal(validateFetchedRasterBlob("image/png", MAX_RECROP_BYTES + 1).ok, false);
  });
});
