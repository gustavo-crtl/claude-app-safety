import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SCRIPT = join(REPO_ROOT, "plugins", "app-safety", "scripts", "safety.mjs");
export const EXAMPLES = join(REPO_ROOT, "examples");

/**
 * Creates a throwaway project from { "relative/path": "content" } and returns
 * its folder. Objects are written as JSON. Call cleanup() in an after hook.
 */
export function makeProject(files) {
  const root = mkdtempSync(join(tmpdir(), "app-safety-test-"));
  for (const [relativePath, content] of Object.entries(files)) {
    const absolutePath = join(root, ...relativePath.split("/"));
    mkdirSync(dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, typeof content === "string" ? content : JSON.stringify(content, null, 2));
  }
  return root;
}

export function cleanup(root) {
  rmSync(root, { recursive: true, force: true });
}

export function sideOf(inventory, path) {
  return inventory.files.find((file) => file.path === path)?.side;
}

// Fake keys are assembled at run time so this repository never contains a
// string that looks like a real credential (GitHub push protection stays quiet).
export const fakeStripeKey = () => ["sk", "live", "Zq9".repeat(10)].join("_");
export const fakeOpenAiKey = () => `${"sk"}-proj-${"Ab3dE".repeat(8)}`;
export const fakeAnthropicKey = () => `${"sk"}-ant-${"api03"}-${"Xy7".repeat(12)}`;
