---
id: S16
group: security
name_pt: Login que não confere a assinatura
name_en: A login that never checks the signature
technical_pt: Token (JWT) aceito sem verificação
technical_en: JWT accepted without verification
severity: critical
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

- `tokens.decodes[]`: calls that read a token without checking it
  (`jwt.decode` in Node, `jwtDecode`, `decodeJwt`, `get_unverified_claims`,
  `verify_signature: False`, reading the payload with `atob` or `base64`).
- `tokens.verifies[]`: calls that check it. In Python, `jwt.decode(token, key,
  algorithms=[...])` **does** verify; in Node, `jwt.decode(token)` does not.
- `tokens.defaultSecrets[]`: a signing secret with a value written in the code,
  such as `process.env.JWT_SECRET || "..."` or `os.getenv("JWT_SECRET", "...")`.
- `tokens.serverGetSession[]` (Supabase): `getSession()` on the server reads the cookie without checking it
  with the auth server; `getUser()` and `getClaims()` check it.
- Sessions made by hand: a cookie with the user id or role and no signature.

## Exposed when

The **server** decides who the person is, or what they may do, from a token or
cookie it did not verify:
- the payload is decoded without verification and its id, e-mail or role is used; or
- verification exists but accepts any algorithm, `none`, or ignores the result; or
- the signing secret has a fallback written in the code, so the app still starts
  when the variable is missing and signs with a value anyone can read; or
- a plain cookie or header (`user_id`, `role`) is trusted as identity.

Cite the line that decodes, or the line with the fallback. In `also`, cite where
the unverified value is used.

## Protected when

The server verifies the signature with a secret that comes only from the
environment, or with the provider's public keys, and fixes the algorithm; or it
asks the provider (`auth.getUser()`, `verifyIdToken`). Cite the verification
line. Decoding in the browser only to show a name or an expiry date is fine.

## Could not tell when

Verification happens in a gateway, proxy or package that is not in the
repository. Say which line of its configuration to look at.

## Not applicable when

The app has no login, or a provider's library handles the whole session and the
code never touches tokens.

## Standard fix

- Replace decode with verify: `jwt.verify(token, secret, { algorithms: ["HS256"] })`,
  `jwtVerify` from `jose`, or the provider's own check.
- Stop the app when the secret is missing; never write a default value. If the
  default was ever used in production, create a new secret (this signs everyone out).
- Supabase on the server: use `getUser()` or `getClaims()` for decisions.
- Give tokens an expiry.

## Do not confuse with

- S13 (a real secret committed to Git): the fallback in the code is S16.
- S01 (the check does not exist): in S16 it exists, but trusts anything.
- S20 (tokens of the password reset).
