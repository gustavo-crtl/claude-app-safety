# app-safety (Claude Code plugin)

> Independent project, not affiliated with or endorsed by Anthropic. Does not replace a professional security audit or a lawyer.

Reads **your own local project** and reports 23 silent security flaws and, when
you ask, 7 privacy and consumer-law gaps for sites that serve people in Brazil.
Each finding has file and line, the risk in plain language and the fix.

## Use

```text
/app-safety:safety            23 security checks in the current folder
/app-safety:safety legal      7 privacy and consumer-law checks (Brazil)
/app-safety:safety all        both groups, 30 checks
/app-safety:safety apps/web   review a subfolder
/app-safety:safety pt         report in Portuguese (en: English)
```

Plugin skills are namespaced: `/safety` alone does not load this skill.

The words can be combined: `/app-safety:safety all apps/web pt`.

The report goes to `.safety/YYYY-MM-DD-safety.md` (`-legal.md` in the `legal`
mode), with a `.json` twin. The
skill offers to add `.safety/` to `.gitignore`, because the report is a map of
your app's weak points.

## How it works

1. `scripts/safety.mjs inventory` (Node 18+, no dependencies, offline) lists the
   evidence: stacks, where each file runs, routes and their guards, database
   calls and RLS, webhooks, AI calls, raw HTML, uploads and storage, login tokens,
   password reset, wide API answers, requests to
   free addresses, error details, SQL built with values, masked secrets, Git history. With `--legal`, it also lists
   trackers, cookie banners, forms, company data, legal pages and billing texts.
2. The skill (or up to four reviewer agents, in projects with more than ~40 code
   files) judges each check from `references/checks/` and must cite
   file and line. Without proof the answer is "Could not tell", never "Exposed".
3. The report lists exposed flaws by severity, then what could not be decided
   from the code (with how to check it yourself), then what is protected.

4. When you ask, it fixes one flaw at a time: it shows the diff, waits for your
   yes, and only then edits. It never commits, installs packages or runs migrations.

## The 23 security checks

| Id | Popular name | Technical name |
|----|--------------|----------------|
| S01 | Typing /admin and getting in | Admin route without access control |
| S02 | Changing the ID in the URL | IDOR |
| S03 | API key in the browser | Secret exposed in client-side code |
| S04 | Changing the price | Trusting client-supplied prices |
| S05 | Buying -1 items | Missing input validation |
| S06 | Faking a paid Pix | Unverified webhook signature |
| S07 | Using a coupon 100 times (also stock and balance) | Race condition |
| S08 | Premium without paying | Broken access control for paid features |
| S09 | Admin at sign-up | Mass assignment |
| S10 | Guessing the code | Brute force without rate limiting |
| S11 | Telling the AI to ignore its instructions (also a search that mixes customers) | Prompt injection |
| S12 | Script in the user's content | XSS |
| S13 | Passwords on GitHub | Secrets in the repository and Git history |
| S14 | Opening your database | Exposed database (e.g. Supabase without RLS) |
| S15 | Everyone's files left open | File storage without access control |
| S16 | A login that never checks the signature | JWT accepted without verification |
| S17 | The API returns too much | Excessive data exposure |
| S18 | A hidden route with no lock | Unprotected internal route (cron, debug, seed) |
| S19 | Uploading anything at all | Unrestricted file upload |
| S20 | Resetting someone else's password | Insecure password reset |
| S21 | A server that opens any link | SSRF |
| S22 | An error that tells everything | Internal details in errors |
| S23 | A search that becomes a command | SQL injection |

## The 7 legal checks (Brazil)

| Id | Popular name | Technical name |
|----|--------------|----------------|
| L01 | Tracking before the visitor agrees | Tracker loaded before consent |
| L02 | Banner with no "reject" | Cookie banner without an equivalent reject option |
| L03 | Box already ticked | Pre-ticked or forced consent |
| L04 | Asking for data you do not need | Excessive collection of personal data |
| L05 | A store that does not say who it is | Missing seller identification |
| L06 | A subscription that renews in silence | Automatic renewal without notice or without a way to cancel |
| L07 | A site with no privacy policy | Missing information about data use |

The rules come from official sources, listed with article or page in
`references/legal-rules.md` and checked on 2026-12-21. A finding says whether the
law asks for it or the ANPD (the Brazilian data protection authority) recommends
it. This is not legal advice.
