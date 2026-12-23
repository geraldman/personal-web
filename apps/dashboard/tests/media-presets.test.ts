import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildStoragePath,
  computeTargetDimensions,
  MEDIA_PRESETS,
  validateUploadMeta,
} from "../src/lib/media/presets.ts";

describe("media presets", () => {
  it("scales dimensions down preserving aspect ratio without upscaling", () => {
    assert.deepEqual(computeTargetDimensions(3840, 2160, 1920), {
      width: 1920,
      height: 1080,
    });
    assert.deepEqual(computeTargetDimensions(800, 600, 1920), {
      width: 800,
      height: 600,
    });
    assert.deepEqual(computeTargetDimensions(1000, 2000, 1200), {
      width: 600,
      height: 1200,
    });
  });

  it("enforces per-slot MIME allowlists and byte caps", () => {
    const bigVideo = validateUploadMeta("project-video", "video/mp4", 21 * 1024 * 1024);
    assert.equal(bigVideo.ok, false);

    const okVideo = validateUploadMeta("project-video", "video/mp4", 19 * 1024 * 1024);
    assert.equal(okVideo.ok, true);

    const bigGif = validateUploadMeta("project-gif", "image/gif", 11 * 1024 * 1024);
    assert.equal(bigGif.ok, false);

    const bigSvg = validateUploadMeta("skill-logo", "image/svg+xml", 600 * 1024);
    assert.equal(bigSvg.ok, false);

    const badMime = validateUploadMeta("profile-cv", "image/png", 1024);
    assert.equal(badMime.ok, false);

    const okPdf = validateUploadMeta("profile-cv", "application/pdf", 2 * 1024 * 1024);
    assert.equal(okPdf.ok, true);
  });

  it("uses 128px maxEdge for skill-logo and link-icon presets", () => {
    assert.equal(MEDIA_PRESETS["skill-logo"].maxEdge, 128);
    assert.equal(MEDIA_PRESETS["link-icon"].maxEdge, 128);
  });

  it("builds canonical storage paths per slot", () => {
    const skillPath = buildStoragePath("skill-logo", "redpanda", "webp");
    assert.match(skillPath, /^skills\/redpanda-[0-9a-f-]+\.webp$/);

    const projectPath = buildStoragePath("project-image", "whispxr", "webp");
    assert.match(projectPath, /^projects\/whispxr\/[0-9a-f-]+\.webp$/);

    const cvPath = buildStoragePath("profile-cv", "main", "pdf");
    assert.match(cvPath, /^profile\/cv-[0-9a-f-]+\.pdf$/);
  });
});
