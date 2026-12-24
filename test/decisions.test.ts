import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { formatDecision, parseDecideCommand, parseDecisions } from "../src/lib/decisions.js";

describe("/decide command", () => {
  it("reads title, why and what was rejected", () => {
    assert.deepEqual(parseDecideCommand("/decide Dev server on port 47831 | the scanner bridge owns 8080 | port 8080"), {
      title: "Dev server on port 47831",
      why: "the scanner bridge owns 8080",
      rejected: "port 8080",
    });
  });

  it("refuses a decision without a reason, because the reason is the point", () => {
    assert.equal(parseDecideCommand("/decide Dev server on port 47831"), null);
    assert.equal(parseDecideCommand("/decide Dev server on port 47831 |  "), null);
  });
});

describe("decisions file", () => {
  it("skips broken lines and entries without a reason", () => {
    const good = { title: "Use SQLite", why: "one file to back up", timestamp: "2026-12-24T12:00:00.000Z" };
    const text = [JSON.stringify(good), "not json", JSON.stringify({ title: "no reason" })].join("\n");
    assert.deepEqual(parseDecisions(text), [good]);
  });

  it("formats one dated sentence per decision", () => {
    assert.equal(
      formatDecision({ title: "Use SQLite", why: "one file to back up", rejected: "Postgres", timestamp: "2026-12-24T12:00:00.000Z" }),
      "[2026-12-24] Decision: Use SQLite. Why: one file to back up. Rejected: Postgres.",
    );
  });
});
