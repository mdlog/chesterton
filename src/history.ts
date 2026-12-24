// Turns a repository's commit history into notes for `npm run save`.
// Usage: npm run history -- /path/to/repo
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { GIT_LOG_ARGS, formatHistory } from "./lib/history.js";
import { countTokens } from "./lib/tokens.js";

const repo = process.argv[2];
if (!repo) {
  console.error("Usage: npm run history -- /path/to/repo");
  process.exit(1);
}
const raw = execFileSync("git", ["-C", repo, ...GIT_LOG_ARGS], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const notes = formatHistory(raw);
const out = `data/history-${basename(resolve(repo))}.md`;
mkdirSync("data", { recursive: true });
writeFileSync(out, notes + "\n");
console.log(`Wrote ${out}: about ${countTokens(notes).toLocaleString("en-US")} tokens. Nothing was sent.`);
console.log(`Read it first: everything in it goes to 0GM-2.0 when you run\n  npm run save -- --with ${out}`);
