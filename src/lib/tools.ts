// The function tools the agent can call. Add your own to `tools` and to `runTool`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type OpenAI from "openai";
import { DECISIONS_PATH, type DecisionInput, recordDecision } from "./decisions.js";
import { GIFTS_PATH } from "./log.js";

type Gift = { person: string; gift: string; added: string };

const text = (description: string) => ({ type: "string", description });

export const tools: OpenAI.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "record_decision",
      description:
        "Record a technical decision the user has made, with the reason. Call it when the user settles on something or reverts an attempt. If they gave no reason, ask for it first.",
      parameters: {
        type: "object",
        properties: {
          title: text("What was decided, in one short sentence"),
          why: text("The reason, in the user's own words"),
          rejected: text("The option that was rejected or reverted, if any"),
        },
        required: ["title", "why"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_to_gift_list",
      description: "Add a gift idea for a person to the user's gift list.",
      parameters: {
        type: "object",
        properties: { person: text("Who the gift is for"), gift: text("The gift idea") },
        required: ["person", "gift"],
      },
    },
  },
];

const fail = (error: string) => JSON.stringify({ ok: false, error });

export function runTool(name: string, rawArgs: string, decisionsPath = DECISIONS_PATH): string {
  let args: Partial<DecisionInput & Gift>;
  try {
    args = JSON.parse(rawArgs || "{}");
  } catch {
    return fail("the arguments were not valid JSON");
  }
  if (name === "record_decision") {
    if (!args.title || !args.why) return fail("title and why are required: ask the user for the reason");
    const { title, why, rejected } = args;
    return JSON.stringify({ ok: true, recorded: recordDecision({ title, why, ...(rejected ? { rejected } : {}) }, decisionsPath) });
  }
  if (name === "add_to_gift_list") {
    if (!args.person || !args.gift) return fail("person and gift are required");
    const gifts: Gift[] = existsSync(GIFTS_PATH) ? JSON.parse(readFileSync(GIFTS_PATH, "utf8")) : [];
    gifts.push({ person: args.person, gift: args.gift, added: new Date().toISOString() });
    mkdirSync("data", { recursive: true });
    writeFileSync(GIFTS_PATH, JSON.stringify(gifts, null, 2));
    return JSON.stringify({ ok: true, count: gifts.length, list: gifts.map((g) => `${g.person}: ${g.gift}`) });
  }
  return fail(`unknown tool ${name}`);
}
