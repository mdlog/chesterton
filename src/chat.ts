// Doors I and II: a streamed, multi-turn chat. Every turn goes to data/log.jsonl.
// Make this file yours: change the prompt, add commands, build your app on it.
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type OpenAI from "openai";
import { MODEL, createClient, loadConfig, systemMessage } from "./lib/client.js";
import { formatDecision, parseDecideCommand, recordDecision } from "./lib/decisions.js";
import { LOG_PATH, logTurn } from "./lib/log.js";
import { readMessage } from "./lib/read-message.js";

const config = loadConfig();
const client = createClient(config);

const messages: OpenAI.ChatCompletionMessageParam[] = [{ role: "system", content: systemMessage(config) }];

console.log(`You are talking to ${config.name} on ${MODEL}. Rename it in agent.config.json.`);
console.log(`Every turn is saved to ${LOG_PATH}. Type /exit to stop.`);
console.log("Record a decision: /decide what | why | what you rejected\n");

const rl = createInterface({ input: stdin, output: stdout });
rl.on("SIGINT", () => {
  rl.close();
  process.exit(0);
});

while (true) {
  let text: string;
  try {
    text = (await readMessage(rl, "You: ")).trim();
  } catch {
    break; // input closed
  }
  if (!text) continue;
  if (text === "/exit" || text === "/quit") break;

  if (text.startsWith("/decide")) {
    const input = parseDecideCommand(text);
    if (!input) {
      console.log("A decision needs a reason: /decide what | why | what you rejected\n");
      continue;
    }
    const line = formatDecision(recordDecision(input));
    messages.push({ role: "user", content: line }, { role: "assistant", content: "Recorded." });
    console.log(`${line}\n`);
    continue;
  }

  messages.push({ role: "user", content: text });

  stdout.write(`${config.name}: `);
  let reply = "";
  try {
    const stream = await client.chat.completions.create({ model: MODEL, messages, stream: true });
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      reply += delta;
      stdout.write(delta);
    }
  } catch (err) {
    console.error(`\n[error] ${(err as Error).message}`);
    messages.pop();
    continue;
  }
  stdout.write("\n\n");

  messages.push({ role: "assistant", content: reply });
  // Logged only once answered, so a failed call never leaves half a turn in memory.
  logTurn("user", text);
  logTurn("assistant", reply);
}

rl.close();
