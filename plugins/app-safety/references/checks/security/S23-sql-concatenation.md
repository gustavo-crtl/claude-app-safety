---
id: S23
group: security
name_pt: A busca que vira comando
name_en: A search that becomes a command
name_classic_case: a search or filter text from the request inside the SQL
name_generic_pt: SQL montado com texto do usuário
name_generic_en: SQL built with the user's text
technical_pt: Injeção de SQL
technical_en: SQL injection
severity: critical
severity_rule: high when the value comes only from people of the team (an admin area with a role check)
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

- `sqlStrings[]`: SQL text built with values inside it. `how` says the way
  (`template`, `concatenation`, `f-string`) and `inserts` lists what goes in.
- `database.calls[]` with `interpolated: true`, and the operations
  `queryRawUnsafe` and `executeRawUnsafe` of Prisma, `sql.raw` of Drizzle,
  `text(f"...")` of SQLAlchemy, `.extra()` and `.raw()` of Django.
- SQL functions in the migrations that build a command with `execute` and
  `||`, or `format` with `%s`.
- Filters built as text for Supabase: `.or(` with a value of the request in it.

## Exposed when

A value that comes from the request (body, query, path, header) or that a user
saved before becomes part of the SQL text. It does not matter if quotes go
around it or if the route asks for login. Column names and the sort direction
count too: they cannot be parameters, so they need a fixed list.

Cite the line where the SQL is built. In `also`, cite the line where it runs, if
it is another one.

## Protected when

- the values go as parameters (`$1`, `?`, `:name`) or through a tag that
  separates them (`sql` and `$queryRaw` followed by a template); or
- the query builder or ORM receives values, never text of SQL; or
- what enters the text is a number of the parameter, a constant of the code or
  an item of a fixed list.

Cite the line of one query with parameters.

## Could not tell when

The SQL is built by a function or package that is not in the repository.

## Not applicable when

The app has no SQL: no database, or a database without SQL (Firestore).

## Standard fix

- Move each value to a parameter: the text of the SQL stays fixed and the
  values go in the list next to it.
- For the column and the direction of a sort, choose from a fixed list in the code.
- In SQL functions, use `format` with `%I` for names and `using` for values.

## Do not confuse with

- S05 (the value itself is invalid) and S11 (the model writes the SQL).
- A tagged template looks like concatenation and is not: check for the tag
  before the backtick.
