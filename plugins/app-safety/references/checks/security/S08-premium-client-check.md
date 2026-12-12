---
id: S08
group: security
name_pt: Premium sem pagar
name_en: Premium without paying
technical_pt: Controle de acesso quebrado no servidor
technical_en: Broken access control for paid features
severity: high
stacks: [all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- Where the plan is decided: fields like `plan`, `is_premium`, `isPro`,
  `subscription`, `tier`, `credits`; reads from `localStorage`,
  `sessionStorage`, cookies set by the browser, query strings.
- Routes tagged `money` or pages named premium/pro/members, and the server
  routes or Server Actions that deliver paid content or paid actions (AI
  generations, downloads, exports).
- Who can change the plan: `database.schema` policies on the profiles/users
  table (an update policy on the user's own row without column limits lets the
  user change `plan`), and routes that update the plan.

## Exposed when

- the plan is checked only in browser code (`side: "client"`) and the paid
  content or action is still delivered without a server check (content shipped
  in the bundle, an API that does not check the plan); or
- the plan comes from `localStorage` / a client cookie / the request body; or
- the user can update their own `plan` / `is_premium` / `credits` column
  (RLS update policy with no column restriction, or a profile route that saves
  the whole body; cite it and cross-reference S09).
Cite the client-side check or the server route that skips the check.

## Protected when

Every paid route or action checks the subscription on the server (database
row written only by the verified webhook, or the gateway API), and the plan
column cannot be changed by the user. Cite the server check.

## Could not tell when

Plan checks live in another service (a separate API, Clerk/Auth0 metadata, a
gateway customer portal) not in this repository.

## Not applicable when

The app has no paid tier, credits or members-only content.

## Standard fix

- Check the plan on the server in every paid route and Server Action.
- Only the verified payment webhook (S06) may change the plan; block users from
  updating that column (separate table, column-level grants or a trigger).
- Do not ship paid content inside the browser bundle; fetch it from a route that checks the plan.

## Do not confuse with

- S01 (admin power over others) and S09 (extra fields in profile updates). When
  the same column update causes both S08 and S09, report the column in S09 and
  the client-only check in S08, each with its own line.
