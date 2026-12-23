import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parsePrinciple,
  serializePrinciple,
  normalizeSecurityValues,
} from "../src/lib/security-values.ts";

describe("security values helpers", () => {
  it("parses principles with em-dash separator on the first occurrence", () => {
    assert.deepEqual(
      parsePrinciple("Secure by default — enforce least privilege"),
      { title: "Secure by default", detail: "enforce least privilege" },
    );
    assert.deepEqual(
      parsePrinciple("  Zero trust — verify explicitly — never assume  "),
      { title: "Zero trust", detail: "verify explicitly — never assume" },
    );
  });

  it("parses legacy plain-text principles without separator into title with empty detail", () => {
    assert.deepEqual(parsePrinciple("Plain principle without separator"), {
      title: "Plain principle without separator",
      detail: "",
    });
    assert.deepEqual(parsePrinciple("   Cryptography   "), {
      title: "Cryptography",
      detail: "",
    });
  });

  it("serializes principles cleanly without dangling separators", () => {
    assert.equal(
      serializePrinciple({
        title: "Secure by default",
        detail: "enforce least privilege",
      }),
      "Secure by default — enforce least privilege",
    );
    assert.equal(
      serializePrinciple({ title: "Only title", detail: "   " }),
      "Only title",
    );
    assert.equal(
      serializePrinciple({ title: "  ", detail: "Only detail" }),
      "Only detail",
    );
    assert.equal(serializePrinciple({ title: "  ", detail: "" }), "");
  });

  it("trims and drops empty entries in normalizeSecurityValues", () => {
    assert.deepEqual(normalizeSecurityValues(["  ", "A — B", "C", "\t\n"]), [
      "A — B",
      "C",
    ]);
    assert.deepEqual(normalizeSecurityValues([]), []);
  });
});
