import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { isVerbatim } from "../src/lib/evidence.js";

const evidence = ["[2026-12-24] Move the dev server off port 8080,\nthe scanner bridge hard-codes it."];

describe("isVerbatim", () => {
  it("accepts a real quote, ignoring line breaks and curly quotes", () => {
    assert.equal(isVerbatim("“the dev server off port 8080, the scanner bridge hard-codes it”", evidence), true);
  });
  it("rejects a paraphrase", () => {
    assert.equal(isVerbatim("the dev server was moved because of the scanner", evidence), false);
  });
  it("rejects a quote too short to prove anything", () => {
    assert.equal(isVerbatim("the", evidence), false);
    assert.equal(isVerbatim("", evidence), false);
  });
});
