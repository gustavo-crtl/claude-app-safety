// The skill, the reviewers and the check files must agree on who reviews what.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./helpers.mjs";

const PLUGIN = join(REPO_ROOT, "plugins", "app-safety");
const read = (...parts) => readFileSync(join(PLUGIN, ...parts), "utf8").replace(/\r\n/g, "\n");
const skill = read("skills", "safety", "SKILL.md");
const checks = ["security", "legal"].flatMap((group) =>
  readdirSync(join(PLUGIN, "references", "checks", group)).map((file) => ({ id: file.slice(0, 3), file, group, reviewer: read("references", "checks", group, file).match(/^reviewer: (.+)$/m)[1] })));

test("each check has one reviewer, the same in the check, in the agent and in the skill table", () => {
  const table = new Map([...skill.matchAll(/^\| `app-safety:([\w-]+)` \| ([^|]+) \| ([^|]+) \|$/gm)].map((match) => [match[1], { ids: match[2].trim().split(", "), modes: match[3].trim() }]));
  const agents = readdirSync(join(PLUGIN, "agents")).map((file) => file.replace(/\.md$/, "")).sort();
  assert.deepEqual([...table.keys()].sort(), agents);
  for (const agent of agents) {
    const own = checks.filter((check) => check.reviewer === agent);
    const text = read("agents", `${agent}.md`);
    assert.deepEqual(table.get(agent).ids, own.map((check) => check.id), agent);
    assert.equal(text.match(/^Your checks: \*\*(.+)\*\*\.$/m)[1], own.map((check) => check.id).join(", "), agent);
    for (const check of own) assert.ok(text.includes(check.file), `${agent}: ${check.file}`);
    assert.match(text, /^tools: Read, Grep, Glob$/m);
    assert.equal(table.get(agent).modes, own[0].group === "legal" ? "`legal`, `all`" : "(none), `all`");
  }
});

test("the skill description fits, is valid YAML and quotes how people ask", () => {
  const description = skill.match(/^description: (.+)$/m)[1];
  assert.ok(description.length <= 1024, `${description.length} characters`);
  assert.ok(!description.includes(": "), "': ' breaks an unquoted YAML value");
  for (const phrase of ["is my app safe", "falhas de segurança", "posso lançar meu app", "LGPD"]) assert.ok(description.includes(phrase), phrase);
});

test("modes: the legal flag, the counts and the files the skill points to", () => {
  assert.ok(skill.includes("` --legal`"));
  assert.match(skill, /\| \(none\) \| S01 to S20 \| 20 \|/);
  assert.match(skill, /\| `legal` \| L01 to L07 \| 7 \|/);
  assert.match(skill, /\| `all` \| S01 to S20 and L01 to L07 \| 27 \|/);
  for (const [, path] of skill.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(PLUGIN, path)), path);
});

test("the reviewers run in the foreground, or the write permission is lost before the report", () => {
  assert.ok(skill.includes("`run_in_background: false`"));
});

test("the legal footer shows the date the sources were checked", () => {
  const date = read("references", "legal-rules.md").match(/^Checked on (\d{4}-\d{2}-\d{2})\.$/m)[1];
  const footer = read("references", "writing-rules.md");
  assert.equal([...footer.matchAll(new RegExp(date, "g"))].length, 2);
});
