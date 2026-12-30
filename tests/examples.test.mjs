// Every example's inventory must match the "inventory" part of its
// expected.json. The "findings" part is checked by the skill evaluation
// (tests/eval/compare.mjs). Keys are optional: each example lists what matters.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildInventory } from "../plugins/app-safety/scripts/lib/inventory.mjs";
import { EXAMPLES, sideOf } from "./helpers.mjs";

const routeKey = (route) => `${route.method} ${route.fullPath}`;

const CHECKS = {
  stacks: (inv, value) => assert.deepEqual(inv.summary.stacks, value),
  generic: (inv, value) => assert.equal(inv.summary.generic, value),
  codeFiles: (inv, value) => assert.equal(inv.summary.codeFiles, value),
  useSubagents: (inv, value) => assert.equal(inv.summary.useSubagents, value),
  routeCount: (inv, value) => assert.equal(inv.routes.length, value),
  nextRouters: (inv, value) => assert.deepEqual(inv.stacks.find((s) => s.id === "nextjs").routers, value),
  supabaseMigrations: (inv, value) => assert.equal(inv.stacks.find((s) => s.id === "supabase").migrations, value),
  libraries: (inv, value) => {
    for (const [group, names] of Object.entries(value)) assert.deepEqual(inv.packages[0].libraries[group], names, group);
  },
  sides: (inv, value) => {
    for (const [path, side] of Object.entries(value)) assert.equal(sideOf(inv, path), side, path);
  },
  publicSecretNames: (inv, value) => assert.deepEqual(inv.env.variables.filter((v) => v.publicSecretName).map((v) => v.name), value),
  publicByDesign: (inv, value) => {
    for (const name of value) assert.ok(inv.env.variables.find((v) => v.name === name)?.publicByDesign, name);
  },
  serverOnlySecrets: (inv, value) => {
    for (const name of value) {
      const variable = inv.env.variables.find((v) => v.name === name);
      assert.equal(variable?.secretLike, true, name);
      assert.equal(variable.readInClientCode, false, name);
    }
  },
  middlewareCoverage: (inv, value) => {
    for (const [route, coverage] of Object.entries(value)) {
      assert.equal(inv.routes.find((entry) => routeKey(entry) === route)?.middleware?.coverage, coverage, route);
    }
  },
  routesWithoutAuthSignals: (inv, value) => {
    const found = inv.routes.filter((route) => route.kind === "api" && route.authSignals.length === 0).map(routeKey);
    assert.deepEqual(found, value);
  },
  routerMiddlewares: (inv, value) => {
    for (const [route, names] of Object.entries(value)) {
      assert.deepEqual(inv.routes.find((entry) => routeKey(entry) === route)?.routerMiddlewares, names, route);
    }
  },
  dependencies: (inv, value) => {
    for (const [route, names] of Object.entries(value)) {
      assert.deepEqual(inv.routes.find((entry) => routeKey(entry) === route)?.dependencies, names, route);
    }
  },
  webhooks: (inv, value) => assert.deepEqual(inv.webhooks.map((hook) => ({
    file: hook.file,
    gateways: hook.gateways,
    signatureSignals: hook.signals.signature.length,
    paymentLookupSignals: hook.signals.paymentLookup.length,
  })), value),
  tablesWithoutRls: (inv, value) => assert.deepEqual(
    inv.database.schema.tables.filter((table) => table.supabase && table.schema === "public" && !table.rls).map((table) => table.name),
    value,
  ),
  // Looked up by id alone, with the RLS-bypassing client: the IDOR evidence.
  lookupsByIdOnly: (inv, value) => assert.deepEqual(
    inv.database.calls
      .filter((call) => call.operation === "select" && call.serviceRole && call.filters?.length === 1 && call.filters[0] === "id")
      .map((call) => `${call.file}:${call.line}`),
    value,
  ),
  aiCalls: (inv, value) => assert.deepEqual(inv.ai.map(({ file, side, providers, hasTools }) => ({ file, side, providers, hasTools })), value),
  rawHtml: (inv, value) => assert.deepEqual(inv.rawHtml.map((sink) => `${sink.file}:${sink.line}`), value),
  secretsInFiles: (inv, value) => assert.equal(inv.secrets.inFiles.filter((hit) => !hit.publicByDesign).length, value),
  // v0.3 evidence, as "file:line" strings.
  uploads: (inv, value) => assert.deepEqual(inv.uploads.map((item) => `${item.file} type=${item.typeChecks.length} size=${item.sizeChecks.length}`), value),
  storageCalls: (inv, value) => assert.deepEqual(inv.storage.calls.map((call) => `${call.kind} ${call.file}:${call.line}`), value),
  buckets: (inv, value) => assert.deepEqual(inv.database.schema.buckets.map((bucket) => `${bucket.file}:${bucket.line} public=${bucket.public} limits=${bucket.sizeLimit && bucket.typeLimit}`), value),
  tokenDecodes: (inv, value) => assert.deepEqual(inv.tokens.decodes.map((hit) => `${hit.file}:${hit.line}`), value),
  defaultSecrets: (inv, value) => assert.deepEqual(inv.tokens.defaultSecrets.map((hit) => `${hit.file}:${hit.line}`), value),
  passwordReset: (inv, value) => assert.deepEqual(inv.passwordReset.map((item) => [item.file, ...Object.keys(item.signals).filter((name) => item.signals[name].length)].join(" ")), value),
  wideReads: (inv, value) => assert.deepEqual(inv.responses.wide.map((hit) => `${hit.kind} ${hit.file}:${hit.line}`), value),
  internalRoutes: (inv, value) => assert.deepEqual(inv.routes.filter((route) => route.tags.includes("internal")).map(routeKey), value),
  cron: (inv, value) => assert.deepEqual(inv.cron.map((item) => `${item.path} ${item.file}:${item.line}`), value),
  // v0.4 evidence.
  outbound: (inv, value) => assert.deepEqual(inv.outbound.map((hit) => [`${hit.file}:${hit.line}`, ...Object.keys(hit.guards).filter((name) => hit.guards[name].length)].join(" ")), value),
  errorDetails: (inv, value) => assert.deepEqual(inv.errorDetails.map((hit) => `${hit.kind} ${hit.file}:${hit.line}`), value),
  sqlStrings: (inv, value) => assert.deepEqual(inv.sqlStrings.map((hit) => `${hit.how} ${hit.file}:${hit.line}`), value),
  aiSearches: (inv, value) => assert.deepEqual(inv.aiSearches.map((hit) => `${hit.kind} ${hit.file}:${hit.line} owner=${hit.ownerNearby}`), value),
  firebaseRules: (inv, value) => assert.deepEqual(inv.database.firebaseRules.map((rule) => `${rule.file}:${rule.line}:${rule.kind}`), value),
};

// The legal part of the inventory, in short strings that are easy to read in the key.
const LEGAL = {
  trackers: (legal) => legal.trackers.map((item) => `${item.kind} ${item.name} ${item.file}:${item.line}`),
  banners: (legal) => legal.consent.banners.map((item) => [item.file, item.accept.length && "accept", item.reject.length && "reject"].filter(Boolean).join(" ")),
  recurringCharge: (legal) => legal.sells.recurringCharge,
  sensitiveFields: (legal) => legal.forms.flatMap((form) => form.fields.filter((field) => field.sensitive).map((field) => `${form.file}:${field.line} ${field.kind}`)),
  preChecked: (legal) => legal.forms.flatMap((form) => form.checkboxes.filter((box) => box.preCheckedLine).map((box) => [`${form.file}:${box.line}`, ...box.purposes].join(" "))),
  company: (legal) => [...new Set(legal.company.filter((item) => !item.placeholder).map((item) => item.kind))].sort(),
  privacyPages: (legal) => legal.pages.filter((page) => page.kind === "privacy").map((page) => page.file),
  privacyLinks: (legal) => legal.links.filter((link) => link.kind === "privacy").map((link) => `${link.file}:${link.line}`),
  billing: (legal) => [...new Set(legal.billing.map((item) => item.kind))].sort(),
};
CHECKS.legal = (inv, value) => {
  for (const [key, expected] of Object.entries(value)) assert.deepEqual(LEGAL[key](inv.legal), expected, `legal.${key}`);
};

const ids = (letter, count) => Array.from({ length: count }, (_, i) => `${letter}${String(i + 1).padStart(2, "0")}`);
const examples = readdirSync(EXAMPLES).filter((name) => existsSync(join(EXAMPLES, name, "expected.json")));

test("every example has a key for the 23 security checks, and for the 7 legal ones or none", () => {
  assert.ok(examples.length >= 1);
  for (const name of examples) {
    const expected = JSON.parse(readFileSync(join(EXAMPLES, name, "expected.json"), "utf8"));
    const found = expected.findings.map((finding) => finding.id);
    assert.deepEqual(found, [...ids("S", 23), ...(expected.inventory.legal ? ids("L", 7) : [])], name);
    for (const finding of expected.findings) {
      const places = [finding, ...(finding.also || [])].map((place) => place.file).concat(finding.mustNotFlag || []).filter(Boolean);
      for (const file of places) assert.ok(existsSync(join(EXAMPLES, name, file)), `${name} ${finding.id}: ${file}`);
    }
  }
});

for (const name of examples) {
  const expected = JSON.parse(readFileSync(join(EXAMPLES, name, "expected.json"), "utf8")).inventory;
  test(`${name}: inventory matches expected.json`, () => {
    const inventory = buildInventory(join(EXAMPLES, name), { git: false, legal: Boolean(expected.legal) });
    for (const [key, value] of Object.entries(expected)) {
      assert.ok(CHECKS[key], `unknown key ${key} in ${name}/expected.json`);
      CHECKS[key](inventory, value);
    }
    // No example may contain anything that looks like a real key.
    assert.doesNotMatch(JSON.stringify(inventory), /sk_live_|sk-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{20,}/);
  });
}
