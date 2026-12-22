---
id: L02
group: legal
name_pt: Banner sem "recusar"
name_en: Banner with no "reject"
technical_pt: Banner de cookies sem opção de recusa equivalente
technical_en: Cookie banner without an equivalent reject option
severity: medium
stacks: [all]
sources: [lgpd, anpd-cookies]
reviewer: legal-reviewer
explained_link: null
---

## What to look for

- `legal.consent.banners[]` (`accept`, `reject`) and `legal.consent.libraries[]`.
- Whether the site needs a banner: `legal.trackers[]` with `ads`, `analytics` or
  `tag-manager`, or another cookie that the site can work without.
- In the banner: is there a reject button on the first screen? Same component,
  size and color as accept, or a pale link? Does it save the refusal? Are the
  optional categories off by default?

## Exposed when

- The site has `ads` trackers and no banner or consent tool at all; or
- there is a banner for optional cookies, and it has only accept ("Aceito", "Entendi", "OK"); or
- reject exists but is clearly weaker in the code (accept is a filled button and
  reject is a small text link, or it only shows after another click); or
- optional categories start switched on.

Cite the banner line, or the tracker line when there is no banner.

## Protected when

Reject is on the first screen with the same weight as accept, and it saves the
refusal. Cite both buttons.

## Could not tell when

- A consent tool draws the banner from its own dashboard.
- The buttons' look depends on styles that are not in the code.
- There is no banner, and the only tracker is a tag manager or analytics that may
  not need consent (L01).

## Not applicable when

No tracker, or only `cookieless` ones, and no other optional cookie. Login, cart
and payment cookies are necessary and need no choice.

## Legal basis

- `anpd-cookies`, p. 30 and 31: a visible button to reject cookies that are not
  necessary, on the first and second levels.
- `anpd-cookies`, p. 33: avoid a single button, more emphasis only on accept, and
  optional cookies on by default.
- `lgpd`, art. 8, § 5: consent can be withdrawn at any time, free and easily.

This is a recommendation, not a law: write "the ANPD recommends".

## Standard fix

- Put "Reject" next to "Accept", with the same component and size.
- Keep optional categories off until the visitor turns them on.
- Add a link (the footer works) to change the choice later.

## Do not confuse with

- L01: a perfect banner does not help when the pixel has already loaded. Report both.
