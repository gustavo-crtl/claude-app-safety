---
id: S13
group: security
name_pt: Senhas no GitHub
name_en: Passwords on GitHub
name_classic_case: a password or credential pushed to a GitHub repository
name_generic_pt: Segredos no Git
name_generic_en: Secrets in Git
technical_pt: Segredos no repositório e no histórico do Git
technical_en: Secrets in the repository and Git history
severity: critical
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

- `git.trackedEnvFiles`: real `.env` files tracked by Git.
- `git.history.findings` and `git.history.envFilesInHistory`: keys and `.env`
  files in any commit, even deleted later.
- `secrets.inFiles[]` in tracked files (excluding `lowConfidence` hits you
  judge to be test data or placeholders).
- `git.ignored[".env"]` and `git.ignored[".env.local"]`.
- `git.isRepo`, `git.shallow`, `git.history.truncated`.

## Exposed when

A secret (not public by design) is in a tracked file or in any commit, or a
real `.env` file is tracked or appears in history. Deleting the file later does
not remove it from history. Cite file and line (or commit and file) with the
value masked. Ignore findings marked `lowConfidence` only when the value is
clearly a placeholder or test fixture; say so in `evidence`.

## Protected when

No secret in tracked files or history, `.env` files are ignored, and the
history scan was complete (`truncated: false`). Cite the `.gitignore` coverage
in `evidence`. If `.env.local` is not ignored, keep `protected` but add it to
`fix` as a precaution.

## Could not tell when

The folder is not a Git repository, the clone is shallow, Git is not installed,
or the history scan hit its ceiling (`truncated: true`): say how many commits
were read and suggest a full scan (GitHub secret scanning, `gitleaks`).

## Not applicable when

Never.

## Standard fix

1. **Rotate every leaked key first** (new key, delete the old one). Cleaning
   history does not un-leak a key that was pushed.
2. Remove the file from tracking (`git rm --cached .env`) and add `.env*` (with
   `!.env.example`) to `.gitignore`.
3. Clean the history (`git filter-repo` or BFG) and force-push, if the
   repository is or was shared.
4. Turn on GitHub secret scanning and push protection.

## Do not confuse with

- `.env.example` with empty values: not a leak.
- Public-by-design keys (Supabase anon, Stripe `pk_`): not S13.
