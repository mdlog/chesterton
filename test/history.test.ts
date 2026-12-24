import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { formatHistory } from "../src/lib/history.js";

const rec = (date: string, hash: string, subject: string, body: string, files: string[]) =>
  `\x1e${date}\x1f${hash}\x1f${subject}\x1f${body}\x1f\n${files.join("\n")}\n`;

describe("formatHistory", () => {
  it("writes one dated paragraph per commit with its reason and files", () => {
    const out = formatHistory(rec("2026-12-01", "abc1234", "Move port to 47831", "The bridge owns 8080.", ["src/config.ts"]));
    assert.equal(out, "[2026-12-01] Commit abc1234: Move port to 47831\nThe bridge owns 8080.\nFiles: src/config.ts");
  });

  it("drops trailers, so no names or emails leave the machine", () => {
    const out = formatHistory(rec("2026-12-01", "abc1234", "Fix", "Reason.\n\nSigned-off-by: A <a@example.com>\nCo-authored-by: B <b@example.com>", []));
    assert.ok(!out.includes("@"));
    assert.ok(out.includes("Reason."));
  });

  it("redacts secrets in commit messages", () => {
    const secret = "sk-" + "a1B2c3D4".repeat(4);
    assert.ok(!formatHistory(rec("2026-12-01", "abc1234", `Rotate ${secret}`, "", [])).includes(secret));
  });

  it("returns nothing for an empty log", () => {
    assert.equal(formatHistory(""), "");
  });
});
