// Evidence for the v0.3 checks: files, tokens, password reset, wide answers and
// internal routes (S15 to S20). What must NOT be listed matters as much.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/app-safety/scripts/lib/inventory.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

function inventoryOf(files, dependencies = { next: "15.0.0" }) {
  const root = makeProject({ "package.json": { dependencies }, ...files });
  try {
    return buildInventory(root, { git: false });
  } finally {
    cleanup(root);
  }
}
const at = (hits) => hits.map((hit) => `${hit.file}:${hit.line}`);

test("tokens: decode without verifying is listed in Node and in Python only when it skips the check", () => {
  const { tokens } = inventoryOf({
    "lib/a.ts": 'import jwt from "jsonwebtoken";\nconst user = jwt.decode(token);\n// jwt.decode(token) in a comment\n',
    "lib/b.ts": 'const { payload } = await jwtVerify(token, key);\n',
    "requirements.txt": "fastapi\n",
    "app/ok.py": 'data = jwt.decode(token, KEY, algorithms=["HS256"])\n',
    "app/bad.py": 'data = jwt.decode(token, options={"verify_signature": False})\n',
  });
  assert.deepEqual(at(tokens.decodes), ["app/bad.py:1", "lib/a.ts:2"]);
  assert.ok(at(tokens.verifies).includes("lib/b.ts:1"));
  assert.ok(at(tokens.verifies).includes("app/ok.py:1"));
});

test("tokens: a default secret is listed without its value; a plain variable is not", () => {
  const { tokens } = inventoryOf({
    "lib/a.ts": 'const secret = process.env.JWT_SECRET || "made-up-value";\nconst port = process.env.PORT || "3000";\nconst ok = process.env.JWT_SECRET;\n',
    "app/b.py": 'SECRET_KEY = os.getenv("SECRET_KEY", "made-up-value")\nSECRET_TWO = os.environ["SECRET_TWO"]\n',
  });
  assert.deepEqual(at(tokens.defaultSecrets), ["app/b.py:1", "lib/a.ts:1"]);
  assert.doesNotMatch(JSON.stringify(tokens), /made-up-value/);
});

test("uploads: server and bucket limits are seen; formData of text fields is not an upload", () => {
  const inventory = inventoryOf({
    "app/api/contact/route.ts": 'export async function POST(request) {\n  const form = await request.formData();\n  const name = form.get("name");\n}\n',
    "app/api/photo/route.ts": 'export async function POST(request) {\n  const file = (await request.formData()).get("photo");\n  if (file.size > 100) return;\n  if (!["image/png"].includes(file.type)) return;\n}\n',
    "supabase/migrations/1.sql": "insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('a', 'a', true, 100, array['image/png']);\ninsert into storage.buckets (id, name, public) values ('b', 'b', false);\n",
  });
  assert.deepEqual(inventory.uploads.map((item) => [item.file, item.typeChecks.length, item.sizeChecks.length]), [["app/api/photo/route.ts", 1, 1]]);
  assert.deepEqual(inventory.database.schema.buckets.map(({ public: open, sizeLimit, typeLimit }) => [open, sizeLimit, typeLimit]), [[true, true, true], [false, false, false]]);
});

test("password reset: signals of a homemade flow, and the provider's own flow", () => {
  const { passwordReset } = inventoryOf({
    "app/api/forgot-password/route.ts": 'const token = Math.random().toString(36);\nconst link = `https://${request.headers.get("host")}/reset?token=${token}`;\n',
    "app/forgot/page.tsx": '"use client";\nawait supabase.auth.resetPasswordForEmail(email);\n',
    "app/api/filters/route.ts": 'const resetFilters = () => Math.random();\n',
  });
  const signals = Object.fromEntries(passwordReset.map((item) => [item.file, Object.keys(item.signals).filter((name) => item.signals[name].length)]));
  assert.deepEqual(signals, {
    "app/api/forgot-password/route.ts": ["weakRandom", "hostHeader"],
    "app/forgot/page.tsx": ["provider"],
  });
});

test("wide answers: every column and whole objects, not a list of columns", () => {
  const { responses } = inventoryOf({
    "lib/a.ts": 'await db.from("users").select("id, name");\nawait db.from("users").select("*");\nawait db.from("posts").select("id, author:users(*)");\n',
    "lib/b.js": 'res.json(user);\nres.json({ id: user.id });\nconst q = "SELECT count(*) FROM users";\nconst w = "SELECT * FROM users";\n',
  });
  assert.deepEqual(responses.wide.map((hit) => `${hit.kind} ${hit.file}:${hit.line}`), [
    "all-columns lib/a.ts:2", "joined-all-columns lib/a.ts:3", "orm-object lib/b.js:1", "sql-all-columns lib/b.js:4",
  ]);
});

test("internal routes: cron, debug and seed get the tag; similar words do not", () => {
  const handler = "export async function GET() {}\n";
  const inventory = inventoryOf({
    "app/api/cron/clean/route.ts": handler,
    "app/api/debug/route.ts": handler,
    "app/api/seed-db/route.ts": handler,
    "app/api/testimonials/route.ts": handler,
    "app/api/seeds/route.ts": handler,
    "app/actions.ts": '"use server";\nexport async function seedDemo() {}\nexport async function saveName() {}\n',
    "vercel.json": '{\n  "crons": [\n    { "path": "/api/cron/clean", "schedule": "0 0 * * *" }\n  ]\n}\n',
  });
  assert.deepEqual(inventory.routes.filter((route) => route.tags.includes("internal")).map((route) => route.fullPath), [
    "action:seedDemo", "/api/cron/clean", "/api/debug", "/api/seed-db",
  ]);
  assert.deepEqual(inventory.cron.map((item) => `${item.path} ${item.file}:${item.line}`), ["/api/cron/clean vercel.json:3"]);
});

test("cron: a broken vercel.json does not stop the inventory", () => {
  assert.deepEqual(inventoryOf({ "vercel.json": "{ not json" }).cron, []);
});
