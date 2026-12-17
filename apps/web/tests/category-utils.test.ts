import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCategoryFilterPills,
  formatCategorySlug,
  resolveCategoryLabel,
} from "../src/lib/category-utils.ts";
import type { CmsCategory } from "../src/types/index.ts";

describe("formatCategorySlug", () => {
  it("converts hyphenated slugs to title case words", () => {
    assert.equal(formatCategorySlug("ai-ml"), "Ai Ml");
    assert.equal(formatCategorySlug("cloud-native"), "Cloud Native");
    assert.equal(formatCategorySlug("security"), "Security");
  });

  it("handles empty or whitespace-only slugs gracefully", () => {
    assert.equal(formatCategorySlug(""), "");
    assert.equal(formatCategorySlug("   "), "");
  });
});

describe("resolveCategoryLabel", () => {
  const categories: CmsCategory[] = [
    { slug: "security", label: "Offensive & Defensive Security", sort_order: 1 },
    { slug: "web-development", label: "Web Engineering", sort_order: 2 },
  ];
  const fallbackLabels = {
    security: "Security",
    ctf: "CTF",
  };

  it("prefers categories list match over itemLabel and fallbackLabels", () => {
    const label = resolveCategoryLabel("security", {
      itemLabel: "Item Security Label",
      categories,
      fallbackLabels,
    });

    assert.equal(label, "Offensive & Defensive Security");
  });

  it("falls back to itemLabel when categories is absent or does not contain the slug", () => {
    assert.equal(
      resolveCategoryLabel("ctf", {
        itemLabel: "Capture The Flag",
        categories,
        fallbackLabels,
      }),
      "Capture The Flag",
    );

    assert.equal(
      resolveCategoryLabel("security", {
        itemLabel: "Item Security Label",
        fallbackLabels,
      }),
      "Item Security Label",
    );
  });

  it("falls back to fallbackLabels when categories and itemLabel are unavailable", () => {
    assert.equal(
      resolveCategoryLabel("ctf", {
        categories,
        fallbackLabels,
      }),
      "CTF",
    );
  });

  it("falls back to formatCategorySlug when no mapping exists", () => {
    assert.equal(
      resolveCategoryLabel("ai-ml", {
        categories,
        fallbackLabels,
      }),
      "Ai Ml",
    );

    assert.equal(resolveCategoryLabel("cloud-native"), "Cloud Native");
  });

  it("does not resolve Object.prototype properties from fallbackLabels", () => {
    assert.equal(
      resolveCategoryLabel("toString", { fallbackLabels }),
      "Tostring",
    );
  });
});

describe("buildCategoryFilterPills", () => {
  const categories: CmsCategory[] = [
    { slug: "empty-cat", label: "Unused Category", sort_order: 0 },
    { slug: "web-development", label: "Web Development", sort_order: 2 },
    { slug: "ctf", label: "CTF", sort_order: 1 },
    { slug: "alpha-sec", label: "Alpha Security", sort_order: 1 },
  ];

  it("always begins with All even when items are empty", () => {
    assert.deepEqual(buildCategoryFilterPills([], categories), [
      { slug: "all", label: "All" },
    ]);
  });

  it("hides empty categories and orders populated categories by sort_order ASC, slug ASC", () => {
    const items = [
      { category: "web-development" },
      { category: "ctf" },
      { category: "alpha-sec" },
      { category: "ctf" },
    ];

    assert.deepEqual(buildCategoryFilterPills(items, categories), [
      { slug: "all", label: "All" },
      { slug: "alpha-sec", label: "Alpha Security" },
      { slug: "ctf", label: "CTF" },
      { slug: "web-development", label: "Web Development" },
    ]);
  });

  it("appends unmapped slugs at the end in encounter order with resolved labels", () => {
    const items = [
      { category: "cloud-native" },
      { category: "web-development" },
      { category: "ai-ml", categoryLabel: "AI & ML" },
      { category: "cloud-native" },
      { category: "legacy-ctf" },
    ];
    const fallbackLabels = {
      "legacy-ctf": "Legacy CTF",
    };

    assert.deepEqual(buildCategoryFilterPills(items, categories, fallbackLabels), [
      { slug: "all", label: "All" },
      { slug: "web-development", label: "Web Development" },
      { slug: "cloud-native", label: "Cloud Native" },
      { slug: "ai-ml", label: "AI & ML" },
      { slug: "legacy-ctf", label: "Legacy CTF" },
    ]);
  });

  it("works when categories is undefined by preserving encounter order", () => {
    const items = [
      { category: "security" },
      { category: "ai-ml", categoryLabel: "AI / ML" },
      { category: "security" },
    ];

    assert.deepEqual(
      buildCategoryFilterPills(items, undefined, { security: "Security" }),
      [
        { slug: "all", label: "All" },
        { slug: "security", label: "Security" },
        { slug: "ai-ml", label: "AI / ML" },
      ],
    );
  });

  it('ignores whitespace-only categories and never emits duplicate "all" pills', () => {
    const items = [
      { category: "   " },
      { category: "" },
      { category: "all" },
      { category: "ctf" },
    ];

    assert.deepEqual(buildCategoryFilterPills(items, categories), [
      { slug: "all", label: "All" },
      { slug: "ctf", label: "CTF" },
    ]);
  });
});
