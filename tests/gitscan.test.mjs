// Flaw 13 is tested in throwaway repositories, never in this one: the fake
// key is committed, deleted, and must still be found in the history.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scanGit } from "../plugins/app-safety/scripts/lib/gitscan.mjs";
import { cleanup, fakeStripeKey, makeProject } from "./helpers.mjs";

function git(cwd, ...args) {
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args], { cwd, stdio: "pipe" });
}

function makeRepo(files) {
  const root = makeProject(files);
  git(root, "init", "-q", "-b", "main");
  return root;
}

function commitAll(root, message) {
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", message);
}

test("a key committed in .env and deleted later is still found, masked", () => {
  const root = makeRepo({ "index.js": "console.log(1);\n" });
  try {
    commitAll(root, "first");
    writeFileSync(join(root, ".env"), `PORT=3000\nSTRIPE_SECRET_KEY=${fakeStripeKey()}\n`);
    commitAll(root, "add env");
    rmSync(join(root, ".env"));
    writeFileSync(join(root, ".gitignore"), ".env*\n");
    commitAll(root, "remove env");

    const result = scanGit(root);
    assert.equal(result.isRepo, true);
    assert.deepEqual(result.trackedEnvFiles, []);
    assert.equal(result.ignored[".env"], true);
    assert.equal(result.ignored[".safety/"], false);
    assert.equal(result.history.commitsRead, 3);
    assert.equal(result.history.truncated, false);
    assert.deepEqual(result.history.envFilesInHistory.map((entry) => entry.file), [".env"]);
    assert.deepEqual(result.history.findings.map((hit) => `${hit.file}:${hit.line} ${hit.pattern} ${hit.masked}`), [".env:2 stripe-secret-key sk_l****"]);
    assert.equal(JSON.stringify(result).includes(fakeStripeKey()), false);
  } finally {
    cleanup(root);
  }
});

test("a tracked .env file is listed", () => {
  const root = makeRepo({ ".env.local": "DEBUG=1\n", ".env.example": "DEBUG=\n" });
  try {
    commitAll(root, "env");
    assert.deepEqual(scanGit(root).trackedEnvFiles, [".env.local"]);
  } finally {
    cleanup(root);
  }
});

test("commit ceiling: stops and says so", () => {
  const root = makeRepo({});
  try {
    for (let i = 1; i <= 4; i += 1) {
      writeFileSync(join(root, `file${i}.txt`), `${i}\n`);
      commitAll(root, `commit ${i}`);
    }
    const result = scanGit(root, { maxCommits: 2 });
    assert.equal(result.history.totalCommits, 4);
    assert.equal(result.history.commitsRead, 2);
    assert.equal(result.history.truncated, true);
    assert.equal(result.history.truncatedBy, "commits");
  } finally {
    cleanup(root);
  }
});

test("size ceiling: stops and says so", () => {
  const root = makeRepo({});
  try {
    for (let i = 1; i <= 3; i += 1) {
      writeFileSync(join(root, `big${i}.txt`), `${"line of text\n".repeat(2000)}`);
      commitAll(root, `big ${i}`);
    }
    const result = scanGit(root, { maxGitMb: 0.03 });
    assert.equal(result.history.truncated, true);
    assert.equal(result.history.truncatedBy, "size");
    assert.ok(result.history.commitsRead < 3);
  } finally {
    cleanup(root);
  }
});

test("a scanned subfolder reports paths relative to the project", () => {
  const root = makeRepo({ "apps/web/config.js": "module.exports = {};\n" });
  try {
    commitAll(root, "first");
    writeFileSync(join(root, "apps", "web", "config.js"), `module.exports = { key: "${fakeStripeKey()}" };\n`);
    commitAll(root, "key");
    const result = scanGit(join(root, "apps", "web"));
    assert.equal(result.projectPathInRepo, "apps/web/");
    assert.deepEqual(result.history.findings.map((hit) => `${hit.file}:${hit.line}`), ["config.js:1"]);
  } finally {
    cleanup(root);
  }
});

test("not a repository, and a repository with no commits yet", () => {
  const plain = makeProject({ "a.txt": "" });
  const empty = makeRepo({ "a.txt": "" });
  try {
    assert.deepEqual(scanGit(plain), { available: true, isRepo: false });
    const result = scanGit(empty);
    assert.equal(result.isRepo, true);
    assert.equal(result.history.commitsRead, 0);
    assert.equal(result.history.truncated, false);
  } finally {
    cleanup(plain);
    cleanup(empty);
  }
});
