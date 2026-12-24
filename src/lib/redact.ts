const MASK = "[REDACTED]";

/** Removes secrets before text leaves the machine. A strong filter, not a guarantee. */
export function redact(text: string): string {
  return text
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, MASK)
    .replace(/\beyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g, MASK)
    .replace(/\b(?:sk|pk|rk)-[\w-]{16,}/g, MASK)
    .replace(/\b(?:gh[pousr]_\w{20,}|github_pat_\w{20,})/g, MASK)
    .replace(/\bAKIA[A-Z0-9]{16}\b/g, MASK)
    .replace(/\b0x[0-9a-fA-F]{64}\b/g, MASK)
    .replace(/(:\/\/[^\s:/@]+:)[^\s@/]+@/g, `$1${MASK}@`)
    .replace(
      /\b([\w-]*(?:password|passwd|secret|token|api[_-]?key|private[_-]?key)["']?\s*[:=]\s*)(["']?)[^\s"',;]{8,}\2/gi,
      `$1$2${MASK}$2`,
    );
}
