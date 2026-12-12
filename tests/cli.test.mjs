import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EXAMPLES, SCRIPT, cleanup, makeProject } from "./helpers.mjs";

test("inventory --out writes the JSON and prints one summary line", () => {
  const outDir = makeProject({});
  try {
    const outFile = join(outDir, ".safety", "inventory.json");
    const stdout = execFileSync(process.execPath, [SCRIPT, "inventory", "--root", join(EXAMPLES, "nextjs-supabase-shop"), "--out", outFile], { encoding: "utf8" });
    assert.equal(stdout.trim(), "Stack: Next.js + Supabase. 19 code files.");
    assert.ok(existsSync(outFile));
    const inventory = JSON.parse(readFileSync(outFile, "utf8"));
    assert.equal(inventory.tool, "app-safety");
  } finally {
    cleanup(outDir);
  }
});

test("inventory without --out prints JSON", () => {
  const root = makeProject({ "index.js": "" });
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, "inventory", "--root", root], { encoding: "utf8" });
    assert.equal(JSON.parse(stdout).summary.generic, true);
  } finally {
    cleanup(root);
  }
});

test("unknown command or option exits with code 2", () => {
  assert.equal(spawnSync(process.execPath, [SCRIPT, "attack"]).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "inventory", "--root"]).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "inventory", "--url", "x"]).status, 2);
});
