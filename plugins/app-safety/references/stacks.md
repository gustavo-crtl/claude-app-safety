# How each stack splits server and browser

The inventory already classifies every file (`files[].side`). Use this page to
understand the classification and to judge the cases it marks `unknown` or `both`.
Files marked `docs` sit in a `docs/` folder that the app does not reach: secrets
in them still count for flaw 13, but they are not app code.

| Stack | Runs on the server | Ships to the browser | Public env prefix | Usual guards |
|-------|--------------------|----------------------|-------------------|--------------|
| Next.js (App Router) | `app/**/route.ts`, `middleware.ts`, files with `"use server"` (Server Actions), Server Components (files in `app/` without `"use client"`) | files with `"use client"` and everything they import | `NEXT_PUBLIC_` | `middleware.ts` + `matcher`, `auth()` / `getUser()` in each handler, Server Action checks |
| Next.js (Pages Router) | `pages/api/**`, `getServerSideProps` | the page components | `NEXT_PUBLIC_` | checks inside each API handler, middleware |
| React + Vite / CRA | nothing (single-page app) | all of `src/` | `VITE_` / `REACT_APP_` | none in the app: protection must live in the backend or the database |
| Express | routes and middlewares | `public/`, rendered `views/` | none | `app.use(auth)`, per-route middleware, `express-rate-limit` |
| Supabase | Edge Functions (`supabase/functions/**`), SQL (RLS, policies, functions) | `supabase.from()` called from browser code | the anon key is public by design | Row Level Security with `auth.uid()` |
| Firebase | Cloud Functions, `firebase-admin` | the `firebase` web SDK | the web config is public by design | Security Rules with `request.auth` |
| Astro | endpoints (`src/pages/**/*.ts`), Actions, the `---` frontmatter in SSR | `<script>` tags and `client:*` islands | `PUBLIC_` | `src/middleware.ts`, checks in endpoints |
| FastAPI | all `.py` | `templates/`, `static/` | none | `Depends(get_current_user)`, `slowapi` |

## Things that change the verdict

- **Public by design:** Supabase anon key, Supabase publishable key, Firebase web
  config, Stripe `pk_` keys. Seeing them in the browser is not flaw 3; the
  protection must come from RLS or Security Rules (flaw 14, and flaw 15 for files).
- **A SPA has no server:** in React/Vite or Firebase web apps, every check in the
  browser is decoration. Only the backend, RLS or Security Rules count.
- **Service role / admin SDK** bypasses RLS and rules. Code that uses it must do
  its own owner and role checks.
- **Middleware is not enough when the matcher misses the path.** Check
  `routes[].middleware.coverage`.
- **Hosting protections** (Vercel password, Cloudflare Access, a VPN) are not in
  the code. When the code has no guard, say "Exposed" only if nothing in the
  repository hints at such a layer; otherwise "Could not tell".

## Monorepos

Each package has its own stacks (`stacks[].root`). A Next.js front end may call
an Express API in another package: follow the call (`fetch("/api/...")` or an
API base URL) to the handler before judging.

## Generic mode

When `summary.generic` is true, no known stack was detected. Search with Grep
for the patterns in each check file, expect more "Could not tell", and say so at
the top of the report.
