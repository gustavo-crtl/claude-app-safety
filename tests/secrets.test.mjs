import { test } from "node:test";
import assert from "node:assert/strict";
import { findSecrets } from "../plugins/app-safety/scripts/lib/secrets.mjs";
import { buildInventory } from "../plugins/app-safety/scripts/lib/inventory.mjs";
import { maskSecret } from "../plugins/app-safety/scripts/lib/text.mjs";
import { cleanup, fakeAnthropicKey, fakeOpenAiKey, fakeStripeKey, makeProject } from "./helpers.mjs";

const base64url = (object) => Buffer.from(JSON.stringify(object)).toString("base64url");
const fakeJwt = (role) => `${base64url({ alg: "HS256", typ: "JWT" })}.${base64url({ iss: "supabase", role, ref: "demo" })}.${"s1g".repeat(10)}`;

test("masking never shows more than 4 characters", () => {
  const key = fakeStripeKey();
  assert.equal(maskSecret(key), `${key.slice(0, 4)}****`);
  assert.equal(maskSecret("short"), "****");
});

test("specific patterns, with no full value in the result", () => {
  const text = [
    `const stripe = "${fakeStripeKey()}";`,
    `OPENAI = "${fakeOpenAiKey()}"`,
    `anthropic: "${fakeAnthropicKey()}",`,
    `const url = "postgres://app:${"pw".repeat(5)}@db.example.com:5432/app";`,
  ].join("\n");
  const hits = findSecrets(text);
  assert.deepEqual(hits.map((hit) => `${hit.line}:${hit.pattern}`), ["1:stripe-secret-key", "2:openai-key", "3:anthropic-key", "4:database-url-with-password"]);
  const serialized = JSON.stringify(hits);
  for (const value of [fakeStripeKey(), fakeOpenAiKey(), fakeAnthropicKey()]) assert.equal(serialized.includes(value), false);
});

test("a key inside a generic assignment is reported once, by its specific rule", () => {
  const hits = findSecrets(`const config = { apiKey: "${fakeStripeKey()}" };`);
  assert.deepEqual(hits.map((hit) => hit.pattern), ["stripe-secret-key"]);
});

test("Supabase JWTs: service_role is a secret, anon is public by design", () => {
  const [service] = findSecrets(`KEY=${fakeJwt("service_role")}`);
  assert.equal(service.pattern, "supabase-service-role-jwt");
  const [anon] = findSecrets(`KEY=${fakeJwt("anon")}`);
  assert.ok(anon.publicByDesign);
});

test("placeholders in generic assignments are ignored", () => {
  assert.deepEqual(findSecrets('password: "your-password-here"\napi_key = "xxxxxxxxxxxxxxxx"'), []);
  assert.equal(findSecrets('password: "Tr0ub4dor&3-horse-battery"')[0].lowConfidence, true);
});

test("project files and build output are scanned; real .env files are not", () => {
  const root = makeProject({
    "package.json": { dependencies: { react: "18.0.0", vite: "5.0.0" } },
    "src/pay.ts": `export const key = "${fakeStripeKey()}";`,
    ".env": `STRIPE_SECRET_KEY=${fakeStripeKey()}`,
    "dist/assets/index-abc.js": `var k="${fakeOpenAiKey()}";`,
  });
  try {
    const inventory = buildInventory(root, { git: false });
    assert.deepEqual(inventory.secrets.inFiles.map((hit) => `${hit.file}:${hit.line} ${hit.side} ${hit.pattern}`), ["src/pay.ts:1 client stripe-secret-key"]);
    assert.equal(inventory.secrets.inBuildOutput.scannedFiles, 1);
    assert.deepEqual(inventory.secrets.inBuildOutput.findings.map((hit) => `${hit.file} ${hit.pattern}`), ["dist/assets/index-abc.js openai-key"]);
    assert.equal(JSON.stringify(inventory).includes(fakeStripeKey()), false);
  } finally {
    cleanup(root);
  }
});
