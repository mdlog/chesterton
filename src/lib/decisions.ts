import { existsSync, readFileSync } from "node:fs";
import { appendJsonl, localDate } from "./log.js";

export const DECISIONS_PATH = "data/decisions.jsonl";

export type DecisionInput = { title: string; why: string; rejected?: string };
export type Decision = DecisionInput & { timestamp: string };

/** Reads `/decide what | why | what was rejected`. The reason is required. */
export function parseDecideCommand(line: string): DecisionInput | null {
  const [title, why, rejected] = line.replace(/^\/decide\s*/, "").split("|").map((s) => s.trim());
  if (!title || !why) return null;
  return { title, why, ...(rejected ? { rejected } : {}) };
}

export function parseDecisions(text: string): Decision[] {
  const out: Decision[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    try {
      const d = JSON.parse(line) as Decision;
      if (d.title && d.why && d.timestamp) out.push(d);
    } catch {
      // Skip a broken line instead of losing every decision after it.
    }
  }
  return out;
}

export function readDecisions(path = DECISIONS_PATH): Decision[] {
  return existsSync(path) ? parseDecisions(readFileSync(path, "utf8")) : [];
}

export function recordDecision(input: DecisionInput, path = DECISIONS_PATH): Decision {
  const decision = { ...input, timestamp: new Date().toISOString() };
  appendJsonl(path, decision);
  return decision;
}

export function formatDecision(d: Decision): string {
  const rejected = d.rejected ? ` Rejected: ${d.rejected}.` : "";
  return `[${localDate(d.timestamp)}] Decision: ${d.title}. Why: ${d.why}.${rejected}`;
}
