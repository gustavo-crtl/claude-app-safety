// The inventory of the example must match the "inventory" part of its
// expected.json. The "findings" part is checked later by the skill evaluation.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildInventory } from "../plugins/app-safety/scripts/lib/inventory.mjs";
import { EXAMPLES, sideOf } from "./helpers.mjs";

const exampleRoot = join(EXAMPLES, "nextjs-supabase-shop");
const expected = JSON.parse(readFileSync(join(exampleRoot, "expected.json"), "utf8")).inventory;
const inventory = buildInventory(exampleRoot);

test("stacks, router, migrations and file count", () => {
  assert.deepEqual(inventory.summary.stacks, expected.stacks);
  assert.equal(inventory.summary.generic, expected.generic);
  assert.equal(inventory.summary.codeFiles, expected.codeFiles);
  const next = inventory.stacks.find((stack) => stack.id === "nextjs");
  assert.deepEqual(next.routers, expected.nextRouters);
  const supabase = inventory.stacks.find((stack) => stack.id === "supabase");
  assert.equal(supabase.migrations, expected.supabaseMigrations);
});

test("libraries", () => {
  const libraries = inventory.packages[0].libraries;
  for (const [group, names] of Object.entries(expected.libraries)) {
    assert.deepEqual(libraries[group], names, group);
  }
});

test("where each file runs", () => {
  for (const [path, side] of Object.entries(expected.sides)) {
    assert.equal(sideOf(inventory, path), side, path);
  }
});

test("environment variables", () => {
  const byName = new Map(inventory.env.variables.map((variable) => [variable.name, variable]));
  const publicSecretNames = inventory.env.variables.filter((v) => v.publicSecretName).map((v) => v.name);
  assert.deepEqual(publicSecretNames, expected.publicSecretNames);
  for (const name of expected.publicByDesign) assert.ok(byName.get(name).publicByDesign, name);
  for (const name of expected.serverOnlySecrets) {
    const variable = byName.get(name);
    assert.equal(variable.secretLike, true, name);
    assert.equal(variable.readInClientCode, false, name);
  }
  const openai = byName.get("NEXT_PUBLIC_OPENAI_API_KEY");
  assert.deepEqual(openai.references, [{ file: "components/ChatBox.tsx", line: 12, side: "client" }]);
});

test("the example never ships anything that looks like a real key", () => {
  const text = JSON.stringify(inventory);
  assert.doesNotMatch(text, /sk_live_|sk-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{20,}/);
});
