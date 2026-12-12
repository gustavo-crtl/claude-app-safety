---
id: S14
group: security
name_pt: Abrir teu banco de dados
name_en: Opening your database
technical_pt: Banco de dados exposto (ex.: Supabase com RLS desligado)
technical_en: Exposed database (e.g. Supabase with RLS disabled)
severity: critical
stacks: [supabase, firebase, all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- Supabase: `database.schema.tables[]` with `supabase: true` (the SQL file sits
  under a `supabase/` folder) in schema `public` with `rls: false`, policies with `alwaysTrue` on tables that hold private data (not a public
  catalog), `insert`/`update`/`delete` policies with `using (true)`, public
  buckets (`database.schema.buckets[].public`) holding private files.
- Firebase: `database.firebaseRules[]` with `kind: "open"` or
  `"test-mode-expiry"`.
- Any database connection string in browser code (`secrets.inFiles` with
  `database-url-with-password` and `side: "client"`, or a public env var with a DB URL).
- Tables used in the code (`database.calls[].table`) that are missing from the
  migrations.

## Exposed when

- a `public` table is created without `enable row level security` (anyone with
  the anon key, which is public, can read and write it); or
- a policy allows everyone (`using (true)`) to read private data or to write; or
- Firebase rules allow `read, write: if true` or a test-mode date rule; or
- a database password reaches the browser.
Cite the `create table` line (or the rule line).

## Protected when

Every `public` table with private data has RLS enabled and its policies check
`auth.uid()` (or a role); Firebase rules require `request.auth` and ownership.
Public read on catalog tables (products, posts) is fine: say so. RLS enabled
with no policy at all is also fine: only the service role and `security definer`
functions reach the table.

Plain Postgres (tables with `supabase: false`, reached only through a server
with its own connection string) does not need RLS: the server is the only
client. Do not report missing RLS there; check S02 on the server code instead.

## Could not tell when

Tables used by the code are not in the migrations (created in the dashboard).
Give a read-only check for the person to run in **their own** dashboard:
Supabase SQL editor →
`select tablename, rowsecurity from pg_tables where schemaname = 'public';`
(every `false` is open), and Database → Policies to review each policy.
Firebase: Firestore → Rules tab.

## Not applicable when

No Supabase, Firebase or direct database access from the browser, and the
backend database is not reachable with a public key.

## Standard fix

- `alter table public.<name> enable row level security;` on every table, then
  policies by owner: `using (auth.uid() = user_id)`.
- Never `using (true)` on private data; never write policies open to everyone.
- Firebase: replace test-mode rules with rules that check `request.auth.uid`.
- Private files in private buckets with signed URLs.

## Do not confuse with

- S02 (one route trusts the id) and S09 (columns the user can change).
- The anon key in the browser is expected; the problem is the table without rules.
