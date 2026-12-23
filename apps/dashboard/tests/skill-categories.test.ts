import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SKILL_CATEGORY_OPTIONS,
  isSkillCategory,
  resolveDefaultSkillCategory,
  getSkillCategoryLabel,
} from "../src/lib/skill-categories.ts";

describe("skill categories", () => {
  it("exposes all six supported categories in order", () => {
    assert.deepEqual(
      SKILL_CATEGORY_OPTIONS.map((option) => option.value),
      [
        "languages",
        "web-frameworks",
        "data-streaming",
        "infrastructure",
        "security",
        "other",
      ],
    );
  });

  it("validates category slugs with isSkillCategory", () => {
    assert.equal(isSkillCategory("security"), true);
    assert.equal(isSkillCategory("data-streaming"), true);
    assert.equal(isSkillCategory("other"), true);
    assert.equal(isSkillCategory("unknown"), false);
    assert.equal(isSkillCategory("all"), false);
    assert.equal(isSkillCategory(null), false);
  });

  it("resolves default categories matching apps/web skill key map", () => {
    assert.equal(resolveDefaultSkillCategory("typescript"), "languages");
    assert.equal(resolveDefaultSkillCategory("  Go "), "languages");
    assert.equal(resolveDefaultSkillCategory("nextjs"), "web-frameworks");
    assert.equal(resolveDefaultSkillCategory("python-telegram-bot"), "web-frameworks");
    assert.equal(resolveDefaultSkillCategory("redpanda"), "data-streaming");
    assert.equal(resolveDefaultSkillCategory("postgresql"), "data-streaming");
    assert.equal(resolveDefaultSkillCategory("docker"), "infrastructure");
    assert.equal(resolveDefaultSkillCategory("docker-compose"), "infrastructure");
    assert.equal(resolveDefaultSkillCategory("wazuh"), "security");
    assert.equal(resolveDefaultSkillCategory("burpsuite"), "security");
    assert.equal(resolveDefaultSkillCategory("custom-tool"), "other");
    assert.equal(resolveDefaultSkillCategory("constructor"), "other");
  });

  it("returns display labels and falls back to Other for unknown slugs", () => {
    assert.equal(getSkillCategoryLabel("data-streaming"), "Data & Streaming");
    assert.equal(getSkillCategoryLabel("infrastructure"), "Infrastructure & Ops");
    assert.equal(getSkillCategoryLabel("unknown"), "Other");
    assert.equal(getSkillCategoryLabel("toString"), "Other");
  });
});
