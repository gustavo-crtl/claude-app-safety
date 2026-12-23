---
id: S17
group: security
name_pt: A API devolve demais
name_en: The API returns too much
technical_pt: Exposição excessiva de dados
technical_en: Excessive data exposure
severity: high
severity_rule: critical when the response has password hashes, tokens or documents of other people
stacks: [all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- `responses.wide[]`: queries that read every column (`select("*")`,
  `SELECT *`, a joined table with `(*)`, `findMany` without `select`) and
  handlers that return the whole object (`res.json(user)`, `return user`).
- The columns of those tables in `database.schema.tables[]` or in the models:
  password hash, tokens, reset codes, e-mail, phone, address, documents,
  internal notes, cost, role.
- FastAPI and Django REST: a route that returns a model without
  `response_model` or with a serializer that uses every field.
- Next.js: a server component that passes a whole row to a `"use client"`
  component. The browser receives every field, even those not shown.

## Exposed when

A response (or the props of a client component) carries a field that its reader
should not have, even if the screen does not show it:
- a password hash, token, secret or reset code, even of the person's own account; or
- e-mail, phone, address or document of **other** people; or
- internal fields of the business (cost, margin, internal notes) to customers.

Name the fields. Cite the line that builds the response or reads the columns.

## Protected when

The responses pick their fields (`select("id, name")`, `response_model`, a DTO,
a serializer with a field list), or the whole object has nothing sensitive in
its schema. `select("*")` on a public catalog with only public columns is fine.

## Could not tell when

The code returns every column of a table whose schema is not in the repository.
Say which table to look at.

## Not applicable when

The app has no API and no server data that reaches the browser.

## Standard fix

- List the fields in the query and in the response, and never return the
  database object.
- FastAPI: `response_model=UserOut`, with only the public fields.
- Keep secrets out of the table that the app reads all the time, or exclude them
  by default in the ORM.
- Remove hashes and tokens from logs too, if the same object is logged.

## Do not confuse with

- S02 (the record belongs to someone else): in S17 the person may open the
  record, but it brings fields it should not.
- S01: an admin list that anyone opens is S01, not S17.
- S14 (the table itself is open).
