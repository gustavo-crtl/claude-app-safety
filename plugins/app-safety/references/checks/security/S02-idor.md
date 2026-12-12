---
id: S02
group: security
name_pt: Trocar o ID na URL
name_en: Changing the ID in the URL
technical_pt: IDOR (referência direta insegura a objeto)
technical_en: IDOR (insecure direct object reference)
severity: high
stacks: [all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- `routes[]` with tag `idInPath`, and handlers that read an id from the query
  or the body (`params.id`, `searchParams.get("id")`, `req.params.id`,
  `req.body.orderId`, path params in FastAPI).
- `database.calls[]` in those files: `filters` (which columns limit the query)
  and `serviceRole` (RLS bypassed). A select/update/delete filtered only by
  `id` with `serviceRole: true` is the typical problem.
- For queries that go through RLS (anon/user client, browser calls), the
  table's policies in `database.schema.tables[].policies`.

## Exposed when

A record that belongs to a user is read, changed or deleted by an id that comes
from the request, and nothing ties it to the current user:
- no filter by owner (`user_id`, `owner_id`, `.eq("user_id", user.id)`,
  `where: { id, userId }`), **and**
- no permission check after loading (`if (order.user_id !== user.id) 403`), **and**
- the query bypasses RLS (service role, admin SDK, ORM with a direct connection),
  or the table's policy does not check `auth.uid()`.

Being logged in is not enough: any customer can still ask for another
customer's id. Cite the query line.

## Protected when

The query filters by owner, or the handler checks ownership before returning,
or the query runs as the user and an RLS policy restricts the table with
`auth.uid()` (cite the policy line in the migration). Firebase: rules compare
`request.auth.uid` with the document owner.

## Could not tell when

The query runs as the user through RLS but the table is not in the migrations
(created in the dashboard), so its policies are unknown. Point to S14's query
to list policies.

## Not applicable when

No route takes an id from the request to load user-owned data (public catalog
pages like `/products/[id]` do not count when the data is public).

## Standard fix

- Always filter by owner on the server: `.eq("id", id).eq("user_id", user.id)`,
  `where: { id, userId: session.user.id }`, `WHERE id = $1 AND user_id = $2`.
- Prefer the user's client so RLS applies; use the service role only when
  needed and then check ownership yourself.
- Switching numeric ids to UUIDs makes guessing harder but does **not** fix it.

## Do not confuse with

- Public resources (products, blog posts) looked up by id: not S02.
- S14 (whole table open to the anon key): S02 is about one route that trusts the id.
