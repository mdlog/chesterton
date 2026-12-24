import type { Interface } from "node:readline/promises";

/** Pasted lines arrive together; a person needs far longer than this between two Enters. */
const PASTE_GAP_MS = 80;

/**
 * Reads one message. `rl.question` stops at the first line break, so a paste of several lines would lose
 * everything after the first. This waits until the lines stop coming and nothing is left unsent on the input line.
 */
export function readMessage(rl: Interface, prompt: string): Promise<string> {
  if (!rl.terminal) return rl.question(prompt);
  return new Promise((resolve, reject) => {
    const lines: string[] = [];
    let timer: NodeJS.Timeout | undefined;
    const stop = () => {
      clearTimeout(timer);
      rl.off("line", onLine);
      rl.off("close", onClose);
    };
    const onLine = (line: string) => {
      lines.push(line);
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (rl.line) return; // The last pasted line is still waiting for Enter.
        stop();
        resolve(lines.join("\n"));
      }, PASTE_GAP_MS);
    };
    const onClose = () => {
      stop();
      reject(new Error("input closed"));
    };
    rl.on("line", onLine);
    rl.on("close", onClose);
    rl.setPrompt(prompt);
    rl.prompt();
  });
}
