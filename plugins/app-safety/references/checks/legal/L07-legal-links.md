---
id: L07
group: legal
name_pt: Site sem política de privacidade
name_en: A site with no privacy policy
technical_pt: Falta de informação sobre o uso dos dados
technical_en: Missing information about data use
severity: high
severity_rule: medium when the only personal data is an e-mail or a contact message
stacks: [all]
sources: [lgpd, anpd-cookies, d7962]
reviewer: legal-reviewer
explained_link: null
---

## What to look for

- Whether the site collects personal data: `legal.forms[]` with e-mail, name,
  phone, address or a sensitive field; sign-up by an auth provider; trackers.
- `legal.pages[]` and `legal.links[]` with `kind: privacy`. A link to a page
  that does not exist is not a policy: check that the target is a page, a route
  or an external address.
- Whether people can reach it: footer, sign-up form, cookie banner.
- The policy text, when it is in the code: purposes, how long, who is
  responsible, contact, who gets the data, and the person's rights.

## Exposed when

The site collects personal data, and there is no privacy policy, or nothing
links to it, or the link goes nowhere, or the page is empty or sample text.
Cite the form that collects the data, or the broken link.

## Protected when

A policy exists and a page that collects data, or the footer, links to it. Cite
the link and the page. If the text misses a topic from art. 9, say which one in
`evidence`; do not judge the quality of the legal text.

## Could not tell when

The policy is on another site or in a CMS, or the footer is not in the code.

## Not applicable when

No form, no sign-up and no tracker.

## Legal basis

- `lgpd`, art. 9: clear and easy access to purpose, duration, who is
  responsible, contact, sharing and rights.
- `anpd-cookies`, p. 28 and 29: the cookie policy can be its own page, a section
  of the privacy policy, or part of the banner.
- `d7962`, art. 4, IV: who sells must give the contract in a form the customer
  can keep.

## Standard fix

- Create `/privacidade` with the topics from art. 9 and link it in the footer
  and next to every form.
- With trackers, add a cookie section with what each one does.
- Have a lawyer review the text if you handle sensitive data.

## Do not confuse with

- **Missing terms of use is not `exposed`.** None of these sources asks for a page
  with that name. For a site that sells, mention it in `fix` as a suggestion.
- A missing separate cookie policy, when the privacy policy covers cookies.
- A blog post about privacy is not a policy.
