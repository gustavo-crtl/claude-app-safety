#!/usr/bin/env node
// app-safety command line. Read-only, offline, no dependencies (Node 18+).
//
//   node safety.mjs inventory   [--root <folder>] [--out <file>] [--no-git]
//                               [--max-commits <n>] [--max-git-mb <n>]
//   node safety.mjs git-secrets [--root <folder>] [--out <file>]
//                               [--max-commits <n>] [--max-git-mb <n>]
//
// Without --out the JSON goes to stdout. With --out it is written to the file
// and a one-line summary goes to stdout.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { buildInventory } from "./lib/inventory.mjs";
import { STACKS } from "./lib/detect.mjs";
import { scanGit } from "./lib/gitscan.mjs";

const USAGE = [
  "Usage: node safety.mjs inventory   [--root <folder>] [--out <file>] [--no-git] [--max-commits <n>] [--max-git-mb <n>]",
  "       node safety.mjs git-secrets [--root <folder>] [--out <file>] [--max-commits <n>] [--max-git-mb <n>]",
].join("\n");
const COMMANDS = new Set(["inventory", "git-secrets"]);

function parseArguments(argv) {
  const [command, ...rest] = argv;
  const options = { command, root: ".", out: null, git: true };
  for (let i = 0; i < rest.length; i += 1) {
    const flag = rest[i];
    const value = rest[i + 1];
    const hasValue = value !== undefined && !value.startsWith("--");
    if ((flag === "--root" || flag === "--out") && hasValue) {
      options[flag.slice(2)] = value;
      i += 1;
    } else if ((flag === "--max-commits" || flag === "--max-git-mb") && hasValue && Number(value) > 0) {
      options[flag === "--max-commits" ? "maxCommits" : "maxGitMb"] = Number(value);
      i += 1;
    } else if (flag === "--no-git") {
      options.git = false;
    } else {
      throw new Error(`Unknown or incomplete option: ${flag}`);
    }
  }
  return options;
}

function gitSummary(git) {
  if (!git || git.skipped) return "Git: skipped.";
  if (!git.available) return "Git: not installed.";
  if (!git.isRepo) return "Git: not a repository.";
  const history = git.history;
  const ceiling = history.truncated ? ` (ceiling reached: ${history.truncatedBy})` : "";
  return `Git: ${history.commitsRead} commits read${ceiling}, ${history.findings.length} possible secrets in history.`;
}

function summaryLine(inventory) {
  const names = inventory.summary.stacks.map((id) => STACKS[id].name);
  const stackText = names.length ? names.join(" + ") : "no known stack (generic mode)";
  return `Stack: ${stackText}. ${inventory.summary.codeFiles} code files, ${inventory.summary.routes} routes. ${gitSummary(inventory.git)}`;
}

function main() {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return 2;
  }
  if (!COMMANDS.has(options.command)) {
    console.error(USAGE);
    return 2;
  }

  const root = resolve(options.root);
  const scanOptions = { git: options.git, maxCommits: options.maxCommits, maxGitMb: options.maxGitMb };
  const result = options.command === "inventory" ? buildInventory(root, scanOptions) : scanGit(root, scanOptions);
  const json = `${JSON.stringify(result, null, 2)}\n`;
  if (options.out) {
    const outPath = resolve(options.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, json, "utf8");
    console.log(options.command === "inventory" ? summaryLine(result) : gitSummary(result));
  } else {
    process.stdout.write(json);
  }
  return 0;
}

process.exitCode = main();
