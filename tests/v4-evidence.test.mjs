// Evidence for the v0.4 checks: requests to a free address, error details, SQL
// built with values and searches that feed a prompt (S21 to S23, and S11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildInventory } from "../plugins/app-safety/scripts/lib/inventory.mjs";
import { cleanup, makeProject, REPO_ROOT } from "./helpers.mjs";

function inventoryOf(files, dependencies = { express: "5.0.0" }) {
  const root = makeProject({ "package.json": { dependencies }, ...files });
  try {
    return buildInventory(root, { git: false });
  } finally {
    cleanup(root);
  }
}
const at = (hits) => hits.map((hit) => `${hit.file}:${hit.line}`);

test("outbound: a free address is listed; a fixed host, an own path and a constant are not", () => {
  const { outbound } = inventoryOf({
    "server.js": [
      "await fetch(req.body.url);",
      "await axios.get(photoUrl);",
      "await fetch(`https://${host}/feed`);",
      'await fetch("https://api.example.com/v1");',
      "await fetch(`https://api.example.com/v1/${id}`);",
      'await fetch("/api/orders");',
      "await fetch(`${process.env.API_URL}/orders`);",
      "await fetch(API_URL);",
      "// await fetch(req.body.url);",
      "await cache.fetch(key);",
    ].join("\n"),
  });
  assert.deepEqual(at(outbound), ["server.js:1", "server.js:2", "server.js:3"]);
});

test("outbound: Python requests, and a session that is not an HTTP client", () => {
  const { outbound } = inventoryOf({
    "requirements.txt": "fastapi\n",
    "app/a.py": 'import requests\nrequests.get(payload.url, timeout=5)\nrequests.get("https://api.example.com/x")\nrequests.get(f"https://api.example.com/{item}")\nrequests.get(f"https://{host}/x")\n',
    "app/b.py": "note = session.get(Note, note_id)\n",
  });
  assert.deepEqual(at(outbound), ["app/a.py:2", "app/a.py:5"]);
});

test("outbound: the guards of the file are listed by kind", () => {
  const { outbound } = inventoryOf({
    "a.js": 'if (!ALLOWED_HOSTS.has(link.hostname)) return;\nawait fetch(link, { redirect: "error" });\n',
    "b.js": "await fetch(link);\n",
  });
  assert.deepEqual(outbound.map(({ guards }) => Object.values(guards).map((lines) => lines.length)), [[1, 0, 1], [0, 0, 0]]);
});

test("error details: what goes in the answer, not what goes to the log", () => {
  const { errorDetails } = inventoryOf({
    "server.js": [
      "res.status(500).json({ error: err.message });",
      "res.send(err.stack);",
      "res.json(err);",
      "console.error(err.stack);",
      "logger.error({ error: err.message });",
      'res.status(500).json({ error: "Could not save" });',
      "throw new Error(err.message);",
      "return NextResponse.json({ error: (error as Error).message });",
    ].join("\n"),
    "app/a.py": "raise HTTPException(status_code=500, detail=str(e))\nprint(str(e))\napp = FastAPI(debug=True)\n",
    "vite.config.js": "export default { build: { sourcemap: true } };\n",
  });
  assert.deepEqual(errorDetails.map((hit) => `${hit.kind} ${hit.file}:${hit.line}`), [
    "message app/a.py:1", "debug-mode app/a.py:3",
    "message server.js:1", "stack server.js:2", "whole-error server.js:3", "message server.js:8",
    "source-maps vite.config.js:1",
  ]);
});

test("SQL: values inside the text are listed; parameters, tags and plain phrases are not", () => {
  const { sqlStrings } = inventoryOf({
    "a.js": [
      "db.query(`SELECT id FROM users WHERE name = '${name}'`);",
      "db.query('SELECT id FROM users WHERE id = ' + id);",
      "db.query('SELECT id FROM users WHERE id = $1', [id]);",
      "await sql`SELECT id FROM users WHERE id = ${id}`;",
      "await prisma.$queryRaw`SELECT id FROM users WHERE id = ${id}`;",
      "const label = `Select a plan, ${name}`;",
      "const text = `Update ${name}`;",
    ].join("\n"),
    "b.js": "db.query(`\n  SELECT id\n  FROM users\n  ORDER BY ${sort}\n`);\n",
    "app/c.py": 'db.execute(text(f"SELECT id FROM notes WHERE title = \'{title}\'"))\ndb.execute(text("SELECT id FROM notes WHERE id = :id"), {"id": id})\ndb.execute("SELECT id FROM notes WHERE id = %s" % id)\ncursor.execute("SELECT id FROM notes WHERE id = %s", (id,))\n',
  });
  assert.deepEqual(sqlStrings.map((hit) => `${hit.how} ${hit.file}:${hit.line}`), [
    "template a.js:1", "concatenation a.js:2", "f-string app/c.py:1", "concatenation app/c.py:3", "template b.js:1",
  ]);
  assert.deepEqual(sqlStrings[0].inserts, ["name"]);
});

test("AI searches: vector search with and without an owner near it", () => {
  const { aiSearches } = inventoryOf({
    "a.js": 'await db.rpc("match_documents", { query });\n',
    "b.js": 'await store.similaritySearch(question, 5, { userId });\n',
    "c.js": 'await db.rpc("redeem_coupon", { code });\n',
  });
  assert.deepEqual(aiSearches.map((hit) => `${hit.file}:${hit.line} ${hit.ownerNearby}`), ["a.js:1 false", "b.js:1 true"]);
});

test("the skill shows a diff and waits for a yes before each fix", () => {
  const skill = readFileSync(join(REPO_ROOT, "plugins", "app-safety", "skills", "safety", "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
  const section = skill.slice(skill.indexOf("## 6. Fix with permission"));
  assert.match(section, /`diff` block/);
  assert.match(section, /Nothing is edited before a clear yes/);
  assert.match(section, /Never commit,\s+push, deploy, install a package or run a migration/);
});

test("walk: Python dependencies are skipped whatever the virtualenv is called", () => {
  const { errorDetails, summary } = inventoryOf({
    "app/main.py": "app = 1\n",
    ".venv-ml/Lib/site-packages/lib/a.py": "app = FastAPI(debug=True)\n",
  });
  assert.deepEqual(errorDetails, []);
  assert.equal(summary.codeFiles, 1);
});
