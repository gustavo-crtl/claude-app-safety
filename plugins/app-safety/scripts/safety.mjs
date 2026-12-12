#!/usr/bin/env node
// app-safety command line. Read-only, offline, no dependencies (Node 18+).
//
//   node safety.mjs inventory [--root <folder>] [--out <file>]
//
// Without --out the inventory JSON goes to stdout. With --out it is written to
// the file and a one-line summary goes to stdout.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { buildInventory } from "./lib/inventory.mjs";
import { STACKS } from "./lib/detect.mjs";

const USAGE = `Usage: node safety.mjs inventory [--root <folder>] [--out <file>]`;

function parseArguments(argv) {
  const [command, ...rest] = argv;
  const options = { command, root: ".", out: null };
  for (let i = 0; i < rest.length; i += 1) {
    const flag = rest[i];
    const value = rest[i + 1];
    if ((flag === "--root" || flag === "--out") && value && !value.startsWith("--")) {
      options[flag.slice(2)] = value;
      i += 1;
    } else {
      throw new Error(`Unknown or incomplete option: ${flag}`);
    }
  }
  return options;
}

function summaryLine(inventory) {
  const names = inventory.summary.stacks.map((id) => STACKS[id].name);
  const stackText = names.length ? names.join(" + ") : "no known stack (generic mode)";
  return `Stack: ${stackText}. ${inventory.summary.codeFiles} code files.`;
}

function main() {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return 2;
  }
  if (options.command !== "inventory") {
    console.error(USAGE);
    return 2;
  }

  const inventory = buildInventory(resolve(options.root));
  const json = `${JSON.stringify(inventory, null, 2)}\n`;
  if (options.out) {
    const outPath = resolve(options.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, json, "utf8");
    console.log(summaryLine(inventory));
  } else {
    process.stdout.write(json);
  }
  return 0;
}

process.exitCode = main();
