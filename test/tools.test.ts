import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, it } from "node:test";
import { runTool } from "../src/lib/tools.js";

describe("runTool", () => {
  let path = "";
  beforeEach(() => {
    path = join(mkdtempSync(join(tmpdir(), "chesterton-")), "decisions.jsonl");
  });

  it("record_decision writes the decision with its reason", () => {
    const r = JSON.parse(runTool("record_decision", JSON.stringify({ title: "Use SQLite", why: "one file to back up" }), path));
    assert.equal(r.ok, true);
    const saved = JSON.parse(readFileSync(path, "utf8"));
    assert.equal(saved.title, "Use SQLite");
    assert.equal(saved.why, "one file to back up");
    assert.ok(!Number.isNaN(Date.parse(saved.timestamp)));
  });

  it("record_decision asks for the reason when it is missing", () => {
    const r = JSON.parse(runTool("record_decision", JSON.stringify({ title: "Use SQLite" }), path));
    assert.equal(r.ok, false);
    assert.match(r.error, /why/);
  });

  it("returns an error for broken arguments instead of throwing, so the chat can go on", () => {
    assert.equal(JSON.parse(runTool("record_decision", "{oops", path)).ok, false);
  });

  it("returns an error for an unknown tool", () => {
    assert.equal(JSON.parse(runTool("nope", "{}", path)).ok, false);
  });
});
