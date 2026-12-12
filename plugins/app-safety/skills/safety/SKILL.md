---
description: Security review of the user's own local project for 14 silent flaws common in AI-built apps (admin routes without checks, IDOR, API keys in the browser, client-side prices, missing validation, unverified payment webhooks, race conditions, premium checked only in the browser, mass assignment, no rate limit, prompt injection, XSS, secrets in Git history, open Supabase or Firebase database). Reads code only, cites file and line, explains the fix, and saves a report. Use when the user asks for a security check, "is my app safe", "/safety", "falhas de segurança", or to review a Next.js, React/Vite, Express, Supabase, Firebase, Astro or FastAPI project before launch.
argument-hint: "[folder] [pt|en]"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/safety.mjs" *), PowerShell(node "${CLAUDE_PLUGIN_ROOT}/scripts/safety.mjs" *), Read, Grep, Glob, Edit(./.safety/**), Edit(./**/.safety/**)
---

# Security review of the local project

Read `${CLAUDE_PLUGIN_ROOT}/references/writing-rules.md` before writing
anything and follow it for the whole answer.

## 0. Scope

- The project is the folder in `$ARGUMENTS` (ignoring a `pt` or `en` word), or
  the current folder when there is none. Call it ROOT and use its absolute path.
- **Report language:** `pt` or `en` in `$ARGUMENTS` wins. Otherwise use the
  language of the user's words in this conversation. When the request is only
  the command and there is no earlier conversation, use English.
- This plugin **only reads local code that belongs to the user.** If the request
  is to test a live site, a URL, an IP, or someone else's project, refuse in one
  or two sentences: the plugin does not test live systems or third parties; for
  the live app, suggest a professional pentest. Then stop.
- If `$ARGUMENTS` is `legal` or `all`: the legal checks arrive in v0.2. Say so
  and run the security review.
- Do not change the project's code. Show fixes; the user can ask for them later.

## 1. Inventory

Run exactly this command, on its own (no `;`, `&&`, pipes, `cd` or `mkdir`; the
plugin allows only this plain command):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/safety.mjs" inventory --root "<ROOT>" --out "<ROOT>/.safety/inventory.json"
```

It is read-only and offline and prints one line: stack, file and route counts,
and the Git result. Show that line to the user.

**If `node` is not found:** say that Node 18+ enables the full review, then
continue in **reduced mode**: use Glob and Grep with the patterns in each check
file instead of the inventory, mark S13 as `unknown` (no history scan), and add
the warning "Reduced mode: Node.js not found" to the report.

Read `<ROOT>/.safety/inventory.json`. Note for the report's warnings:
`summary.generic`, `git.isRepo`, `git.shallow`, `git.history.truncated` (with
`commitsRead` and `truncatedBy`), `git.ignored[".safety/"]`, and
`skipped.largeFiles`.

## 2. Review the 14 checks

The checks are in `${CLAUDE_PLUGIN_ROOT}/references/checks/security/`
(S01 to S14). Open the plugin's own files (checks, protocol, template) with
the Read tool, one call per file, never with shell commands such as `cat` or a
`for` loop: Read needs no permission prompt. The method and the status rules are in
`${CLAUDE_PLUGIN_ROOT}/references/reviewer-protocol.md`.

**If `summary.useSubagents` is true** (more than ~40 code files), launch the
three reviewers **in a single message** so they run in parallel. Give each the
absolute ROOT, the absolute inventory path, the plugin folder
(`${CLAUDE_PLUGIN_ROOT}`) and the language of the user's request:

| Agent | Checks |
|-------|--------|
| `app-safety:access-reviewer` | S01, S02, S08, S09, S14 |
| `app-safety:money-input-reviewer` | S04, S05, S06, S07, S10 |
| `app-safety:secrets-injection-reviewer` | S03, S11, S12, S13 |

**Otherwise** (small project, or no subagent tool), review all 14 checks
yourself, following the protocol and each check file.

## 3. Check the findings

Before writing the report, make sure that:

- there are exactly 14 findings, S01 to S14, each with a valid status;
- every `exposed` and `protected` finding has a real `file` and `line` (open the
  file to confirm the line when in doubt); without proof, change it to `unknown`;
- every `unknown` has `missing` and `how_to_check`;
- severities come from the check files (`severity`, `severity_rule`);
- no full secret appears anywhere (masked as `abcd****`);
- no finding explains how to attack; only impact and fix.

## 4. Save the report

Read `${CLAUDE_PLUGIN_ROOT}/references/report-template.md`. With the Write tool,
save both files in `<ROOT>/.safety/`, named with today's date
(`YYYY-MM-DD-safety.json` and `YYYY-MM-DD-safety.md`; add `-2`, `-3` when the
name exists):

- the JSON report, exactly in the template's format;
- the Markdown report, in the language of the user's request, in the template's
  order: exposed by severity, then could not tell, then the table of protected
  and not applicable, then the fixed footer.

## 5. Answer in the chat

Short and in the user's language:

1. The inventory line and the result counts.
2. Each exposed finding in one line: severity, popular name (or the generic name for a variation), `file:line`, the risk in a few words.
3. The path of the Markdown report.
4. The warnings that matter (history ceiling reached, no Git, generic mode).
5. If `git.isRepo` is true and `git.ignored[".safety/"]` is false: explain that the
   report is a map of the app's weak points and should not be committed, and ask
   whether you may add `.safety/` to `.gitignore`. **Edit `.gitignore` only after
   the user says yes**, adding one line at the end, and change nothing else.
6. Offer to apply the fixes, starting with the critical ones.
