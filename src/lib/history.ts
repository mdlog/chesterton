import { redact } from "./redact.js";

/** `git log` format that formatHistory reads. Leaves out author names and emails. */
export const GIT_LOG_ARGS = ["log", "--no-merges", "--date=short", "--name-only", "--pretty=format:%x1e%ad%x1f%h%x1f%s%x1f%b%x1f"];

const TRAILER = /^[A-Z][\w-]*-by: .*$/gim;

/** One dated paragraph per commit: what changed, why, and which files. */
export function formatHistory(raw: string): string {
  return raw
    .split("\x1e")
    .filter((r) => r.trim())
    .map((record) => {
      const [date, hash, subject, body = "", files = ""] = record.split("\x1f");
      const names = files.split("\n").filter(Boolean);
      return [
        `[${date}] Commit ${hash}: ${subject}`,
        body.replace(TRAILER, "").trim(),
        names.length ? `Files: ${names.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .map(redact)
    .join("\n\n");
}
