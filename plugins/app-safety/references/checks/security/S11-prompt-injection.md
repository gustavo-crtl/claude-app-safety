---
id: S11
group: security
name_pt: Mandar a IA ignorar
name_en: Telling the AI to ignore its instructions
technical_pt: Prompt injection
technical_en: Prompt injection
severity: medium
severity_rule: high when the model has tools that act (send, delete, pay, change data) or sees secrets or other users' data
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

- `ai[]`: files that call models, `side`, `hasTools`.
- What goes into the prompt: user messages, uploaded files, web pages, e-mails,
  database rows from other users, secrets, internal instructions with business
  rules ("never give discounts above 10%").
- What the model's output can do: tools/functions that send e-mail, write to the
  database, call payment APIs, delete things; output rendered as HTML (S12);
  output used as a query or a command.

## Exposed when

Untrusted text (user input or external content) reaches a model **and** at
least one of these holds, with no human confirmation in between:
- the model can call tools that act on real data or money;
- the prompt contains secrets, other users' data or private documents the user
  should not see;
- the output is executed or trusted as a decision (applied discount, approved
  refund, SQL, shell command).
Cite the call line and the tool or data. **High** with acting tools.

## Protected when

The model has no acting tools (or only read-only tools scoped to the current
user), sensitive actions need explicit confirmation, secrets stay out of the
prompt, and the output is treated as text. Cite the call. Say plainly that no
protection against prompt injection is complete.

## Could not tell when

Tools or the system prompt are defined in another service (an assistant id,
an agent platform) not in this repository.

## Not applicable when

`ai[]` is empty.

## Standard fix

- Give the model the fewest tools possible, scoped to the current user.
- Ask the user to confirm before any action with effect (send, pay, delete).
- Keep secrets and other users' data out of the prompt.
- Treat the output as untrusted data: never run it, never render it as raw HTML.

## Do not confuse with

- S03 (the AI provider key in the browser) and S10 (no limit on paid AI calls).
- A chat that only answers questions with no tools and no private data is
  `protected` (note the residual risk), not exposed.
