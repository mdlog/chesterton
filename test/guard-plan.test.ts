import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { buildGuardQuestion, judge, prepareDiff } from "../src/lib/guard-plan.js";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fileDiff = (path: string, body: string) => `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1 +1 @@\n${body}\n`;

describe("prepareDiff", () => {
  it("never sends files that hold secrets, and says which it left out", () => {
    const diff = fileDiff(".env", "+TOKEN=x") + fileDiff("src/port.ts", "+const port = 8080;") + fileDiff("certs/site.pem", "+abc");
    const r = prepareDiff(diff, words, 1000);
    assert.ok(r.text.includes("src/port.ts"));
    assert.ok(!r.text.includes(".env") && !r.text.includes("site.pem"));
    assert.deepEqual(r.leftOut, [".env", "certs/site.pem"]);
  });

  it("skips lock files, which carry no decisions", () => {
    assert.deepEqual(prepareDiff(fileDiff("package-lock.json", "+x"), words, 1000), { text: "", leftOut: ["package-lock.json"] });
  });

  it("redacts secrets in the files it does send", () => {
    const r = prepareDiff(fileDiff("src/a.ts", '+const password = "hunter2hunter2";'), words, 1000);
    assert.ok(!r.text.includes("hunter2hunter2"));
  });

  it("leaves out whole files over the size limit instead of cutting them silently", () => {
    const diff = fileDiff("small.ts", "+a") + fileDiff("big.ts", "+word ".repeat(500));
    const r = prepareDiff(diff, words, 100);
    assert.ok(r.text.includes("small.ts") && !r.text.includes("big.ts"));
    assert.deepEqual(r.leftOut, ["big.ts"]);
  });
});

describe("buildGuardQuestion", () => {
  it("carries the diff and asks for exact words", () => {
    const q = buildGuardQuestion("+const port = 8080;");
    assert.ok(q.includes("+const port = 8080;"));
    assert.match(q, /word for word/);
  });
});

describe("judge", () => {
  const evidence = ["Move the dev server off port 8080, the scanner bridge hard-codes it."];
  const answer = (o: object) => JSON.stringify({ conflict: true, quote: "", date: "", explanation: "", ...o });

  it("blocks when the quote is really in the records", () => {
    const r = judge(answer({ quote: "the scanner bridge hard-codes it", date: "2026-12-24", explanation: "Puts 8080 back." }), evidence);
    assert.equal(r.kind, "conflict");
    assert.ok(r.kind === "conflict" && r.date === "2026-12-24");
  });

  it("does not block on a quote nobody said", () => {
    assert.equal(judge(answer({ quote: "never ever touch the port again" }), evidence).kind, "unverified");
  });

  it("is clear when there is no conflict", () => {
    assert.equal(judge(answer({ conflict: false }), evidence).kind, "clear");
  });

  it("reads JSON inside a code fence with text around it", () => {
    assert.equal(judge("Here you go:\n```json\n" + answer({ conflict: false }) + "\n```\nDone.", evidence).kind, "clear");
  });

  it("is unclear, not clear, when the answer cannot be read", () => {
    assert.equal(judge("I am not sure.", evidence).kind, "unclear");
    assert.equal(judge('{"conflict":"maybe"}', evidence).kind, "unclear");
  });
});
