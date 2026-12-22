# Reviewer protocol

Shared by the four reviewer agents and by the skill when it reviews alone.

## Input

- The absolute path of the project root.
- The absolute path of `.safety/inventory.json`, produced by
  `safety.mjs inventory`. Read it first: it lists stacks, where each file runs,
  routes, database calls and schema, webhooks, AI calls, raw HTML sinks, masked
  secrets and Git findings, all with file and line.
- The check ids you own and the plugin folder, to read
  `references/checks/security/<id>-*.md` or
  `references/checks/legal/<id>-*.md`, `references/stacks.md` and
  `references/writing-rules.md`.

## Method, for each check

1. Read the check file. It says what to look for, and when each status applies.
2. Start from the inventory entries the check names. They are leads, not verdicts.
3. Open the code with Read, and use Grep and Glob to find guards, callers and
   definitions. Follow imports when a guard may live in a helper.
4. Decide the status with the rules below, and fill one finding object
   (`references/report-template.md`).

## Status rules

| Status | Use when | Required proof |
|--------|----------|----------------|
| `exposed` | The vulnerable code is in the repository and the protection is nowhere visible | `file` and `line` of the problem, and in `searched` where you looked for the protection |
| `protected` | A protection exists in the code and covers the case | `file` and `line` of the protection |
| `unknown` | A piece the decision needs is not in the code (dashboard config, another service, a missing migration) | `missing` and `how_to_check` |
| `not_applicable` | The project has no such feature | `searched`: what you looked for |

In the legal checks (L01 to L07), `exposed` means that something the source asks
for is missing or wrong in the code. For something missing, cite the place that
needs it (the form, the checkout, the footer). Read `references/legal-rules.md` first.

- **No proof, no exposed.** Suspicion without a line is `unknown`.
- **Protected covers only what you saw.** One protected route does not protect
  the others: when one place is protected and another is exposed, the check is
  `exposed` (cite the exposed place).
- Lines must be the real line numbers from the file, as shown by Read.
- Paths are relative to the project root, with forward slashes.
- Do not run commands, install anything, open URLs or call the app. Read only.
- Never print a full secret; use the masked value from the inventory.
- Do not write files. Return the findings in your final answer.

## Output

Your final answer is only a JSON array with one finding object per check you
own, in id order, inside a ```json fenced block. No text before or after it.
