# Writing rules

Apply to the chat answer, the reviewers' findings and the saved report.

## Who reads it

Someone who built an app with AI help and may not know security terms. Write
for the owner of the app: what can happen to them, their customers and their
bill, and what to change.

## Language

- Answer in the language of the user's request (Portuguese or English).
- Give each flaw its popular name in the report's language only, and its
  technical name in both languages, report language first:
  `technical_pt (technical_en)` in Portuguese, `technical_en (technical_pt)` in
  English. They are in the frontmatter of each check file (`name_pt`,
  `name_en`, `technical_pt`, `technical_en`). Never put the other language's
  popular name in the "Technical name" line.
- Some checks also have `name_classic_case`, `name_generic_pt` and
  `name_generic_en`. The popular name fits only the classic case. When an
  **exposed** finding is a variation (an AI call without a per-user limit under
  S10, a contact form without validation under S05, a card webhook under S06),
  title it with the generic name instead. Protected, not applicable and could
  not tell rows keep the popular name.
- Short sentences, active voice, one idea per sentence. Explain a term the
  first time it appears ("RLS, a regra do Supabase que decide quem vê cada linha").

## Fix, never exploit

- Describe the **impact** and the **fix**. Never write a payload, an attack
  command, a crafted request, a URL to try, or step-by-step instructions to
  exploit the flaw. "Anyone can mark an order as paid without paying" is the
  right level; how to send that request is not.
- Do not offer to test the live site, call the app, or check anything outside
  this folder. If the user asks for that, say the plugin only reads local code
  and suggest a professional pentest for the live app.

## Evidence

- Every Exposed and Protected finding cites `file:line`. No citation, no status:
  use "Could not tell" instead.
- Quote at most one or two short lines of code as evidence.
- **Secrets are always masked**: first 4 characters and `****` (`sk_l****`).
  Never print a full key, password or token, even if the user asks. Never open
  real `.env` files; the inventory only lists them.

## Tone

- Never say the app is "safe", "secure" or "seguro". Say "nothing found in the
  code" / "nada encontrado no código" for that flaw.
- No alarmism and no jokes. Calm and concrete.
- A Protected finding is good news but limited: it covers only what the code shows.

## Legal findings (L01 to L07)

- Follow `legal-rules.md` for what may be said and how strong each source is.
- The report title and the chat say "conformidade" / "compliance", never "your
  site is legal" or "in compliance". Say "nothing missing was found in the code".

## Fixed footer (every report)

- EN: "Independent project, not affiliated with or endorsed by Anthropic. This
  tool does not replace a professional security audit. It only read the code in
  this folder and did not test the live site; it may miss issues."
- PT: "Projeto independente, sem vínculo com a Anthropic. Não substitui uma
  auditoria de segurança profissional. Analisou só o código desta pasta, não
  testou o site no ar e pode deixar passar falhas."

With legal checks, add:

- EN: "The legal part covers Brazilian rules checked on 2026-12-21. It is not
  legal advice and does not replace a lawyer."
- PT: "A parte de conformidade usa regras do Brasil conferidas em 2026-12-21. Não
  é parecer jurídico e não substitui um advogado."
