import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { redact } from "../src/lib/redact.js";

// Fake values, assembled here so no scanner mistakes this file for a leak.
const fake = {
  openai: "sk-" + "a1B2c3D4".repeat(4),
  github: "ghp_" + "a1B2c3D4e5".repeat(4),
  aws: "AKIA" + "ABCDEFGH12345678",
  evmKey: "0x" + "ab12".repeat(16),
  jwt: ["eyJ" + "hbGciOiJI", "eyJ" + "zdWIiOiIx", "c2lnbmF0dXJl"].join("."),
};

describe("redact", () => {
  for (const [name, secret] of Object.entries(fake)) {
    it(`removes a ${name} secret`, () => {
      const out = redact(`before ${secret} after`);
      assert.ok(!out.includes(secret));
      assert.ok(out.startsWith("before ") && out.endsWith(" after"));
    });
  }

  it("removes the value of a secret looking assignment but keeps its name", () => {
    assert.equal(redact('DB_PASSWORD="hunter2hunter2"'), 'DB_PASSWORD="[REDACTED]"');
    assert.equal(redact("api_key: abcdef123456"), "api_key: [REDACTED]");
  });

  it("removes a private key block", () => {
    const block = "-----BEGIN PRIVATE KEY-----\nMIIabc\n-----END PRIVATE KEY-----";
    assert.equal(redact(`a\n${block}\nb`), "a\n[REDACTED]\nb");
  });

  it("removes the password inside a connection string", () => {
    assert.equal(redact("postgres://app:s3cretpw@db/main"), "postgres://app:[REDACTED]@db/main");
  });

  it("leaves ordinary code alone", () => {
    const code = "const port = 47831; // tokens per part: 4000\nconst maxTokens = countTokens(text);";
    assert.equal(redact(code), code);
  });
});
