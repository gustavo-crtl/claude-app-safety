---
id: S03
group: security
name_pt: Chave de API no navegador
name_en: API key in the browser
technical_pt: Segredo exposto no front-end
technical_en: Secret exposed in client-side code
severity: critical
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

- `env.variables[]` with `publicSecretName: true` (a public prefix such as
  `NEXT_PUBLIC_`, `VITE_`, `REACT_APP_`, `PUBLIC_`, `EXPO_PUBLIC_` on a name that
  looks like a secret), and where they are read (`references[].side`).
- `secrets.inFiles[]` with `side` `client` or `both` (a literal key in browser code).
- `secrets.inBuildOutput.findings[]`: a key already inside the built bundle.
- `ai[]` with `side: "client"`: a paid AI API called straight from the browser
  needs a key in the browser.
- Service role keys anywhere in client code (`SERVICE_ROLE`, `sb_secret_`,
  `supabase-service-role-jwt`).

## Exposed when

A secret reaches code that runs in the browser: a public-prefixed secret name
read anywhere (the bundler inlines it), a literal key in a client file, a key
found in build output, or a direct call to a paid API from client code with a
key. Cite the line where it is read or written; mask it.

## Protected when

Secrets are read only in server files (`side: "server"`) and browser code calls
your own server route instead of the paid API. Cite one server-side read.

## Could not tell when

The name is ambiguous (e.g. `NEXT_PUBLIC_MAPS_KEY`: some map keys are meant to
be public and restricted by domain) or the value is not in the repository and
its kind cannot be inferred. Say which dashboard shows the key type and its
restrictions.

## Not applicable when

Never: every app has configuration. If nothing is found, use `protected` with
the evidence that secrets are server-only, or `unknown` when there is no env usage at all.

## Standard fix

1. **Rotate first:** create a new key in the provider's dashboard and delete
   the old one. A key that reached a browser must be treated as leaked.
2. Remove the public prefix (`NEXT_PUBLIC_OPENAI_API_KEY` → `OPENAI_API_KEY`).
3. Move the call to a server route (`app/api/.../route.ts`, an Express route,
   a Supabase Edge Function) and make the browser call that route.
4. Add a limit per user on that route (see S10) so it does not become a free proxy.

## Do not confuse with

- Public by design: Supabase anon key and publishable key, Firebase web config,
  Stripe `pk_` keys, captcha site keys. Their risk is S14, not S03.
- S13 (secret in Git): a key can be both in the repository history and in the browser; report each in its own check.
