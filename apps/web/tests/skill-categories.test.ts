import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSkillFilterOptions,
  resolveSkillCategory,
} from "../src/lib/skill-categories.ts";
import type { CmsSkillItem } from "../src/types/index.ts";

function makeSkill(
  key: string,
  category?: string,
): CmsSkillItem {
  return {
    key,
    label: key,
    category,
    icon_kind: "builtin",
    icon_ref: key,
    color: "var(--color-accent)",
    show_in_marquee: true,
    relatedProjects: [],
  };
}

describe("resolveSkillCategory", () => {
  it("prefers valid explicit CMS category over the static key map", () => {
    assert.equal(resolveSkillCategory("custom-tool", "security"), "security");
    assert.equal(resolveSkillCategory("typescript", " Security "), "security");
    assert.equal(resolveSkillCategory("typescript", "other"), "other");
  });

  it("falls back to the key map when explicit category is null, undefined, or blank", () => {
    assert.equal(resolveSkillCategory("typescript", null), "languages");
    assert.equal(resolveSkillCategory("typescript", undefined), "languages");
    assert.equal(resolveSkillCategory("typescript", "   "), "languages");
  });

  it("falls back to the key map when explicit category is unrecognized or 'all'", () => {
    assert.equal(resolveSkillCategory("typescript", "bogus"), "languages");
    assert.equal(resolveSkillCategory("typescript", "all"), "languages");
  });

  it("falls back to 'other' for unknown keys without a valid explicit category", () => {
    assert.equal(resolveSkillCategory("brand-new-lib", undefined), "other");
    assert.equal(resolveSkillCategory("brand-new-lib", "bogus"), "other");
    assert.equal(resolveSkillCategory("toString", null), "other");
  });
});

describe("buildSkillFilterOptions", () => {
  it("groups skills by explicit category before falling back to key map", () => {
    const skills: CmsSkillItem[] = [
      makeSkill("custom-tool", "security"),
      makeSkill("typescript", undefined),
      makeSkill("docker", "bogus"),
      makeSkill("nextjs", "data-streaming"),
    ];

    assert.deepEqual(buildSkillFilterOptions(skills), [
      { slug: "all", label: "All", count: 4 },
      { slug: "languages", label: "Languages", count: 1 },
      { slug: "data-streaming", label: "Data & Streaming", count: 1 },
      { slug: "infrastructure", label: "Infrastructure & Ops", count: 1 },
      { slug: "security", label: "Security", count: 1 },
    ]);
  });
});
