# app-safety (Claude Code plugin)

> Independent project, not affiliated with or endorsed by Anthropic. Does not replace a professional security audit.

Reads **your own local project** and reports 14 silent security flaws, each with
file and line, the risk in plain language and the fix.

## Use

```text
/app-safety:safety            review the current folder
/app-safety:safety apps/web   review a subfolder
/app-safety:safety pt         report in Portuguese (en: English)
```

Plugin skills are namespaced: `/safety` alone does not load this skill.

The report goes to `.safety/YYYY-MM-DD-safety.md` (and a `.json` twin). The
skill offers to add `.safety/` to `.gitignore`, because the report is a map of
your app's weak points.

## How it works

1. `scripts/safety.mjs inventory` (Node 18+, no dependencies, offline) lists the
   evidence: stacks, where each file runs, routes and their guards, database
   calls and RLS, webhooks, AI calls, raw HTML, masked secrets, Git history.
2. The skill (or three reviewer agents, in projects with more than ~40 code
   files) judges each check from `references/checks/security/` and must cite
   file and line. Without proof the answer is "Could not tell", never "Exposed".
3. The report lists exposed flaws by severity, then what could not be decided
   from the code (with how to check it yourself), then what is protected.

## The 14 checks

| Id | Popular name | Technical name |
|----|--------------|----------------|
| S01 | Typing /admin and getting in | Admin route without access control |
| S02 | Changing the ID in the URL | IDOR |
| S03 | API key in the browser | Secret exposed in client-side code |
| S04 | Changing the price | Trusting client-supplied prices |
| S05 | Buying -1 items | Missing input validation |
| S06 | Faking a paid Pix | Unverified webhook signature |
| S07 | Using a coupon 100 times | Race condition |
| S08 | Premium without paying | Broken access control for paid features |
| S09 | Admin at sign-up | Mass assignment |
| S10 | Guessing the code | Brute force without rate limiting |
| S11 | Telling the AI to ignore its instructions | Prompt injection |
| S12 | Script in the user's content | XSS |
| S13 | Passwords on GitHub | Secrets in the repository and Git history |
| S14 | Opening your database | Exposed database (e.g. Supabase without RLS) |
