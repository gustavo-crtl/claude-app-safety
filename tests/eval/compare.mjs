#!/usr/bin/env node
// Compares a skill report (.safety/YYYY-MM-DD-safety.json) with an example's
// expected.json and prints the metrics from the design:
//   - exposed recall: 100% on critical, at least 90% overall
//   - false positives: no "exposed" where the answer key does not accept it,
//     and never on a mustNotFlag file
//   - line within +-3 of the expected range
//
// Only the checks of the report's mode count: security (S), legal (L) or all.
//
//   node tests/eval/compare.mjs <report.json> <expected.json>
import { readFileSync } from "node:fs";

const LINE_TOLERANCE = 3;

function lineMatches(finding, expected) {
  if (!expected.file) return true;
  const places = [{ file: finding.file, line: finding.line, lines: finding.lines }, ...(finding.also || [])];
  const targets = [{ file: expected.file, lines: expected.lines }, ...(expected.also || [])];
  return places.some((place) => targets.some((target) => {
    if (!place.file || place.file.replace(/\\/g, "/") !== target.file) return false;
    const [start, end] = target.lines;
    const candidates = [place.line, ...(place.lines || [])].filter((value) => Number.isInteger(value));
    return candidates.some((line) => line >= start - LINE_TOLERANCE && line <= end + LINE_TOLERANCE);
  }));
}

const GROUPS = { security: ["S"], legal: ["L"], all: ["S", "L"] };

export function compare(report, expectedFile) {
  const byId = new Map(report.findings.map((finding) => [finding.id, finding]));
  const mode = report.mode ?? "security"; // reports before v0.2 have no mode
  if (!GROUPS[mode]) throw new Error(`Unknown mode in the report: ${mode}`);
  const answers = expectedFile.findings.filter((expected) => GROUPS[mode].includes(expected.id[0]));
  for (const letter of GROUPS[mode]) {
    if (!answers.some((expected) => expected.id[0] === letter)) throw new Error(`No answer key for the ${letter} checks (mode ${mode})`);
  }
  const rows = [];
  for (const expected of answers) {
    const finding = byId.get(expected.id);
    const status = finding?.status ?? "missing";
    const statusOk = expected.status.includes(status);
    const lineOk = status === "exposed" && expected.status.includes("exposed") ? lineMatches(finding, expected) : true;
    const flaggedForbidden = status === "exposed" && (expected.mustNotFlag || []).some((file) =>
      [finding.file, ...(finding.also || []).map((place) => place.file)].includes(file));
    rows.push({
      id: expected.id,
      expected: expected.status.join("|"),
      got: status,
      file: finding?.file ? `${finding.file}:${finding.line}` : "",
      statusOk,
      lineOk,
      falsePositive: (status === "exposed" && !expected.status.includes("exposed")) || flaggedForbidden,
      critical: expected.severity === "critical",
      mustBeExposed: expected.status.length === 1 && expected.status[0] === "exposed",
    });
  }
  const mustBeExposed = rows.filter((row) => row.mustBeExposed);
  const found = mustBeExposed.filter((row) => row.got === "exposed" && row.lineOk);
  const critical = mustBeExposed.filter((row) => row.critical);
  const criticalFound = critical.filter((row) => row.got === "exposed" && row.lineOk);
  return {
    mode,
    rows,
    recallAll: mustBeExposed.length ? found.length / mustBeExposed.length : 1,
    recallCritical: critical.length ? criticalFound.length / critical.length : 1,
    falsePositives: rows.filter((row) => row.falsePositive).map((row) => row.id),
    statusAccuracy: rows.filter((row) => row.statusOk && row.lineOk && !row.falsePositive).length / rows.length,
  };
}

function main() {
  const [reportPath, expectedPath] = process.argv.slice(2);
  if (!reportPath || !expectedPath) {
    console.error("Usage: node tests/eval/compare.mjs <report.json> <expected.json>");
    return 2;
  }
  const result = compare(JSON.parse(readFileSync(reportPath, "utf8")), JSON.parse(readFileSync(expectedPath, "utf8")));
  for (const row of result.rows) {
    const mark = row.statusOk && row.lineOk && !row.falsePositive ? "ok  " : "FAIL";
    console.log(`${mark} ${row.id} expected=${row.expected} got=${row.got}${row.lineOk ? "" : " (line off)"}${row.falsePositive ? " (false positive)" : ""} ${row.file}`);
  }
  console.log(`\nMode: ${result.mode} (${result.rows.length} checks)`);
  const percent = (value) => `${Math.round(value * 100)}%`;
  console.log(`Exposed found: ${percent(result.recallAll)} (target >= 90%)`);
  console.log(`Critical found: ${percent(result.recallCritical)} (target 100%)`);
  console.log(`False positives: ${result.falsePositives.length ? result.falsePositives.join(", ") : "none"} (target none)`);
  console.log(`Checks right: ${percent(result.statusAccuracy)}`);
  const pass = result.recallAll >= 0.9 && result.recallCritical === 1 && result.falsePositives.length === 0;
  console.log(pass ? "PASS" : "BELOW TARGET");
  return pass ? 0 : 1;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  process.exitCode = main();
}
