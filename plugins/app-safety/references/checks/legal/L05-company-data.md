---
id: L05
group: legal
name_pt: Loja sem CNPJ
name_en: A store that does not say who it is
technical_pt: Falta de identificação do fornecedor
technical_en: Missing seller identification
severity: medium
stacks: [all]
sources: [d7962]
reviewer: legal-reviewer
explained_link: null
---

## What to look for

- Whether the site sells to consumers: `legal.sells`, checkout routes, buy
  buttons, prices, links to Hotmart, Kiwify or WhatsApp orders.
- `legal.company[]`: `cnpj`, `legal-name`, `address`, `contact`. Entries with
  `placeholder: true` do not count.
- The footer, the contact page, the about page, the checkout and the locale files.

## Exposed when

The site sells, the visible pages are in the code, and at least one of these is
missing: business name; CNPJ (or CPF, for a person); physical address;
electronic contact. A placeholder such as `00.000.000/0000-00` is missing data.
Cite the footer or the checkout page, and list what is missing.

## Protected when

All four are on a page that is easy to find. The decree asks for a prominent
place, not for the footer. Cite the lines.

## Could not tell when

The footer or the contact page gets its text from a CMS, a database or an
environment variable, or the sale happens on another platform's page.

## Not applicable when

The site does not sell or offer anything to consumers (blog, portfolio,
internal tool, free app).

## Legal basis

- `d7962`, art. 2, I and II: business name and CNPJ or CPF, physical and
  electronic address, in a prominent, easy-to-see place.

## Standard fix

- Put business name, CNPJ, address and e-mail in the footer of every page.
- Working from home? Ask an accountant which address to publish before you
  expose your own.

## Do not confuse with

- L07 (privacy policy): L05 is who sells, L07 is what happens to the data.
- A CNPJ in a demo, a blog post or a form placeholder.
