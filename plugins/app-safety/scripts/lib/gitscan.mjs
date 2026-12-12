// Git checks for flaw 13: tracked .env files, .gitignore coverage and a scan
// of the history for key patterns. Local only (no fetch, no network). The
// history scan stops at a ceiling and says so, so a huge repository never
// stalls the skill.
import { spawnSync } from "node:child_process";
import { isEnvFile, isExampleEnvFile } from "./env.mjs";
import { findSecrets } from "./secrets.mjs";

export const DEFAULT_MAX_COMMITS = 2000;
export const DEFAULT_MAX_GIT_MB = 200;

function git(cwd, args, options = {}) {
  const result = spawnSync("git", ["-c", "core.quotepath=off", ...args], {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    maxBuffer: options.maxBuffer || 32 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_PAGER: "cat", LC_ALL: "C" },
  });
  return result;
}

function isIgnored(cwd, path) {
  // 0 = ignored, 1 = not ignored, anything else = could not tell.
  const result = git(cwd, ["check-ignore", "-q", path]);
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  return null;
}

/**
 * Parses `git log -p --unified=0` output and returns secret hits on added
 * lines, plus .env files that appear in any commit.
 * @param {string} output
 * @param {string} prefix path of the project inside the repository ("" at the top)
 */
export function parseHistory(output, prefix = "") {
  const findings = new Map();
  const envFiles = new Map();
  let commit = null;
  let date = null;
  let file = null;
  let newLine = 0;
  let commits = 0;

  const toProjectPath = (path) => (prefix && path.startsWith(prefix) ? path.slice(prefix.length) : path);

  for (const line of output.split("\n")) {
    if (line.startsWith("@@commit ")) {
      [, commit, date] = line.split(" ");
      commits += 1;
      file = null;
      continue;
    }
    if (line.startsWith("+++ ")) {
      file = line === "+++ /dev/null" ? null : toProjectPath(line.slice(6));
      if (file && isEnvFile(file) && !isExampleEnvFile(file) && !envFiles.has(file)) {
        envFiles.set(file, { file, commit: commit.slice(0, 7), date });
      }
      continue;
    }
    if (line.startsWith("@@ ")) {
      const match = line.match(/\+(\d+)(?:,\d+)?/);
      newLine = match ? Number(match[1]) : 0;
      continue;
    }
    if (!file || line.startsWith("diff --git") || line.startsWith("--- ")) continue;
    if (line.startsWith("+")) {
      for (const hit of findSecrets(line.slice(1))) {
        if (hit.publicByDesign) continue;
        const key = `${file}|${hit.pattern}|${hit.masked}`;
        // Newest commit first: keep the first sighting, count the others.
        if (findings.has(key)) findings.get(key).occurrences += 1;
        else findings.set(key, { commit: commit.slice(0, 7), date, file, line: newLine, pattern: hit.pattern, masked: hit.masked, occurrences: 1, ...(hit.lowConfidence ? { lowConfidence: true } : {}) });
      }
      newLine += 1;
    } else if (line.startsWith(" ")) {
      newLine += 1;
    }
  }
  return { commits, findings: [...findings.values()], envFilesInHistory: [...envFiles.values()] };
}

/**
 * @param {string} root project folder
 * @param {{ maxCommits?: number, maxGitMb?: number }} [options]
 */
export function scanGit(root, options = {}) {
  const maxCommits = options.maxCommits ?? DEFAULT_MAX_COMMITS;
  const maxBytes = Math.round((options.maxGitMb ?? DEFAULT_MAX_GIT_MB) * 1024 * 1024);

  const version = git(root, ["--version"]);
  if (version.error || version.status !== 0) return { available: false, isRepo: false, note: "git is not installed or not in PATH" };
  const inside = git(root, ["rev-parse", "--is-inside-work-tree"]);
  if (inside.status !== 0 || inside.stdout.trim() !== "true") return { available: true, isRepo: false };

  const prefix = git(root, ["rev-parse", "--show-prefix"]).stdout.trim();
  const shallow = git(root, ["rev-parse", "--is-shallow-repository"]).stdout.trim() === "true";
  const tracked = git(root, ["ls-files", "-z", "--", "."]).stdout.split("\0").filter(Boolean);
  const trackedEnvFiles = tracked.filter((path) => isEnvFile(path) && !isExampleEnvFile(path));
  const ignore = {
    ".env": isIgnored(root, ".env"),
    ".env.local": isIgnored(root, ".env.local"),
    ".safety/": isIgnored(root, ".safety/inventory.json"),
  };

  const countResult = git(root, ["rev-list", "--all", "--count", "--", "."]);
  const totalCommits = countResult.status === 0 ? Number(countResult.stdout.trim()) || 0 : null;

  const log = git(root, [
    "log", "-p", "--all", "--no-color", "--no-ext-diff", "--no-renames", "--unified=0", "--src-prefix=a/", "--dst-prefix=b/",
    "--format=@@commit %H %ad", "--date=short", `--max-count=${maxCommits}`, "--", ".",
  ], { maxBuffer: maxBytes });

  // Over the byte ceiling Node stops the process and keeps what it read.
  const hitByteCeiling = Boolean(log.error && /maxBuffer|ENOBUFS/i.test(String(log.error.code || log.error.message)));
  let output = log.stdout || "";
  if (hitByteCeiling) {
    const lastCommit = output.lastIndexOf("\n@@commit ");
    output = lastCommit > 0 ? output.slice(0, lastCommit) : "";
  } else if (log.status !== 0) {
    // A repository with no commits yet makes git log fail: nothing to scan.
    output = "";
  }
  const parsed = parseHistory(output, prefix);
  const hitCommitCeiling = totalCommits !== null && totalCommits > maxCommits;

  return {
    available: true,
    isRepo: true,
    projectPathInRepo: prefix || ".",
    shallow,
    trackedEnvFiles,
    ignored: ignore,
    history: {
      totalCommits,
      commitsRead: parsed.commits,
      maxCommits,
      maxGitMb: options.maxGitMb ?? DEFAULT_MAX_GIT_MB,
      truncated: hitByteCeiling || hitCommitCeiling,
      ...(hitByteCeiling ? { truncatedBy: "size" } : hitCommitCeiling ? { truncatedBy: "commits" } : {}),
      envFilesInHistory: parsed.envFilesInHistory,
      findings: parsed.findings,
    },
  };
}
