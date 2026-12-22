// The version lives in several files; a release must change all of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TOOL_VERSION } from "../plugins/app-safety/scripts/lib/inventory.mjs";
import { REPO_ROOT } from "./helpers.mjs";

const read = (...parts) => readFileSync(join(REPO_ROOT, ...parts), "utf8");

test("the version is the same everywhere", () => {
  assert.equal(JSON.parse(read("package.json")).version, TOOL_VERSION);
  assert.equal(JSON.parse(read("plugins", "app-safety", ".claude-plugin", "plugin.json")).version, TOOL_VERSION);
  const template = read("plugins", "app-safety", "references", "report-template.md");
  assert.deepEqual([...template.matchAll(/"version": "([^"]+)"/g)].map((match) => match[1]), [TOOL_VERSION]);
});
