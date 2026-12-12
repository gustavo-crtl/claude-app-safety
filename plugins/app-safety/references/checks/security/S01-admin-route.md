---
id: S01
group: security
name_pt: Digitar /admin e entrar
name_en: Typing /admin and getting in
technical_pt: Rota administrativa sem controle de acesso
technical_en: Admin route without access control
severity: critical
stacks: [all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- `routes[]` with tag `admin` (paths with admin, dashboard, internal, manage,
  backoffice, staff, moderation), plus any route that changes other users'
  data (role, plan, delete user, list all customers) whatever its path.
- For each: `middleware.coverage`, `authSignals`, `roleSignals`,
  `routeMiddlewares` (Express), `dependencies` (FastAPI), and the handler code.
- Admin API routes matter more than admin pages: a page that only renders a
  layout leaks nothing, but the API it calls may.

## Exposed when

The route returns data or performs an action **and** the server checks neither
the session nor the role before doing it:
- no auth signal in the handler, the middleware does not cover the path
  (`coverage: "not-covered"` or `"none"`), and no Express/FastAPI guard; or
- it checks only that someone is logged in, while any signed-up user can log in
  (role check missing on an admin action); or
- the only protection is in the browser (hidden link, client-side redirect,
  `if (!isAdmin) return null` in a `"use client"` file).

Cite the handler line. In `searched`, name the middleware matcher and the
guards you looked for.

## Protected when

A server-side check of session **and** role runs before any data access:
middleware whose matcher covers the path and checks the role, or a check in the
handler / page (`role !== "admin"` → redirect or 403) before the query, or an
Express/FastAPI guard that checks the role. Cite the guard line.

## Could not tell when

The code has no guard but the repository hints at protection outside the code
(Vercel password protection, Cloudflare Access, basic auth in hosting config,
an internal-only deployment). Explain how to confirm in the hosting dashboard.

## Not applicable when

No admin routes or actions exist (`searched`: the tags and paths checked).

## Standard fix

- Check session **and** role on the server in every admin handler, not only in
  middleware; read the role from the database or from verified claims, never
  from the request body or a client cookie set by the browser.
- Next.js: widen the `matcher` to `/api/admin/:path*` too, and keep the check in
  each Route Handler and Server Action (middleware can be skipped by a matcher gap).
- Express: `router.use(requireAdmin)` on the admin router.
- FastAPI: `dependencies=[Depends(require_admin)]` on the admin `APIRouter`.
- Supabase: admin data through RLS policies that check the role, or a server
  route that checks the role before using the service role client.

## Do not confuse with

- S08 (paid features checked only in the browser): S01 is about admin power over
  other users' data; S08 is about features the user should pay for.
- A protected page next to an unprotected API: judge each route on its own.
