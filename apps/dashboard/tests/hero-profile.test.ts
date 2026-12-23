import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_HERO_ROLES,
  normalizeHeroRoles,
} from "../src/lib/hero-roles.ts";

describe("normalizeHeroRoles", () => {
  it("trims entries, drops blanks, and deduplicates case-insensitively while preserving order", () => {
    assert.deepEqual(
      normalizeHeroRoles([
        " Software Engineer ",
        "",
        "   ",
        "Security Engineer",
        "software engineer",
        "SECURITY ENGINEER",
        "Systems Architect",
      ]),
      ["Software Engineer", "Security Engineer", "Systems Architect"],
    );
  });

  it("falls back to DEFAULT_HERO_ROLES when given an empty array", () => {
    assert.deepEqual(normalizeHeroRoles([]), [...DEFAULT_HERO_ROLES]);
  });

  it("falls back to DEFAULT_HERO_ROLES when all entries are whitespace", () => {
    assert.deepEqual(normalizeHeroRoles(["", "   ", "\t\n"]), [
      ...DEFAULT_HERO_ROLES,
    ]);
  });

  it("returns a fresh mutable copy when falling back", () => {
    const result = normalizeHeroRoles([]);
    result.push("Custom Role");
    assert.deepEqual(DEFAULT_HERO_ROLES, [
      "Software Engineer",
      "Security Engineer",
    ]);
  });
});
