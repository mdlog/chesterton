import { existsSync, readFileSync } from "node:fs";
import { formatDecision, readDecisions } from "./decisions.js";
import { SAVES_PATH, readLog } from "./log.js";

const MIN_QUOTE_CHARS = 12;

const normalise = (s: string) =>
  s
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^"|"$/g, "")
    .toLowerCase();

/** True only if the quote appears word for word in what was really recorded. */
export function isVerbatim(quote: string, evidence: string[]): boolean {
  const q = normalise(quote);
  return q.length >= MIN_QUOTE_CHARS && evidence.some((e) => normalise(e).includes(q));
}

/**
 * What the user put on record on this machine: their chat messages, the decisions and the saved files.
 * The agent's replies are left out: its advice is not a decision, so it must never stop a commit.
 */
export function loadEvidence(): string[] {
  const saves = existsSync(SAVES_PATH) ? readFileSync(SAVES_PATH, "utf8").split("\n").filter(Boolean) : [];
  const files = new Set(saves.flatMap((line) => (JSON.parse(line) as { files?: string[] }).files ?? []));
  return [
    ...readLog()
      .filter((e) => e.role === "user")
      .map((e) => e.content),
    ...readDecisions().map(formatDecision),
    ...[...files].filter((f) => existsSync(f)).map((f) => readFileSync(f, "utf8")),
  ];
}
