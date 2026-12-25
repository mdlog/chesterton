// Runs the real command against a real git repository. Only the model's answer is faked.
import { strict as assert } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, it } from "node:test";

const root = resolve(import.meta.dirname, "..");
const DECISION = { title: "Dev server on port 47831", why: "the scanner bridge hard-codes 8080", timestamp: "2026-12-24T12:00:00.000Z" };

function setup(staged: string | null) {
  const dir = mkdtempSync(join(tmpdir(), "chesterton-"));
  const repo = join(dir, "repo");
  mkdirSync(join(dir, "data"));
  mkdirSync(repo);
  writeFileSync(join(dir, "agent.config.json"), readFileSync(join(root, "agent.config.json")));
  writeFileSync(join(dir, "data/decisions.jsonl"), JSON.stringify(DECISION) + "\n");
  execFileSync("git", ["init", "-q", repo]);
  if (staged !== null) {
    writeFileSync(join(repo, "config.ts"), staged);
    execFileSync("git", ["-C", repo, "add", "."]);
  }
  return { dir, repo };
}

function guard(dir: string, repo: string, env: Record<string, string>) {
  const requests = join(dir, "requests.log");
  const r = spawnSync(
    process.execPath,
    ["--import", join(root, "node_modules/tsx/dist/loader.mjs"), "--import", join(root, "test/fake-fetch.ts"), join(root, "src/guard.ts"), "--repo", repo],
    { cwd: dir, encoding: "utf8", env: { ...process.env, ZG_API_KEY: "test-key-not-real", FAKE_REQUEST_LOG: requests, ...env } },
  );
  return { code: r.status, out: r.stdout + r.stderr, called: existsSync(requests) };
}

const conflict = (quote: string) => JSON.stringify({ conflict: true, quote, date: "2026-12-24", explanation: "This puts port 8080 back." });

describe("npm run guard", () => {
  it("stops the commit and shows the recorded reason", () => {
    const { dir, repo } = setup("export const port = 8080;\n");
    const r = guard(dir, repo, { FAKE_ANSWER: conflict("the scanner bridge hard-codes 8080") });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /the scanner bridge hard-codes 8080/);
    assert.match(r.out, /2026-12-24/);
  });

  it("only warns when the quote is not in the records", () => {
    const { dir, repo } = setup("export const port = 8080;\n");
    const r = guard(dir, repo, { FAKE_ANSWER: conflict("port 8080 is cursed, leave it alone") });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /could not find that quote/i);
  });

  it("does not take the agent's own reply for the user's words", () => {
    const { dir, repo } = setup("export const port = 8080;\n");
    const turn = (role: string, content: string) => JSON.stringify({ role, content, timestamp: DECISION.timestamp }) + "\n";
    writeFileSync(
      join(dir, "data/log.jsonl"),
      turn("user", "I never want the dev server on 8080 again") + turn("assistant", "You should keep port 8080 closed for good"),
    );
    const agent = guard(dir, repo, { FAKE_ANSWER: conflict("you should keep port 8080 closed for good") });
    assert.equal(agent.code, 0, agent.out);
    assert.match(agent.out, /could not find that quote/i);
    const user = guard(dir, repo, { FAKE_ANSWER: conflict("I never want the dev server on 8080 again") });
    assert.equal(user.code, 1, user.out);
  });

  it("does not call the model when nothing is staged", () => {
    const { dir, repo } = setup(null);
    const r = guard(dir, repo, {});
    assert.equal(r.code, 0, r.out);
    assert.equal(r.called, false);
  });

  it("lets the commit through, and says so, when the call fails", () => {
    const { dir, repo } = setup("export const port = 8080;\n");
    const r = guard(dir, repo, { FAKE_STATUS: "400" });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /not checked/i);
  });

  it("lets the commit through, and says so, without an API key", () => {
    const { dir, repo } = setup("export const port = 8080;\n");
    const r = guard(dir, repo, { ZG_API_KEY: "" });
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /not checked/i);
    assert.equal(r.called, false);
  });
});
