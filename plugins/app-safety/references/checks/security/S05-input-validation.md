---
id: S05
group: security
name_pt: Comprar -1 item
name_en: Buying -1 items
name_classic_case: a quantity, price or amount accepted as zero, negative, fractional or huge
name_generic_pt: Aceita qualquer valor
name_generic_en: Accepts any value
technical_pt: Falta de validação de entrada
technical_en: Missing input validation
severity: medium
severity_rule: high when the unvalidated field affects money, credits or stock
stacks: [all]
reviewer: money-input-reviewer
explained_link: null
---

## What to look for

- Request fields used in arithmetic, database writes, file paths or limits:
  `quantity`, `amount`, `credits`, `page`, `limit`, `size`, file names.
- Validation libraries in `packages[].libraries.validation` (Zod, Joi, Yup,
  express-validator, Valibot, Pydantic) and whether the handler actually uses
  them on this input (`schema.parse(body)`, `z.number().int().positive()`,
  Pydantic models with `conint(gt=0)` / `Field(gt=0)`).
- Database constraints in the migrations (`check (quantity > 0)`).

## Exposed when

A numeric or text field from the request reaches a calculation, a write or a
file operation without a type and range check, so zero, negative, fractional or
huge values are accepted. With money (total = price × quantity), stock or
credits, raise severity to **high**. Cite where the value is used.

## Protected when

A schema validates type and bounds before use (cite it), or the database has a
`CHECK` constraint that rejects the bad values (cite the migration line), or
the framework model enforces it (Pydantic `Field(gt=0)`).

## Could not tell when

The only possible protection is a database constraint and the schema is not in
the repository.

## Not applicable when

The app has no server-side input that feeds calculations or writes (static site).

## Standard fix

- Validate every request body on the server with a schema: integer, minimum 1,
  sensible maximum; reject unknown fields.
- Add a database constraint as a second barrier (`check (quantity > 0)`).
- Browser validation (`min="1"` on an input) is for convenience only.

## Do not confuse with

- S04 (trusting the price) and S09 (extra fields like `role` in the body).
- SQL built by string concatenation is injection, reported here when found in
  `database.calls[].interpolated` (mention it in `also`), not a separate check in v0.1.
