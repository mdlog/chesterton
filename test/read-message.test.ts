import { strict as assert } from "node:assert";
import { createInterface } from "node:readline/promises";
import { PassThrough } from "node:stream";
import { setTimeout as sleep } from "node:timers/promises";
import { describe, it } from "node:test";
import { readMessage } from "../src/lib/read-message.js";

function terminal() {
  const input = new PassThrough();
  const output = new PassThrough();
  output.resume();
  return { input, rl: createInterface({ input, output, terminal: true }) };
}

describe("readMessage", () => {
  it("keeps every line of a paste, up to the Enter that ends it", async () => {
    const { input, rl } = terminal();
    const message = readMessage(rl, "You: ");
    input.write("My wish is a calm year, and enough\n  quiet time to build.\n  I am a builder.");
    await sleep(300);
    input.write("\r");
    assert.equal(await message, "My wish is a calm year, and enough\n  quiet time to build.\n  I am a builder.");
    rl.close();
  });

  it("returns a single typed line", async () => {
    const { input, rl } = terminal();
    const message = readMessage(rl, "You: ");
    input.write("hello\r");
    assert.equal(await message, "hello");
    rl.close();
  });

  it("rejects when the input closes, so the chat can end", async () => {
    const { rl } = terminal();
    const message = readMessage(rl, "You: ");
    rl.close();
    await assert.rejects(message);
  });
});
