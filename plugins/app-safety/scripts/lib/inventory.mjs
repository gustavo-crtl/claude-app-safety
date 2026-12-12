// Builds the inventory JSON that the skill and its reviewers read before
// judging each flaw. Deterministic and offline: same folder, same output
// (except `generatedAt`).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { walkProject } from "./walk.mjs";
import { detectStacks, publicEnvPrefixesFor } from "./detect.mjs";
import { classifyFiles } from "./classify.mjs";
import { collectEnv, isEnvFile, isExampleEnvFile } from "./env.mjs";

export const INVENTORY_VERSION = 1;
export const TOOL_VERSION = "0.1.0";

// Parts of the design not built yet; the skill reads this list and says in
// the report what the script did not collect.
export const NOT_COLLECTED_YET = ["routes", "databaseCalls", "webhooks", "aiCalls", "rawHtml", "git"];

function makeSourceReader(root) {
  const cache = new Map();
  return (file) => {
    // Defensive: real env files must never be read, whoever asks.
    if (isEnvFile(file) && !isExampleEnvFile(file)) return null;
    if (!cache.has(file)) {
      let text = null;
      try {
        text = readFileSync(join(root, file), "utf8");
      } catch {
        text = null;
      }
      cache.set(file, text);
    }
    return cache.get(file);
  };
}

function countBy(items, key) {
  const counts = {};
  for (const item of items) counts[item[key]] = (counts[item[key]] || 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * @param {string} root absolute or relative path of the project to read
 * @param {{ now?: Date }} [options]
 */
export function buildInventory(root, options = {}) {
  const now = options.now || new Date();
  const walked = walkProject(root);
  const readSource = makeSourceReader(root);

  const detection = detectStacks(root, walked.files);
  const stackIds = [...new Set(detection.stacks.map((stack) => stack.id))];
  const files = classifyFiles(walked.files, detection.packageObjects, detection.stacks, readSource);
  const sideOf = new Map(files.map((file) => [file.path, file]));
  const publicPrefixes = publicEnvPrefixesFor(stackIds);
  const env = collectEnv(walked.files, sideOf, readSource, publicPrefixes);

  const sourceFiles = files.filter((file) => !["build", "test", "database"].includes(file.side));

  return {
    tool: "app-safety",
    toolVersion: TOOL_VERSION,
    inventoryVersion: INVENTORY_VERSION,
    generatedAt: now.toISOString(),
    summary: {
      stacks: stackIds,
      generic: detection.generic,
      filesWalked: walked.files.length,
      codeFiles: sourceFiles.length,
      bySide: countBy(files, "side"),
      // Above this the skill splits the work among the three reviewers.
      useSubagents: sourceFiles.length > 40,
    },
    stacks: detection.stacks,
    packages: detection.packages,
    publicEnvPrefixes: publicPrefixes,
    files,
    env,
    skipped: {
      largeFiles: walked.largeFiles,
      buildOutputs: walked.buildOutputs,
    },
    notCollectedYet: NOT_COLLECTED_YET,
  };
}
