# claude-app-safety

> **Independent project, not affiliated with or endorsed by Anthropic.** This tool does not replace a professional security audit. It only reads your local code and may miss issues.

Silent flaws that put AI-built apps at risk, and how to fix them.

`app-safety` is a Claude Code plugin that reads **your own local project** and checks 14 security flaws that do not show up in normal use: an API key in the browser, an open database, a payment webhook anyone can fake, a price the customer can change, and more. Each finding comes with the file and line, the risk in plain language, and the fix.

![app-safety reviewing the vite-firebase example: 5 exposed flaws, 2 critical](docs/demo.gif)

*`/app-safety:safety` on the `vite-firebase` example. The wait is sped up 6x; the real run took about 1.5 minutes.*

**Status: in development (v0.1).** The skill, the 14 checks, the three reviewer agents and the inventory script work; all five examples pass the answer key in three headless runs each (see the table below).

## Install

```text
/plugin marketplace add gustavo-crtl/claude-app-safety
/plugin install app-safety@claude-app-safety
```

Then, inside your project:

```text
/app-safety:safety
```

Plugin skills are namespaced: typing `/safety` alone does not load this skill.
The report is saved to `.safety/YYYY-MM-DD-safety.md`; the skill asks before
adding `.safety/` to your `.gitignore`. Requires Node 18 or newer.

## Supported stacks

Next.js, React (Vite or Create React App), Express, Supabase, Firebase, Astro and Python (FastAPI). Monorepos get one entry per package. Other stacks fall back to a generic mode.

## What the inventory script does

```bash
node plugins/app-safety/scripts/safety.mjs inventory --root path/to/your/app --out path/to/your/app/.safety/inventory.json
```

It collects evidence with file and line; it never decides whether a flaw is real:

- **Stack and files:** stacks per package, and where each file runs (server, browser, both, database, build).
- **Routes:** API routes, pages, Server Actions and cloud functions, with middleware coverage and the auth or role checks found in each handler file.
- **Database:** Supabase, Prisma, Drizzle, Mongoose, SQL and SQLAlchemy calls; tables, RLS and policies from SQL migrations; open Firebase rules.
- **Payments, AI and HTML:** payment webhooks and their signature checks, calls to AI models (and whether they get tools), raw HTML sinks.
- **Secrets:** key patterns in your files and in build output, always masked; environment variable names.
- **Git:** tracked `.env` files, `.gitignore` coverage and a scan of the history, with a ceiling (2,000 commits and 200 MB by default, `--max-commits` and `--max-git-mb`). When the ceiling is reached, the output says so.

Rules it follows:

- Read-only and offline: no network, no install, never runs your app.
- Never opens real `.env` files; only lists them. Variable names come from your code and from `.env.example`.
- Needs Node 18 or newer and nothing else.

## Development

```bash
npm test   # node:test, no dependencies
```

`examples/` holds apps with flaws **on purpose**, each with an `expected.json` answer key. Never deploy them.

| Example | Stack | What it tests |
|---|---|---|
| `nextjs-supabase-shop` | Next.js + Supabase + Stripe | 14 planted flaws |
| `express-api` | Express + Postgres | API routes, IDOR, webhooks, rate limit |
| `vite-firebase` | React (Vite) + Firebase | keys in the bundle, Firestore rules, client-side AI |
| `fastapi-app` | FastAPI + SQLAlchemy | Python routes, mass assignment, password storage |
| `clean-app` | Next.js + Supabase, 44 code files | no flaws: false positives and the reviewer subagents |

To measure the skill on an example, copy it to a folder outside this repository
(without `expected.json` and `README.md`), run `/app-safety:safety` there, then:

```bash
node tests/eval/compare.mjs <copy>/.safety/YYYY-MM-DD-safety.json examples/<name>/expected.json
```

## Part of a series

Three Claude Code plugins for people building with AI, one for each moment:

| Moment | Plugin | Question |
|---|---|---|
| Before you start | [claude-site-builder](https://github.com/gustavo-crtl/claude-site-builder) | What should I use for each part, and what does it cost? |
| While you build | [claude-dev-explained](https://github.com/gustavo-crtl/claude-dev-explained) | What is this thing the AI created in my project? |
| Before you launch | claude-app-safety (this one) | Is there a gap that will get me in trouble? |

## Português

Plugin do Claude Code que lê o código do **seu próprio** projeto e aponta 14 falhas silenciosas de segurança, com arquivo, linha, risco em português simples e a correção. Em desenvolvimento (v0.1): a skill, as 14 verificações, os três agentes revisores e o script de inventário funcionam, e os cinco exemplos (Next.js + Supabase, Express, Vite + Firebase, FastAPI e um app sem falhas) passam no gabarito.

Projeto independente, sem vínculo com a Anthropic. Não substitui uma auditoria de segurança profissional. Só lê o seu código local e pode deixar passar falhas.

### Parte de uma série

Três plugins do Claude Code para quem cria com IA, um para cada momento:

| Momento | Plugin | Pergunta |
|---|---|---|
| Antes de começar | [claude-site-builder](https://github.com/gustavo-crtl/claude-site-builder) | O que usar em cada parte e quanto custa? |
| Durante | [claude-dev-explained](https://github.com/gustavo-crtl/claude-dev-explained) | O que é isso que a IA criou no meu projeto? |
| Antes de lançar | claude-app-safety (este) | Tem alguma brecha que vai me dar problema? |

## License

MIT
