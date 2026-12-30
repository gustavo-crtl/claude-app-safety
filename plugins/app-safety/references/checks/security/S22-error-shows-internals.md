---
id: S22
group: security
name_pt: O erro que conta tudo
name_en: An error that tells everything
name_classic_case: a stack trace, a database error or debug mode shown to the visitor
name_generic_pt: Mostra detalhes internos
name_generic_en: Shows internal details
technical_pt: Exposição de detalhes internos em erros
technical_en: Information exposure through error messages
severity: medium
severity_rule: high when debug mode is on in the deployed app, or the answer carries environment variables, a query or a connection address; low for source maps alone
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

- `errorDetails[]`, by `kind`: `stack` (the stack trace), `message` (the raw
  text of the error), `whole-error` (the error object), `debug-mode`
  (`debug=True`) and `source-maps` (source code published with the site).
- The global error handler of the app (`app.use((err, req, res, next) => ...)`,
  `@app.exception_handler`) and the `catch` blocks of the routes.
- Whether a condition limits it to development (`NODE_ENV !== "production"`, a
  variable that is off by default).

## Exposed when

In production, an answer carries the stack trace, the raw error of the database
or of a provider, a file path of the server or the error object; or debug mode
is fixed as on in the code of the deployed app. Cite the line that answers, or
the line that turns debug on.

Source maps published on purpose (`productionBrowserSourceMaps: true`,
`sourcemap: true`) are exposed with **low** severity when they are the only problem,
unless the repository says that the code is public. When there is a worse
problem, list them in `also`.

## Protected when

Answers use a fixed text (or a code) and the details go only to the log; or the
framework hides them by default in production and the code does not undo it; or
the detailed answer is behind a condition that is off in production. Cite the
line of one of these answers.

Text written by the app itself is fine: a validation message, "Out of stock",
the field that failed in a schema.

## Could not tell when

Debug mode depends on a variable whose production value is not in the
repository, and the default in the code is on.

## Not applicable when

The app has no server code of its own.

## Standard fix

- Answer with a short fixed text and, if useful, an error id. Send the real
  error to the log.
- Turn debug off by default and on only through a variable of the development
  machine.
- Use one global error handler, so that no route needs to remember this.
- Leave source maps off in production, or send them only to the error service.

## Do not confuse with

- S17 (data of people in a normal answer) and S18 (a debug route): S22 is about
  what comes out when something fails.
- S13 and S03 (secrets in the repository or in the browser).
- Whether a login error says "wrong password" or "no such user" is not this flaw.
