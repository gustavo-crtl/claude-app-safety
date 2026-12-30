---
description: Pre-launch review of the user's own local project. Finds 23 silent security flaws common in AI-built apps (open admin and debug routes, IDOR, API keys in the browser, client-side prices, fake payment webhooks, race conditions, mass assignment, no rate limit, prompt injection, XSS, SQL injection, SSRF, errors that leak internals, secrets in Git, open database or storage, unverified JWT, unsafe upload and password reset) and, with "legal" or "all", 7 privacy and consumer-law gaps for Brazil (LGPD, tracking pixel and cookie banner, consent, CNPJ, subscription renewal, privacy policy). Reads code only, cites file and line, explains the fix and saves a report. Use when the user asks "is my app safe", "can I launch my app", "/safety", "falhas de segurança", "posso lançar meu app", "meu site está de acordo com a LGPD", or wants a Next.js, React/Vite, Express, Supabase, Firebase, Astro or FastAPI project checked before launch.
argument-hint: "[legal|all] [folder] [pt|en]"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/safety.mjs" *), PowerShell(node "${CLAUDE_PLUGIN_ROOT}/scripts/safety.mjs" *), Read, Grep, Glob, Edit(./.safety/**), Edit(./**/.safety/**)
---

# Pre-launch review of the local project

Read `${CLAUDE_PLUGIN_ROOT}/references/writing-rules.md` before writing
anything and follow it for the whole answer.

## 0. Scope

- **Mode:** the word `legal` in `$ARGUMENTS` runs only the legal checks, `all`
  runs both groups, and no word runs only the security checks. When there is no
  word but the request is clearly about privacy, LGPD or cookies, use `legal`.

  | Mode | Checks | Findings | Report name |
  |------|--------|----------|-------------|
  | (none) | S01 to S23 | 23 | `safety` |
  | `legal` | L01 to L07 | 7 | `legal` |
  | `all` | S01 to S23 and L01 to L07 | 30 | `safety` |

- The project is the folder in `$ARGUMENTS` (ignoring the words `legal`, `all`,
  `pt` and `en`), or the current folder when there is none. Call it ROOT and use its absolute path.
- **Report language:** `pt` or `en` in `$ARGUMENTS` wins. Otherwise use the
  language of the user's words in this conversation. When the request is only
  the command and there is no earlier conversation, use English.
- This plugin **only reads local code that belongs to the user.** If the request
  is to test a live site, a URL, an IP, or someone else's project, refuse in one
  or two sentences: the plugin does not test live systems or third parties; for
  the live app, suggest a professional pentest. Then stop.
- The legal checks cover sites that serve people in Brazil and are **not legal
  advice**. Before judging or writing about them, read
  `${CLAUDE_PLUGIN_ROOT}/references/legal-rules.md` and follow it.
- Do not change the project's code during the review. Fixes come later, only
  when the user asks, one at a time (section 6).

## 1. Inventory

Run exactly this command, on its own (no `;`, `&&`, pipes, `cd` or `mkdir`; the
plugin allows only this plain command):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/safety.mjs" inventory --root "<ROOT>" --out "<ROOT>/.safety/inventory.json"
```

In the `legal` and `all` modes, add ` --legal` at the end of the same command.

It is read-only and offline and prints one line: stack, file and route counts,
the Git result and, with `--legal`, the trackers, banner and forms. Show that line to the user.

**If `node` is not found:** say that Node 18+ enables the full review, then
continue in **reduced mode**: use Glob and Grep with the patterns in each check
file instead of the inventory, mark S13 as `unknown` (no history scan; security
checks only), and add the warning "Reduced mode: Node.js not found" to the report.

Read `<ROOT>/.safety/inventory.json`. Note for the report's warnings:
`summary.generic`, `git.isRepo`, `git.shallow`, `git.history.truncated` (with
`commitsRead` and `truncatedBy`), `git.ignored[".safety/"]`, and
`skipped.largeFiles`.

## 2. Review the checks

The checks are in `${CLAUDE_PLUGIN_ROOT}/references/checks/security/`
(S01 to S23) and `${CLAUDE_PLUGIN_ROOT}/references/checks/legal/` (L01 to L07).
Review only the ones of the chosen mode. Open the plugin's own files (checks, protocol, template) with
the Read tool, one call per file, never with shell commands such as `cat` or a
`for` loop: Read needs no permission prompt. The method and the status rules are in
`${CLAUDE_PLUGIN_ROOT}/references/reviewer-protocol.md`.

**If `summary.useSubagents` is true** (more than ~40 code files), launch the
reviewers of the chosen mode **in a single message** so they run in parallel,
each with `run_in_background: false`. The report must be saved in this same turn:
in a later one, the permission to write in `.safety/` is gone. Give each the
absolute ROOT, the absolute inventory path, the plugin folder
(`${CLAUDE_PLUGIN_ROOT}`) and the language of the user's request:

| Agent | Checks | Modes |
|-------|--------|-------|
| `app-safety:access-reviewer` | S01, S02, S08, S09, S14, S15, S17, S18 | (none), `all` |
| `app-safety:money-input-reviewer` | S04, S05, S06, S07, S10, S19, S21 | (none), `all` |
| `app-safety:secrets-injection-reviewer` | S03, S11, S12, S13, S16, S20, S22, S23 | (none), `all` |
| `app-safety:legal-reviewer` | L01, L02, L03, L04, L05, L06, L07 | `legal`, `all` |

**Otherwise** (small project, or no subagent tool), review the checks
yourself, following the protocol and each check file.

## 3. Check the findings

Before writing the report, make sure that:

- there is exactly one finding per check of the mode (23, 7 or 30), in id order,
  security first, each with a valid status;
- every `exposed` and `protected` finding has a real `file` and `line` (open the
  file to confirm the line when in doubt); without proof, change it to `unknown`;
- every `unknown` has `missing` and `how_to_check`;
- severities come from the check files (`severity`, `severity_rule`);
- no full secret appears anywhere (masked as `abcd****`);
- no finding explains how to attack; only impact and fix;
- every exposed legal finding names its source and article, says "recommends" for
  the ANPD guide, and no text threatens with lawsuits or fines.

## 4. Save the report

Read `${CLAUDE_PLUGIN_ROOT}/references/report-template.md`. With the Write tool,
save both files in `<ROOT>/.safety/`, named with today's date
(`YYYY-MM-DD-safety.json` and `YYYY-MM-DD-safety.md`, or `YYYY-MM-DD-legal.*` in
the `legal` mode; add `-2`, `-3` when the name exists):

- the JSON report, exactly in the template's format;
- the Markdown report, in the language of the user's request, in the template's
  order: exposed by severity, then could not tell, then the table of protected
  and not applicable, then the fixed footer. In the `all` mode, security and
  legal are two separate parts.

## 5. Answer in the chat

Short and in the user's language:

1. The inventory line and the result counts (per group in the `all` mode).
2. Each exposed finding in one line: severity, popular name (or the generic name for a variation), `file:line`, the risk in a few words.
3. The path of the Markdown report.
4. The warnings that matter (history ceiling reached, no Git, generic mode).
5. If `git.isRepo` is true and `git.ignored[".safety/"]` is false: explain that the
   report is a map of the app's weak points and should not be committed, and ask
   whether you may add `.safety/` to `.gitignore`. **Edit `.gitignore` only after
   the user says yes**, adding one line at the end, and change nothing else.
6. In the `legal` and `all` modes: one sentence saying that this is not legal advice.
7. In the security-only mode, when the project has pages for visitors: one
   sentence saying that `/app-safety:safety legal` checks LGPD and
   consumer-law points for Brazil.
8. Offer to apply the fixes one at a time, starting with the critical ones, and
   say that nothing changes before the user approves each one.

## 6. Fix with permission

Only when the user asks for it, in this conversation or later with a report in
`.safety/`. The review never starts this step by itself.

1. **Choose:** follow the user's choice. Without one, go by severity, and list
   the order in one line. Fix only `exposed` findings; for `unknown`, first ask for
   the missing information.
2. **Check again:** open the cited file. When the code changed since the report and
   the flaw is gone, say so and go to the next one.
3. **Show, then wait:** for **one** flaw, show the change as a `diff` block with
   every file it touches, and one sentence on what the user may notice
   (a new variable, a migration, sessions that end). Ask whether to apply it and
   stop. Nothing is edited before a clear yes to **this** diff. "Fix everything"
   sets the list, not the approval: each flaw still shows its diff.
4. **Apply** exactly the diff that was shown. When the code needs something
   different, show the new diff and ask again.
5. **Confirm:** read the changed lines, apply the "Protected when" section of the
   check file, and say what was not tested. Run the project's tests only when the
   user agrees.
6. Go to the next flaw, or stop when the user wants.

Limits: keep the change small, with no refactoring around it. Never commit,
push, deploy, install a package or run a migration: say what is left for the
user to do. A leaked key must be replaced by the user in the provider's
dashboard, before the code changes. Do not edit the report; suggest a new review
at the end.
