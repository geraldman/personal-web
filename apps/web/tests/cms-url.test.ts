import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveVideoMimeType,
  sanitizeImageUrl,
  sanitizeLinkUrl,
  sanitizeMediaUrl,
} from "../src/lib/cms-url.ts";

test("sanitizeLinkUrl allows https, http, mailto, and safe root-relative paths", () => {
  assert.equal(sanitizeLinkUrl("  https://example.com/path?a=1  "), "https://example.com/path?a=1");
  assert.equal(sanitizeLinkUrl("http://example.com"), "http://example.com");
  assert.equal(sanitizeLinkUrl("mailto:hello@example.com"), "mailto:hello@example.com");
  assert.equal(sanitizeLinkUrl("/blog/writeup"), "/blog/writeup");
  assert.equal(sanitizeLinkUrl("/assets/cv/resume.pdf"), "/assets/cv/resume.pdf");
});

test("sanitizeLinkUrl rejects dangerous, protocol-relative, bare mailto, and empty values", () => {
  assert.equal(sanitizeLinkUrl(undefined), undefined);
  assert.equal(sanitizeLinkUrl(null), undefined);
  assert.equal(sanitizeLinkUrl(123), undefined);
  assert.equal(sanitizeLinkUrl(""), undefined);
  assert.equal(sanitizeLinkUrl("   "), undefined);
  assert.equal(sanitizeLinkUrl("//evil.example/path"), undefined);
  assert.equal(sanitizeLinkUrl("/\\evil.example/path"), undefined);
  assert.equal(sanitizeLinkUrl("javascript:alert(1)"), undefined);
  assert.equal(sanitizeLinkUrl("JAVASCRIPT:alert(1)"), undefined);
  assert.equal(sanitizeLinkUrl("java\tscript:alert(1)"), undefined);
  assert.equal(sanitizeLinkUrl("data:text/html,<script>alert(1)</script>"), undefined);
  assert.equal(sanitizeLinkUrl("vbscript:msgbox(1)"), undefined);
  assert.equal(sanitizeLinkUrl("ftp://example.com/file"), undefined);
  assert.equal(sanitizeLinkUrl("mailto:"), undefined);
  assert.equal(sanitizeLinkUrl("relative/path"), undefined);
});

test("sanitizeImageUrl allows safe root-relative paths without queries and Supabase public storage URLs", () => {
  assert.equal(sanitizeImageUrl(" /assets/images/cover.webp "), "/assets/images/cover.webp");
  assert.equal(
    sanitizeImageUrl(
      "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/a.webp",
    ),
    "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/projects/a.webp",
  );
});

test("sanitizeImageUrl rejects query strings on local paths, protocol-relative URLs, and non-matching hosts", () => {
  assert.equal(sanitizeImageUrl(null), undefined);
  assert.equal(sanitizeImageUrl(""), undefined);
  assert.equal(sanitizeImageUrl("   "), undefined);
  assert.equal(sanitizeImageUrl("/assets/images/cover.webp?v=1"), undefined);
  assert.equal(sanitizeImageUrl("//nislwsftpilrqilcvcie.supabase.co/a.webp"), undefined);
  assert.equal(sanitizeImageUrl("/\\evil.example/a.webp"), undefined);
  assert.equal(
    sanitizeImageUrl("http://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/a.webp"),
    undefined,
  );
  assert.equal(
    sanitizeImageUrl("https://evil.example/storage/v1/object/public/a.webp"),
    undefined,
  );
  assert.equal(
    sanitizeImageUrl("https://supabase.co/storage/v1/object/public/a.webp"),
    undefined,
  );
  assert.equal(
    sanitizeImageUrl("https://a.b.supabase.co/storage/v1/object/public/a.webp"),
    undefined,
  );
  assert.equal(
    sanitizeImageUrl("https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/"),
    undefined,
  );
  assert.equal(
    sanitizeImageUrl("https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/sign/a.webp"),
    undefined,
  );
  assert.equal(
    sanitizeImageUrl("https://nislwsftpilrqilcvcie.supabase.co:8443/storage/v1/object/public/a.webp"),
    undefined,
  );
  assert.equal(
    sanitizeImageUrl("https://user:pass@nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/a.webp"),
    undefined,
  );
  assert.equal(sanitizeImageUrl("data:image/svg+xml,<svg></svg>"), undefined);
  assert.equal(sanitizeImageUrl("javascript:alert(1)"), undefined);
});

test("sanitizeMediaUrl allows safe root-relative paths and https URLs", () => {
  assert.equal(sanitizeMediaUrl(" /assets/videos/demo.webm "), "/assets/videos/demo.webm");
  assert.equal(sanitizeMediaUrl("/assets/icons/logo.svg?v=2"), "/assets/icons/logo.svg?v=2");
  assert.equal(sanitizeMediaUrl("https://cdn.example.com/video.mp4"), "https://cdn.example.com/video.mp4");
  assert.equal(
    sanitizeMediaUrl(
      "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/icon.svg",
    ),
    "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/icon.svg",
  );
});

test("sanitizeMediaUrl rejects http, protocol-relative, script, data, and empty values", () => {
  assert.equal(sanitizeMediaUrl(undefined), undefined);
  assert.equal(sanitizeMediaUrl(""), undefined);
  assert.equal(sanitizeMediaUrl("   "), undefined);
  assert.equal(sanitizeMediaUrl("http://cdn.example.com/video.mp4"), undefined);
  assert.equal(sanitizeMediaUrl("//cdn.example.com/video.mp4"), undefined);
  assert.equal(sanitizeMediaUrl("/\\cdn.example.com/video.mp4"), undefined);
  assert.equal(sanitizeMediaUrl("javascript:alert(1)"), undefined);
  assert.equal(sanitizeMediaUrl("data:image/png;base64,AAAA"), undefined);
  assert.equal(sanitizeMediaUrl("mailto:hello@example.com"), undefined);
});

test("resolveVideoMimeType returns video/webm for .webm pathnames case-insensitively and video/mp4 otherwise", () => {
  assert.equal(resolveVideoMimeType("/assets/videos/demo.webm"), "video/webm");
  assert.equal(resolveVideoMimeType("/assets/videos/DEMO.WEBM"), "video/webm");
  assert.equal(resolveVideoMimeType("https://cdn.example.com/clip.webm?v=1#t=2"), "video/webm");
  assert.equal(resolveVideoMimeType("https://cdn.example.com/clip.mp4"), "video/mp4");
  assert.equal(resolveVideoMimeType("https://cdn.example.com/clip.mp4?format=webm"), "video/mp4");
  assert.equal(resolveVideoMimeType("/assets/videos/demo"), "video/mp4");
  assert.equal(resolveVideoMimeType(""), "video/mp4");
});
