// Every check file follows the same format, so the skill and the reviewers can
// rely on it. Legal checks also need an official source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./helpers.mjs";

const PLUGIN = join(REPO_ROOT, "plugins", "app-safety");
const REFERENCES = join(PLUGIN, "references");
const SECTIONS = ["What to look for", "Exposed when", "Protected when", "Could not tell when", "Not applicable when", "Standard fix", "Do not confuse with"];
const GROUPS = {
  security: { prefix: "S", count: 14, severities: ["critical", "high", "medium", "low"], sections: SECTIONS },
  legal: { prefix: "L", count: 7, severities: ["high", "medium", "low"], sections: [...SECTIONS.slice(0, 5), "Legal basis", ...SECTIONS.slice(5)] },
};

function readCheck(group, file) {
  const text = readFileSync(join(REFERENCES, "checks", group, file), "utf8").replace(/\r\n/g, "\n");
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = Object.fromEntries(head.split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()]));
  return { meta, body, sections: [...body.matchAll(/^## (.+)$/gm)].map((match) => match[1]) };
}

for (const [group, rules] of Object.entries(GROUPS)) {
  test(`${group}: ids, metadata and sections`, () => {
    const files = readdirSync(join(REFERENCES, "checks", group)).sort();
    assert.equal(files.length, rules.count);
    files.forEach((file, index) => {
      const { meta, sections } = readCheck(group, file);
      const id = `${rules.prefix}${String(index + 1).padStart(2, "0")}`;
      assert.ok(file.startsWith(`${id}-`), file);
      assert.equal(meta.id, id);
      assert.equal(meta.group, group, file);
      for (const key of ["name_pt", "name_en", "technical_pt", "technical_en", "reviewer"]) assert.ok(meta[key], `${file}: ${key}`);
      assert.ok(rules.severities.includes(meta.severity), `${file}: ${meta.severity}`);
      assert.deepEqual(sections, rules.sections, file);
    });
  });
}

test("legal: every source is official, listed once, and cited with an article or page", () => {
  const rules = readFileSync(join(REFERENCES, "legal-rules.md"), "utf8");
  const sources = new Map([...rules.matchAll(/^\| `([\w-]+)` \| [^|]*?(https:\/\/\S+) \| (law|decree|guide) \|/gm)].map((match) => [match[1], match[2]]));
  assert.ok(sources.size >= 4);
  for (const url of sources.values()) assert.match(url, /^https:\/\/www\.(planalto\.gov\.br|gov\.br\/anpd)\//);

  const used = new Set();
  for (const file of readdirSync(join(REFERENCES, "checks", "legal"))) {
    const { meta, body } = readCheck("legal", file);
    const declared = meta.sources.replace(/[[\]]/g, "").split(",").map((key) => key.trim());
    const basis = body.slice(body.indexOf("## Legal basis"), body.indexOf("## Standard fix"));
    const cited = [...basis.matchAll(/`([\w-]+)`, (?:art|p)\. \d+/g)].map((match) => match[1]);
    assert.deepEqual([...new Set(cited)].sort(), [...declared].sort(), file);
    for (const key of declared) {
      assert.ok(sources.has(key), `${file}: ${key}`);
      used.add(key);
    }
  }
  assert.deepEqual([...used].sort(), [...sources.keys()].sort());
});

test("legal: no threats, and a bill or terms of use never decide a status", () => {
  for (const file of readdirSync(join(REFERENCES, "checks", "legal"))) {
    const { body } = readCheck("legal", file);
    assert.doesNotMatch(body, /\b(illegal|lawsuit|sued|fined)\b/i, file);
    const exposed = body.slice(body.indexOf("## Exposed when"), body.indexOf("## Protected when"));
    assert.doesNotMatch(exposed, /\bbill\b|4\.734|terms of use/i, file);
  }
});
