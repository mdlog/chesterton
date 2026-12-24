// Door VI: the loop that lets the model call the tools in src/lib/tools.ts.
// Usage: npm run tool   (or npm run tool -- "We are staying on SQLite because it is one file to back up.")
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type OpenAI from "openai";
import { MODEL, createClient, loadConfig, systemMessage } from "./lib/client.js";
import { logTurn } from "./lib/log.js";
import { readMessage } from "./lib/read-message.js";
import { runTool, tools } from "./lib/tools.js";

const config = loadConfig();
const client = createClient(config);
const messages: OpenAI.ChatCompletionMessageParam[] = [{ role: "system", content: systemMessage(config) }];

async function turn(text: string): Promise<void> {
  messages.push({ role: "user", content: text });
  // The model may call tools a few times before it answers in words.
  for (let step = 0; step < 5; step++) {
    const res = await client.chat.completions.create({ model: MODEL, messages, tools });
    const msg = res.choices[0]?.message;
    if (!msg) return;
    messages.push(msg);
    const calls = msg.tool_calls ?? [];
    if (!calls.length) {
      const reply = msg.content ?? "";
      console.log(`${config.name}: ${reply}\n`);
      logTurn("user", text);
      logTurn("assistant", reply);
      return;
    }
    for (const call of calls) {
      if (call.type !== "function") continue;
      const result = runTool(call.function.name, call.function.arguments);
      console.log(`  [tool] ${call.function.name}(${call.function.arguments}) -> ${result}`);
      messages.push({ role: "tool", tool_call_id: call.id, content: result });
    }
  }
}

const once = process.argv.slice(2).join(" ").trim();
if (once) {
  await turn(once);
} else {
  console.log(`Tell ${config.name} what you decided and why. Type /exit to stop.`);
  console.log(`Try: We are staying on SQLite because it is one file to back up.\n`);
  const rl = createInterface({ input: stdin, output: stdout });
  while (true) {
    let text: string;
    try {
      text = (await readMessage(rl, "You: ")).trim();
    } catch {
      break;
    }
    if (!text) continue;
    if (text === "/exit" || text === "/quit") break;
    const before = messages.length;
    try {
      await turn(text);
    } catch (err) {
      messages.length = before; // Forget the failed turn, or every later call would carry it.
      console.error(`[error] ${(err as Error).message}`);
    }
  }
  rl.close();
}
