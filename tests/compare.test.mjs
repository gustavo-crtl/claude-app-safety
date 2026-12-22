import { test } from "node:test";
import assert from "node:assert/strict";
import { compare } from "./eval/compare.mjs";

const expected = {
  findings: [
    { id: "S01", status: ["exposed"], severity: "critical", file: "api/admin.ts", lines: [5, 10], mustNotFlag: ["app/admin/page.tsx"] },
    { id: "S02", status: ["exposed"], severity: "high", file: "api/orders.ts", lines: [12, 16] },
    { id: "S10", status: ["exposed", "unknown"], file: "api/coupon.ts", lines: [11, 17] },
    { id: "S11", status: ["protected", "not_applicable"] },
  ],
};

test("a perfect report passes, with line tolerance of 3", () => {
  const result = compare({ findings: [
    { id: "S01", status: "exposed", file: "api/admin.ts", line: 13 },
    { id: "S02", status: "exposed", file: "api/orders.ts", line: 12 },
    { id: "S10", status: "unknown" },
    { id: "S11", status: "not_applicable" },
  ] }, expected);
  assert.equal(result.recallAll, 1);
  assert.equal(result.recallCritical, 1);
  assert.deepEqual(result.falsePositives, []);
  assert.equal(result.statusAccuracy, 1);
});

test("only the checks of the report's mode count, and a missing key is an error", () => {
  const both = { findings: [...expected.findings, { id: "L02", status: ["exposed"], severity: "medium", file: "Banner.astro", lines: [3, 3] }] };
  const banner = { id: "L02", status: "exposed", file: "Banner.astro", line: 3 };
  assert.deepEqual(compare({ mode: "legal", findings: [banner] }, both).rows.map((row) => row.id), ["L02"]);
  assert.equal(compare({ mode: "all", findings: [banner] }, both).rows.length, 5);
  assert.equal(compare({ findings: [] }, both).rows.length, 4);
  assert.throws(() => compare({ mode: "all", findings: [] }, expected), /No answer key/);
  assert.throws(() => compare({ mode: "other", findings: [] }, both), /Unknown mode/);
});

test("a wrong line, a forbidden file and an exposed where none is accepted all count", () => {
  const result = compare({ findings: [
    { id: "S01", status: "exposed", file: "app/admin/page.tsx", line: 1 },
    { id: "S02", status: "exposed", file: "api/orders.ts", line: 40 },
    { id: "S10", status: "exposed", file: "api/coupon.ts", line: 12 },
    { id: "S11", status: "exposed", file: "x.ts", line: 1 },
  ] }, expected);
  assert.equal(result.recallCritical, 0);
  assert.equal(result.recallAll, 0);
  assert.deepEqual(result.falsePositives, ["S01", "S11"]);
});

test("a place listed in `also` can satisfy the expected range", () => {
  const result = compare({ findings: [
    { id: "S01", status: "exposed", file: "other.ts", line: 1, also: [{ file: "api/admin.ts", line: 6 }] },
    { id: "S02", status: "missing" },
    { id: "S10", status: "unknown" },
    { id: "S11", status: "protected" },
  ] }, expected);
  assert.equal(result.recallCritical, 1);
  assert.equal(result.rows.find((row) => row.id === "S02").statusOk, false);
});
