import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractBucketObjectPath } from "../src/lib/storage-cleanup.ts";

describe("extractBucketObjectPath", () => {
  const supabaseUrl = "https://xyz.supabase.co";

  it("extracts object path from public portfolio-media URL", () => {
    const path = extractBucketObjectPath(
      "https://xyz.supabase.co/storage/v1/object/public/portfolio-media/projects/whispxr/abc.webp",
      supabaseUrl,
    );
    assert.equal(path, "projects/whispxr/abc.webp");
  });

  it("returns null for repo-relative paths, external URLs, other buckets, or null", () => {
    assert.equal(extractBucketObjectPath("/images/whispxr/whispxr1.png", supabaseUrl), null);
    assert.equal(extractBucketObjectPath("https://example.com/foo.png", supabaseUrl), null);
    assert.equal(
      extractBucketObjectPath(
        "https://xyz.supabase.co/storage/v1/object/public/other-bucket/a.webp",
        supabaseUrl,
      ),
      null,
    );
    assert.equal(extractBucketObjectPath(null, supabaseUrl), null);
    assert.equal(extractBucketObjectPath(undefined, supabaseUrl), null);
  });
});
