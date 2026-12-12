---
id: S09
group: security
name_pt: Admin no cadastro
name_en: Admin at sign-up
technical_pt: Atribuição em massa (mass assignment)
technical_en: Mass assignment
severity: high
severity_rule: critical when the writable fields include a role or admin flag
stacks: [all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- Writes that pass the whole request body: `create(req.body)`,
  `update(body)`, `.insert(body)`, `{ ...req.body }`, `data: req.body`,
  `Object.assign(user, body)`, `Model(**payload.dict())`
  (`database.calls[].passesBody`, and read the handler).
- The table's sensitive columns from `database.schema.tables[].columns`:
  `role`, `is_admin`, `admin`, `plan`, `is_premium`, `credits`, `balance`,
  `verified`, `email_verified`, `owner_id`, `tenant_id`.
- Supabase: an `update` (or `all`) policy on the user's own row with no column
  restriction lets the browser change every column directly, even without a route.
- Sign-up flows that copy metadata into a profile with a role (`raw_user_meta_data`
  used in a trigger to set `role`).

## Exposed when

A sensitive column can be written from the request: the handler saves the body
(or spreads it) into a table that has such a column, or the RLS policy lets a
user update their own row with no column limits and the row holds role/plan/
credits. **Critical** when the column is a role or admin flag. Cite the write
line and put the policy (if any) in `also`.

## Protected when

The handler picks allowed fields explicitly (`{ full_name, phone }`), a schema
strips unknown fields (Zod `.strict()`/`.pick`, Pydantic model without role),
sensitive columns live in a separate table the user cannot write, or
column-level grants / a trigger block them. Cite it.

## Could not tell when

The policies or triggers that might protect the columns are not in the
repository.

## Not applicable when

No route or policy lets users create or edit their own records.

## Standard fix

- Whitelist the fields each form may change; never save the raw body.
- Move role, plan and credits to a table or columns users cannot update
  (Supabase: `revoke update (role, plan) on profiles from authenticated` or a
  `before update` trigger that rejects changes to them).
- Set the role only on the server, never from sign-up metadata.

## Do not confuse with

- S05 (bad values in allowed fields) and S08 (paid features checked in the
  browser).
