---
id: L04
group: legal
name_pt: Pedir CPF sem precisar
name_en: Asking for data you do not need
technical_pt: Coleta excessiva de dados pessoais
technical_en: Excessive collection of personal data
severity: medium
severity_rule: high for health, religion, origin or children's data
stacks: [all]
sources: [lgpd]
reviewer: legal-reviewer
explained_link: null
---

## What to look for

- `legal.forms[].fields[]` with `sensitive: true` (CPF, RG, birth date, gender,
  belief or origin, health, income), and `required`.
- Where each one goes: follow the submit handler to the route and the database.
  Then Grep for the column or field name to see who reads it.
- Whether the form says why it asks.
- Personal data sent to other companies: third-party `fetch`, analytics events
  with email or phone, AI prompts with customer data.

## Exposed when

- A sensitive field is collected and nothing in the code uses it: it is only
  stored, or not even that. Cite the field, and in `searched` say where you
  looked for its use; or
- email, phone or CPF is sent to an analytics or ads tool. Cite the call.

## Protected when

Every sensitive field has a visible use (CPF sent to the payment gateway or to
the invoice, birth date used in an age check), or the forms ask only for basic
contact data that the feature uses. Cite the use, or the form.

## Could not tell when

The field has a plausible use outside the code (invoices issued by hand, a
legal duty of that business, another system). `how_to_check`: for each field,
write the reason in one sentence; without a reason, remove it.

## Not applicable when

No form and no route collects personal data.

## Legal basis

- `lgpd`, art. 6, I and III: a specific, informed purpose, and only the minimum
  data for it.
- `lgpd`, art. 9, V: tell people who the data is shared with.
- `lgpd`, art. 14, § 1: children's data needs specific consent from a parent or guardian.

## Standard fix

- Remove the field, or make it optional and say why you ask.
- Ask later, when it is needed: CPF at checkout, not at sign-up.
- Do not send personal data in analytics events.

## Do not confuse with

- S05 (validation): L04 asks whether the field should exist.
- CPF at checkout: Brazilian payment methods and invoices often need it.
