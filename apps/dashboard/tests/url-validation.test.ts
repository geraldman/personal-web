import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateLinkUrl, validateMediaUrl } from "../src/lib/url-validation.ts";

describe("validateLinkUrl", () => {
  it("normalizes empty, null, undefined, and whitespace values to null", () => {
    for (const raw of ["", "   ", "\t\n", null, undefined]) {
      assert.deepEqual(validateLinkUrl(raw, "Link URL"), { ok: true, value: null });
    }
  });

  it("accepts https, http, and root-relative paths", () => {
    assert.deepEqual(validateLinkUrl(" https://example.com/path?a=1 ", "Link URL"), {
      ok: true,
      value: "https://example.com/path?a=1",
    });
    assert.deepEqual(validateLinkUrl("http://example.com", "Link URL"), {
      ok: true,
      value: "http://example.com",
    });
    assert.deepEqual(validateLinkUrl("/projects/demo", "Link URL"), {
      ok: true,
      value: "/projects/demo",
    });
  });

  it("allows mailto: only when allowMailto is enabled", () => {
    const rejected = validateLinkUrl("mailto:owner@example.com", "URL");
    assert.equal(rejected.ok, false);

    assert.deepEqual(
      validateLinkUrl("mailto:owner@example.com", "URL", { allowMailto: true }),
      { ok: true, value: "mailto:owner@example.com" },
    );
  });

  it("rejects protocol-relative, backslash-relative, dangerous schemes, and malformed URLs", () => {
    const invalid = [
      "//evil.example/path",
      "/\\evil.example/path",
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "not-a-url",
      "https:example.com",
      "https://example.com/\nfoo",
    ];
    for (const raw of invalid) {
      const res = validateLinkUrl(raw, "Link URL", { allowMailto: true });
      assert.equal(res.ok, false, `expected rejection for: ${raw}`);
    }
  });
});

describe("validateMediaUrl", () => {
  it("normalizes empty, null, undefined, and whitespace values to null", () => {
    for (const raw of ["", "   ", null, undefined]) {
      assert.deepEqual(validateMediaUrl(raw, "Image URL"), { ok: true, value: null });
    }
  });

  it("accepts https URLs and root-relative paths", () => {
    assert.deepEqual(
      validateMediaUrl("https://cdn.example.com/media/icon.svg", "Image URL"),
      { ok: true, value: "https://cdn.example.com/media/icon.svg" },
    );
    assert.deepEqual(validateMediaUrl("/assets/preview.png", "Image URL"), {
      ok: true,
      value: "/assets/preview.png",
    });
  });

  it("rejects http, mailto, bare text, protocol-relative, dangerous schemes, and malformed URLs", () => {
    const invalid = [
      "http://example.com/image.png",
      "mailto:owner@example.com",
      "WZ",
      "//evil.example/image.png",
      "/\\evil.example/image.png",
      "data:image/svg+xml;base64,PHN2Zz4=",
      "javascript:alert(1)",
      "https:example.com/a.png",
      "https://example.com/\tbad.png",
    ];
    for (const raw of invalid) {
      const res = validateMediaUrl(raw, "Image URL");
      assert.equal(res.ok, false, `expected rejection for: ${raw}`);
    }
  });
});
