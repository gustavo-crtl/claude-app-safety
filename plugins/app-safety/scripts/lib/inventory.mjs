// Builds the inventory JSON that the skill and its reviewers read before
// judging each flaw. Deterministic and offline: same folder, same output
// (except `generatedAt`). It collects evidence; it never decides a status.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { walkProject } from "./walk.mjs";
import { detectStacks, publicEnvPrefixesFor } from "./detect.mjs";
import { classifyFiles } from "./classify.mjs";
import { collectEnv, isEnvFile, isExampleEnvFile } from "./env.mjs";
import { collectRoutes } from "./routes.mjs";
import { collectDatabaseCalls, parseFirebaseRules, parseSqlSchema } from "./database.mjs";
import { collectWebhooks } from "./webhooks.mjs";
import { collectAiCalls } from "./ai.mjs";
import { collectRawHtml } from "./rawhtml.mjs";
import { collectFiles } from "./files.mjs";
import { collectPasswordReset, collectTokens } from "./tokens.mjs";
import { collectCron, collectWideResponses } from "./responses.mjs";
import { collectLegal } from "./legal.mjs";
import { collectServerRisks } from "./serverrisks.mjs";
import { scanBuildOutputs, scanFilesForSecrets } from "./secrets.mjs";
import { scanGit } from "./gitscan.mjs";

export const INVENTORY_VERSION = 5;
export const TOOL_VERSION = "0.4.0";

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
 * @param {{ now?: Date, git?: boolean, legal?: boolean, maxCommits?: number, maxGitMb?: number }} [options]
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

  const librariesByRoot = new Map(detection.packages.map((pkg) => [pkg.root, pkg.libraries]));
  const routeData = collectRoutes(files, detection.packageObjects, detection.stacks, readSource);
  const sqlFiles = files.filter((file) => file.path.endsWith(".sql")).map((file) => file.path);
  const rulesFiles = files.filter((file) => file.reason === "Firebase security rules").map((file) => file.path);

  const sourceFiles = files.filter((file) => !["build", "test", "database", "docs"].includes(file.side));
  const gitInfo = options.git === false ? { skipped: true } : scanGit(root, options);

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
      routes: routeData.routes.length,
      // Above this the skill splits the work among the reviewers.
      useSubagents: sourceFiles.length > 40,
      gitHistoryTruncated: Boolean(gitInfo.history?.truncated),
    },
    stacks: detection.stacks,
    packages: detection.packages,
    publicEnvPrefixes: publicPrefixes,
    files,
    env,
    routes: routeData.routes,
    middleware: routeData.middlewares,
    express: routeData.express,
    database: {
      calls: collectDatabaseCalls(files, detection.packageObjects, librariesByRoot, readSource, new Set(detection.stacks.filter((stack) => stack.id === "supabase").map((stack) => stack.root))),
      schema: parseSqlSchema(sqlFiles, readSource),
      firebaseRules: parseFirebaseRules(rulesFiles, readSource),
    },
    webhooks: collectWebhooks(routeData.routes, readSource),
    ai: collectAiCalls(files, readSource, detection.packageObjects),
    rawHtml: collectRawHtml(files, readSource),
    ...collectFiles(files, readSource),
    tokens: collectTokens(files, readSource),
    passwordReset: collectPasswordReset(files, readSource),
    responses: collectWideResponses(files, readSource),
    cron: collectCron(walked.files, readSource),
    ...collectServerRisks(files, readSource),
    ...(options.legal ? { legal: collectLegal(files, walked.files, detection.packages, readSource) } : {}),
    secrets: {
      inFiles: scanFilesForSecrets(sideOf, walked.files, readSource),
      inBuildOutput: walked.buildOutputs.length ? scanBuildOutputs(root, walked.buildOutputs) : null,
    },
    git: gitInfo,
    skipped: {
      largeFiles: walked.largeFiles,
      buildOutputs: walked.buildOutputs,
    },
  };
}
