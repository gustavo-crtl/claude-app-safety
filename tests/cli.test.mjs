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
    const stdout = execFileSync(process.execPath, [SCRIPT, "inventory", "--root", join(EXAMPLES, "nextjs-supabase-shop"), "--out", outFile, "--no-git"], { encoding: "utf8" });
    assert.equal(stdout.trim(), "Stack: Next.js + Supabase. 19 code files, 12 routes. Git: skipped.");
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

test("git-secrets prints only the Git part and accepts the ceilings", () => {
  const root = makeProject({ "a.txt": "" });
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, "git-secrets", "--root", root, "--max-commits", "10", "--max-git-mb", "5"], { encoding: "utf8" });
    assert.deepEqual(JSON.parse(stdout), { available: true, isRepo: false });
  } finally {
    cleanup(root);
  }
});

test("unknown command or option exits with code 2", () => {
  assert.equal(spawnSync(process.execPath, [SCRIPT, "attack"]).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "inventory", "--root"]).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "inventory", "--url", "x"]).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "inventory", "--max-commits", "0"]).status, 2);
});

test("--legal adds the legal evidence and one sentence to the summary", () => {
  const root = makeProject({
    "package.json": { dependencies: { next: "15.0.0" } },
    "app/layout.tsx": '<Script src="https://connect.facebook.net/en_US/fbevents.js" />',
  });
  try {
    const outFile = join(root, ".safety", "inventory.json");
    const stdout = execFileSync(process.execPath, [SCRIPT, "inventory", "--root", root, "--out", outFile, "--no-git", "--legal"], { encoding: "utf8" });
    assert.match(stdout, /Git: skipped\. Legal: 1 trackers, no cookie banner, 0 files with forms\.$/m);
    assert.equal(JSON.parse(readFileSync(outFile, "utf8")).legal.trackers[0].name, "Meta Pixel");
  } finally {
    cleanup(root);
  }
});
