---
id: S18
group: security
name_pt: Rota escondida sem senha
name_en: A hidden route with no lock
technical_pt: Rota interna sem controle de acesso (cron, debug, seed)
technical_en: Unprotected internal route (cron, debug, seed)
severity: high
severity_rule: critical when it deletes or changes data, or shows environment variables
stacks: [all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- `routes[]` with the tag `internal`: cron, debug, test, seed, setup,
  migrate, reset-db, revalidate, metrics, worker. Also look for jobs and tasks
  that only the system should call.
- `routes[]` with the kind `action` (Server Actions): every function of a `"use server"` file is a
  public address, even when no screen calls it. Read the ones that change data.
- `cron[]`: paths scheduled in `vercel.json`.
- Supabase functions callable by `anon` or `authenticated` that do maintenance.
- For each: `authSignals`, `roleSignals`, a comparison with a secret of the
  environment (`CRON_SECRET`), or a condition that turns the route off in production.

## Exposed when

A route or Server Action made for the system or for the developer runs for
anyone: no session, no secret and no condition that disables it in production.
This includes the ones that send e-mail, charge, delete, create test data, or
show configuration. Cite the handler line. Not being linked anywhere is not
protection.

A secret compared with a value written in the code, or with a variable that may
be empty (`header === process.env.CRON_SECRET` when it is not set, which passes
for a missing header), is also exposed.

## Protected when

- the handler requires a secret of the environment and refuses when it is not set; or
- it checks session and role before anything else; or
- it answers 404 in production (`process.env.NODE_ENV === "production"`), or the
  file is not part of the deployed app.

Cite the line.

## Could not tell when

The protection may be in the hosting (private network, Cloudflare Access) and
the repository hints at it. Explain where to confirm.

## Not applicable when

There are no internal routes and no Server Actions that change data. A health
check that only answers "ok" is not a problem.

## Standard fix

- Delete debug and seed routes from the app; run them as local scripts.
- Cron: require `Authorization: Bearer <CRON_SECRET>` and refuse when the
  variable is empty.
- Server Actions: check session and permission inside each function.

## Do not confuse with

- S01 (admin screens and actions of people): S18 is about routes made for the
  system or for development. Report each route in only one of the two.
- S06 (payment webhooks) and S02 (an action that trusts the id it receives).
