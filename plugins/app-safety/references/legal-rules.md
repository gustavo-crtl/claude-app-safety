# Rules for the legal checks (L01 to L07)

Read this before any check in `checks/legal/`. The status rules of
`reviewer-protocol.md` still apply; this page adds what is different when the
question is a law and not a flaw.

## Scope

- The checks cover sites that serve **people in Brazil**. No other country's law
  (GDPR and others) and no state or city law is covered.
- `legal.brazil[]` lists signs of a Brazilian audience. When it is empty, review
  as usual and add this warning to the report: the checks assume that the site
  serves people in Brazil.
- They read code. Text that comes from a database, a CMS or a dashboard is not
  in the code: use `unknown`, never `exposed`.

## Words to use

- This is not legal advice. Never write "illegal", "you will be sued", "you will
  be fined" or an amount. Write what is missing, which rule talks about it, and
  what to change.
- Say how strong each source is:
  - **Law or decree in force:** "the law asks for" / "a lei pede".
  - **ANPD guide:** "the ANPD recommends" / "a ANPD recomenda". It is good
    practice, not law.
  - **Bill:** never a reason for `exposed`. At most one sentence saying it is
    not in force.
- Every `exposed` finding names the source and the article in `evidence` or `fix`.
- `severity` means **risk** here: `high`, `medium` or `low`. Never `critical`.

## Leads that mislead

The inventory matches words, so check the context before using an entry:

- Prices, "MEI" or "CNPJ" in a blog post, a demo, a test or a sample text are
  not the site's own data or offer.
- `legal.sells` shows payment libraries. A site can also sell through a link
  (WhatsApp, Hotmart, Kiwify): look for a buy button. No sale means L05 and L06
  are `not_applicable`.
- An internal tool or an admin area is not an offer to consumers.

## Sources

Checked on 2026-12-21.

| Key | Source | Strength |
|-----|--------|----------|
| `lgpd` | LGPD, Lei 13.709/2018: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm | law |
| `cdc` | Código de Defesa do Consumidor, Lei 8.078/1990: https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm | law |
| `d7962` | Decreto 7.962/2013 (e-commerce): https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm | decree |
| `anpd-cookies` | ANPD cookie guide, October 2022: https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf | guide |

Not used as a basis, but people ask about them:

- **PL 4.734/2024** (automatic renewal): a bill. The Câmara approved it on
  2026-12-08 and it goes to the Senado. Not in force on the date above.
- **Decreto 13.135/2026** (customer service, SAC): only binds services regulated
  by the federal government and digital financial services (art. 1).
