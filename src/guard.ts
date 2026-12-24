// Checks a staged change against the decisions in memory, before it is committed.
// Usage: npm run guard -- --repo /path/to/repo
// Exit code 1 only when the change conflicts with a decision AND the quote is really in the records.
import { execFileSync } from "node:child_process";
import { MODEL, createClient, hasApiKey, loadConfig } from "./lib/client.js";
import { loadEvidence } from "./lib/evidence.js";
import { buildGuardQuestion, judge, prepareDiff } from "./lib/guard-plan.js";
import { countTokens } from "./lib/tokens.js";

const at = process.argv.indexOf("--repo");
const repo = at > 0 ? process.argv[at + 1] : ".";
const config = loadConfig();
const say = (line: string) => console.log(`${config.name}: ${line}`);

/** A broken check must never stop work, but it must never look like a pass either. */
function notChecked(why: string): never {
  say(`this commit was NOT checked (${why}).`);
  process.exit(0);
}

const staged = execFileSync("git", ["-C", repo, "diff", "--cached", "--no-color", "--no-ext-diff"], {
  encoding: "utf8",
  maxBuffer: 256 * 1024 * 1024,
});
const diff = prepareDiff(staged, countTokens);
if (diff.leftOut.length) say(`left out of the check: ${diff.leftOut.join(", ")}`);
if (!diff.text) {
  say("nothing to check.");
  process.exit(0);
}
if (!hasApiKey()) notChecked("ZG_API_KEY is missing");

let answer = "";
try {
  const client = createClient(config, { timeoutMs: 3 * 60 * 1000 });
  const res = await client.chat.completions.create({
    model: MODEL,
    messages: [{ role: "user", content: buildGuardQuestion(diff.text) }],
  });
  answer = res.choices[0]?.message?.content ?? "";
} catch (err) {
  notChecked((err as Error).message);
}

const outcome = judge(answer, loadEvidence());
if (outcome.kind === "clear") {
  say("no past decision stands against this change.");
} else if (outcome.kind === "unclear") {
  notChecked("the answer could not be read");
} else if (outcome.kind === "unverified") {
  say(`this may undo a past decision, but I could not find that quote in your records, so I am not stopping you.`);
  console.log(`  Unconfirmed: "${outcome.quote}"\n  ${outcome.explanation}`);
} else {
  say("wait. You decided this before, and you gave a reason.");
  console.log(`\n  [${outcome.date}] "${outcome.quote}"\n\n  ${outcome.explanation}`);
  console.log("\n  Still want to change it? Record the new reason with /decide, then commit with --no-verify.");
  process.exitCode = 1;
}
