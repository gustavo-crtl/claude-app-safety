---
id: S20
group: security
name_pt: Redefinir a senha de outra pessoa
name_en: Resetting someone else's password
technical_pt: Recuperação de senha insegura
technical_en: Insecure password reset
severity: critical
severity_rule: high when the only gap is a token that never expires or works more than once
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

`passwordReset[]`: files that create or use a reset link or code, with these
`signals`: `weakRandom` (`Math.random`, `Date.now`, a hash of the e-mail),
`strongRandom`, `expiry`, `singleUse`, `hostHeader` (address of the link taken
from the request) and `provider` (Supabase Auth, Firebase Auth, Clerk, Auth0).
Read both halves: the route that asks for the reset and the one that saves the
new password.

## Exposed when

The app has its own password reset and one of these is true:
- the new password is saved from an e-mail or id in the request, with no token; or
- the token can be predicted (time, `Math.random`, a short code with no limit of
  attempts, a hash of known data); or
- the link's domain comes from a header of the request (`Host`,
  `X-Forwarded-Host`, `Origin`); or
- the token has no expiry, or still works after it is used; or
- the response brings the token or the link.

Cite the line of the worst gap and put the others in `also`.

## Protected when

- the provider handles it (`resetPasswordForEmail`, `sendPasswordResetEmail`).
  The redirect address passed to Supabase is checked against the list of allowed
  URLs of the project, so it is fine to build it from `window.location.origin`; or
- the token comes from a secure generator, is stored as a hash, expires (one hour
  or less), works once, and the link uses a fixed address of the configuration.

Cite the lines.

## Could not tell when

Half of the flow is missing from the repository (for example, only the request
exists). Say which half.

## Not applicable when

The app has no passwords, or has no password reset.

## Standard fix

- Prefer the reset of your login provider.
- Own flow: `crypto.randomBytes(32)` or `secrets.token_urlsafe(32)`, store only
  the hash, expire in up to one hour, delete after use.
- Build the link from a variable such as `APP_URL`, never from the request.
- Answer the same thing whether the e-mail exists or not, and sign out the other
  sessions after the change.

## Do not confuse with

- S10 (no limit on attempts at login): a short reset code without a limit is S20.
- S16 (session tokens).
