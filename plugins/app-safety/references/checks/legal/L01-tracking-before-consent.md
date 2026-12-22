---
id: L01
group: legal
name_pt: Pixel antes do aceite
name_en: Tracking before the visitor agrees
technical_pt: Rastreador carregado antes do consentimento
technical_en: Tracker loaded before consent
severity: high
stacks: [all]
sources: [lgpd, anpd-cookies]
reviewer: legal-reviewer
explained_link: null
---

## What to look for

- `legal.trackers[]`: name, `kind` (`ads`, `analytics`, `tag-manager`,
  `cookieless`), line and `consentSignals` in the same file.
- What decides that the tracker loads. Open the file and follow it up: a
  component rendered only after the visitor accepts, an `if` on the saved
  choice, a script with `type="text/plain"` that a consent tool releases, or
  Google Consent Mode with `ad_storage: "denied"` as the default.
- `legal.consent.libraries[]` and `banners[]`: a banner that saves the choice
  but that no tracker reads does not protect anything.

## Exposed when

An `ads` tracker loads on page view with no condition tied to the visitor's
choice. The same goes for Google Analytics when it feeds ads (an `AW-` id in
the same tag, or `allow_google_signals: true`). Cite the line that loads it.

## Protected when

Every `ads` and `analytics` tracker loads only after the visitor accepts (cite
the condition), or the site uses only `cookieless` tools.

## Could not tell when

- Only `analytics` trackers load before the choice. The ANPD accepts audience
  measurement without consent in some cases: aggregated data, no visitor
  profile, no crossing with other trackers. `missing`: how the data is used.
- Only a tag manager loads. Its tags are in its dashboard. `how_to_check`: open
  the container and see which tags fire before consent.
- A consent tool (Cookiebot, OneTrust, AdOpt) is present and blocks scripts from
  its own dashboard.

## Not applicable when

`legal.trackers[]` is empty and a Grep for external `<script src>` finds no
tracker.

## Legal basis

- `lgpd`, art. 7: every use of personal data needs a legal basis.
- `anpd-cookies`, p. 24: when audience measurement can rely on legitimate interest.
- `anpd-cookies`, p. 25: for advertising, consent is the more suitable basis.

## Standard fix

- Load ad pixels only after the visitor accepts, reading the saved choice.
- With Google tags, set Consent Mode to `denied` by default and update it on accept.
- If you only need visit counts, a cookieless tool removes most of the problem.

## Do not confuse with

- L02 (the banner's buttons): L01 is about when the tracker loads.
- A domain in a CSP, a `preconnect` or a commented script loads nothing.
