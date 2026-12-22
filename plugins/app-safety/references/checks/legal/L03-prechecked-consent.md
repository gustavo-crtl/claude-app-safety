---
id: L03
group: legal
name_pt: Caixinha já marcada
name_en: Box already ticked
technical_pt: Consentimento pré-marcado ou forçado
technical_en: Pre-ticked or forced consent
severity: medium
severity_rule: high when the consent covers sensitive data (health, religion, origin) or sharing with other companies
stacks: [all]
sources: [lgpd, anpd-cookies]
reviewer: legal-reviewer
explained_link: null
---

## What to look for

- `legal.forms[].checkboxes[]`: `preCheckedLine` (the tag or the state that
  starts as true), `purposes`, `required` and `text`.
- Sign-up, checkout, contact and newsletter forms with no checkbox: does the
  code add the person to a marketing list anyway? Look for calls to mailing
  tools (Mailchimp, Brevo, RD Station, Resend audiences) in the handler.
- Default values on the server or in the database (`marketing_opt_in default true`).

## Exposed when

- A box that gives consent to marketing, sharing or optional cookies starts
  ticked; or
- the form cannot be sent without accepting marketing; or
- one single box mixes the terms with marketing; or
- the person goes to a marketing list and the form never says so.

Cite the line where it starts as true, or the line that adds the person.

## Protected when

The marketing box starts empty, is optional and is separate from the terms. Cite it.

## Could not tell when

The form is embedded from another service, or the default comes from a
database that is not in the repository.

## Not applicable when

No form asks for consent and nothing sends marketing.

## Legal basis

- `lgpd`, art. 5, XII: consent is free, informed and unambiguous.
- `lgpd`, art. 8, §§ 2, 4 and 5: you must prove it, generic consent is void, and
  the person can withdraw it.
- `anpd-cookies`, p. 19: pre-selected options and silent consent do not fit the LGPD.

## Standard fix

- Start the box empty, and let the form go through without it.
- Use one box per purpose, with a sentence that says what the person will get.
- Save when and to what the person agreed, and put an unsubscribe link in every message.

## Do not confuse with

- "I read the terms" as a required box: accepting a contract is not marketing consent.
- A ticked box that is not consent ("remember me", "same address for delivery").
- "Remember my choice" switches in settings that only show what the person saved.
