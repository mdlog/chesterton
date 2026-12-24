// Test utility: loaded with --import, it answers model calls from FAKE_ANSWER so nothing leaves the machine.
import { appendFileSync } from "node:fs";

globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
  if (process.env.FAKE_REQUEST_LOG) appendFileSync(process.env.FAKE_REQUEST_LOG, String(init?.body) + "\n");
  if (process.env.FAKE_STATUS) return new Response("{}", { status: Number(process.env.FAKE_STATUS) });
  const message = { role: "assistant", content: process.env.FAKE_ANSWER ?? "" };
  return new Response(
    JSON.stringify({ id: "t", object: "chat.completion", created: 0, model: "0gm-2.0", choices: [{ index: 0, finish_reason: "stop", message }] }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}) as typeof fetch;
