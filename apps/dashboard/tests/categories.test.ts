import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  slugifyCategoryLabel,
  validateCategoryInput,
  planCategoryReorder,
  canDeleteCategory,
  buildCategoryLabelMap,
  getCategoryLabel,
} from "../src/lib/categories.ts";

describe("slugifyCategoryLabel", () => {
  it("converts labels into lowercase hyphenated slugs", () => {
    assert.equal(slugifyCategoryLabel("AI & Machine Learning!"), "ai-machine-learning");
    assert.equal(slugifyCategoryLabel("  Web / Cloud  "), "web-cloud");
    assert.equal(slugifyCategoryLabel("   "), "");
  });
});

describe("validateCategoryInput", () => {
  it("rejects empty or whitespace-only labels", () => {
    for (const label of ["", "   ", "\t\n"]) {
      const res = validateCategoryInput({ slug: "valid-slug", label });
      assert.equal(res.ok, false, `expected label "${label}" to be rejected`);
    }
  });

  it("rejects uppercase, underscores, leading/trailing hyphens, consecutive hyphens, and empty slugs", () => {
    for (const slug of ["AI_ML", "Upper", "has_underscore", "-leading", "trailing-", "a--b", "", "   "]) {
      const res = validateCategoryInput({ slug, label: "Valid Label" });
      assert.equal(res.ok, false, `expected slug "${slug}" to be rejected`);
    }
  });

  it("trims valid slug and label", () => {
    const res = validateCategoryInput({ slug: " ai-ml ", label: "  AI & ML  " });
    assert.deepEqual(res, { ok: true, slug: "ai-ml", label: "AI & ML" });
  });

  it('rejects reserved slug "all"', () => {
    const res = validateCategoryInput({ slug: "all", label: "All" });
    assert.equal(res.ok, false);
  });
});

describe("planCategoryReorder", () => {
  it("swaps adjacent distinct sort_order values as a 2-element update array", () => {
    const items = [
      { slug: "a", sort_order: 1 },
      { slug: "b", sort_order: 2 },
      { slug: "c", sort_order: 3 },
    ];
    assert.deepEqual(planCategoryReorder(items, "b", "up"), [
      { slug: "b", sort_order: 1 },
      { slug: "a", sort_order: 2 },
    ]);
    assert.deepEqual(planCategoryReorder(items, "b", "down"), [
      { slug: "b", sort_order: 3 },
      { slug: "c", sort_order: 2 },
    ]);
  });

  it("normalizes sequential orders (1..N) when adjacent items share the same sort_order", () => {
    const items = [
      { slug: "a", sort_order: 0 },
      { slug: "b", sort_order: 0 },
      { slug: "c", sort_order: 0 },
    ];
    assert.deepEqual(planCategoryReorder(items, "b", "up"), [
      { slug: "b", sort_order: 1 },
      { slug: "a", sort_order: 2 },
      { slug: "c", sort_order: 3 },
    ]);
  });

  it("normalizes sequential orders (1..N) when any duplicate sort_order exists", () => {
    const items = [
      { slug: "b", sort_order: 1 },
      { slug: "c", sort_order: 1 },
      { slug: "a", sort_order: 2 },
    ];
    assert.deepEqual(planCategoryReorder(items, "a", "up"), [
      { slug: "b", sort_order: 1 },
      { slug: "a", sort_order: 2 },
      { slug: "c", sort_order: 3 },
    ]);
  });

  it("returns empty array at boundaries or for unknown slug", () => {
    const items = [
      { slug: "a", sort_order: 1 },
      { slug: "b", sort_order: 2 },
    ];
    assert.deepEqual(planCategoryReorder(items, "a", "up"), []);
    assert.deepEqual(planCategoryReorder(items, "b", "down"), []);
    assert.deepEqual(planCategoryReorder(items, "missing", "up"), []);
  });
});

describe("canDeleteCategory", () => {
  it("blocks deletion when usageCount > 0 with count and entity noun", () => {
    const res = canDeleteCategory(3, 2, "project");
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.error, /2 project/);
    }
  });

  it("blocks deletion when totalCategories <= 1", () => {
    const res = canDeleteCategory(1, 0, "certificate");
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.error, /at least one/i);
    }
  });

  it("allows deletion when usageCount is 0 and totalCategories > 1", () => {
    assert.deepEqual(canDeleteCategory(2, 0, "project"), { ok: true });
  });
});

describe("buildCategoryLabelMap", () => {
  it("maps category rows to a slug -> label record", () => {
    assert.deepEqual(
      buildCategoryLabelMap([
        { slug: "ctf", label: "CTF" },
        { slug: "web-development", label: "Web Development" },
      ]),
      {
        ctf: "CTF",
        "web-development": "Web Development",
      },
    );
    assert.deepEqual(buildCategoryLabelMap([]), {});
  });
});

describe("getCategoryLabel", () => {
  it("returns own labels and falls back to slug for prototype or missing keys", () => {
    assert.equal(getCategoryLabel({}, "constructor"), "constructor");
    assert.equal(getCategoryLabel({ ctf: "CTF" }, "ctf"), "CTF");
    assert.equal(getCategoryLabel({ ctf: "CTF" }, "missing"), "missing");
  });
});
