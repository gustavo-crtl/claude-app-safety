# claude-app-safety

> **Independent project, not affiliated with or endorsed by Anthropic.** This tool does not replace a professional security audit or a lawyer. It only reads your local code and may miss issues.

Silent flaws that put AI-built apps at risk, and how to fix them.

`app-safety` is a Claude Code plugin that reads **your own local project** and checks 23 security flaws that do not show up in normal use: an API key in the browser, an open database, a payment webhook anyone can fake, a price the customer can change, a login that never checks its token, and more. For sites that serve people in Brazil, it can also check 7 privacy and consumer-law gaps: a tracking pixel that loads before consent, a cookie banner with no "reject", a subscription that renews in silence. Each finding comes with the file and line, the risk in plain language, and the fix.

![app-safety reviewing the vite-firebase example: 6 exposed flaws, 3 critical](docs/demo.gif)

*`/app-safety:safety` on the `vite-firebase` example. Recorded on v0.3. The wait is sped up 10x; the real run took about 2 minutes.*

**Status: in development (v0.4).** The 23 security checks and the 7 legal checks work. In v0.4, each of the six examples passed its answer key in one headless run: every planted flaw found, no false positives. Results can vary between runs, and your code is not one of the examples: read the evidence of each finding.

## Install

```text
/plugin marketplace add gustavo-crtl/claude-app-safety
/plugin install app-safety@claude-app-safety
```

Then, inside your project:

```text
/app-safety:safety          23 security checks
/app-safety:safety legal    7 privacy and consumer-law checks (Brazil)
/app-safety:safety all      both groups
```

Add a folder or a language (`pt`, `en`) when you need: `/app-safety:safety all apps/web pt`.

Plugin skills are namespaced: typing `/safety` alone does not load this skill.
The report is saved to `.safety/YYYY-MM-DD-safety.md` (`-legal.md` in the `legal` mode); the skill asks before
adding `.safety/` to your `.gitignore`. Requires Node 18 or newer.

## Fixing with your permission

After the report, ask for the fixes. The skill takes one flaw at a time, shows the
diff and waits for your yes before it edits. It never commits, installs packages,
runs migrations or replaces a leaked key: it tells you what is left to do.

## The legal checks

| Id | Popular name | Technical name |
|----|--------------|----------------|
| L01 | Tracking before the visitor agrees | Tracker loaded before consent |
| L02 | Banner with no "reject" | Cookie banner without an equivalent reject option |
| L03 | Box already ticked | Pre-ticked or forced consent |
| L04 | Asking for data you do not need | Excessive collection of personal data |
| L05 | A store that does not say who it is | Missing seller identification |
| L06 | A subscription that renews in silence | Automatic renewal without notice or without a way to cancel |
| L07 | A site with no privacy policy | Missing information about data use |

They cover Brazilian rules only: LGPD (data protection), the Consumer Defense Code, Decree 7,962/2013 (e-commerce) and the ANPD cookie guide. Each finding names the source and the article, and separates what the law asks for from what the ANPD recommends. The sources were checked on 2026-12-21 and are in [legal-rules.md](plugins/app-safety/references/legal-rules.md).

**This is not legal advice.** State and city laws, court decisions and rules for regulated sectors are out of scope.

## Supported stacks

Next.js, React (Vite or Create React App), Express, Supabase, Firebase, Astro and Python (FastAPI). Monorepos get one entry per package. Other stacks fall back to a generic mode.

## What the inventory script does

```bash
node plugins/app-safety/scripts/safety.mjs inventory --root path/to/your/app --out path/to/your/app/.safety/inventory.json
```

It collects evidence with file and line; it never decides whether a flaw is real:

- **Stack and files:** stacks per package, and where each file runs (server, browser, both, database, build, docs).
- **Routes:** API routes, pages, Server Actions and cloud functions, with middleware coverage and the auth or role checks found in each handler file.
- **Database:** Supabase, Prisma, Drizzle, Mongoose, SQL and SQLAlchemy calls; tables, RLS and policies from SQL migrations; open Firebase rules.
- **Payments, AI and HTML:** payment webhooks and their signature checks, calls to AI models (and whether they get tools), raw HTML sinks.
- **Files, tokens and answers:** uploads and their limits, storage buckets, tokens read without verification, default secrets (never the value), password reset, API answers with every column, cron and debug routes.
- **Requests, errors and SQL:** server requests to an address that is not fixed, error details in answers, debug mode and source maps, SQL text built with values, searches that feed an AI prompt.
- **Secrets:** key patterns in your files and in build output, always masked; environment variable names.
- **Git:** tracked `.env` files, `.gitignore` coverage and a scan of the history, with a ceiling (2,000 commits and 200 MB by default, `--max-commits` and `--max-git-mb`). When the ceiling is reached, the output says so.
- **Legal (only with `--legal`):** trackers, cookie banners, form fields and pre-ticked boxes, company data, legal pages and links, renewal and cancel texts. CPF numbers are masked.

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
| `nextjs-supabase-shop` | Next.js + Supabase + Stripe | planted flaws in payments, access, storage and a link preview, and a password reset done right |
| `express-api` | Express + Postgres | API routes, IDOR, webhooks, rate limit, upload, password reset, SQL injection, stack trace in the answer |
| `vite-firebase` | React (Vite) + Firebase | keys in the bundle, Firestore and Storage rules, client-side AI |
| `fastapi-app` | FastAPI + SQLAlchemy | Python routes, mass assignment, stock sold twice, password hash in an answer, AI search that mixes customers, debug mode |
| `landing-page` | Astro + Supabase + Stripe | 7 planted legal gaps, with correct server code |
| `clean-app` | Next.js + Supabase, 56 code files | no flaws in the 30 checks: false positives and the reviewer subagents |

To measure the skill on an example, copy it to a folder outside this repository
(without `expected.json` and `README.md`), run `/app-safety:safety` there (`all` for `landing-page` and `clean-app`), then:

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

You can install all three from a single list: the commands are on the [series page](https://gustavojuvencio.com/en/series/) and in the [claude-plugins](https://github.com/gustavo-crtl/claude-plugins) repository.

## Português

Plugin do Claude Code que lê o código do **seu próprio** projeto e aponta 23 falhas silenciosas de segurança, com arquivo, linha, risco em português simples e a correção. Também confere 7 pontos de LGPD e direito do consumidor, para sites que atendem pessoas no Brasil.

| Comando | O que confere |
|---|---|
| `/app-safety:safety` | 23 falhas de segurança |
| `/app-safety:safety legal` | 7 pontos de conformidade: pixel antes do aceite, banner sem "recusar", caixinha já marcada, dados pedidos sem precisar, loja sem CNPJ, assinatura que renova calada e site sem política de privacidade |
| `/app-safety:safety all` | os 30 |

Depois do relatório, você pode pedir as correções: uma falha por vez, com o diff na tela, e nada muda antes do seu sim.

Cada ponto de conformidade cita a fonte oficial e separa o que a lei pede do que a ANPD recomenda. Em desenvolvimento: na v0.4, os seis exemplos passaram no gabarito, uma rodada cada, sem falso positivo. O resultado pode variar entre rodadas: confira a evidência de cada achado.

Projeto independente, sem vínculo com a Anthropic. Não substitui uma auditoria de segurança profissional nem um advogado. Só lê o seu código local e pode deixar passar falhas.

### Parte de uma série

Três plugins do Claude Code para quem cria com IA, um para cada momento:

| Momento | Plugin | Pergunta |
|---|---|---|
| Antes de começar | [claude-site-builder](https://github.com/gustavo-crtl/claude-site-builder) | O que usar em cada parte e quanto custa? |
| Durante | [claude-dev-explained](https://github.com/gustavo-crtl/claude-dev-explained) | O que é isso que a IA criou no meu projeto? |
| Antes de lançar | claude-app-safety (este) | Tem alguma brecha que vai me dar problema? |

Dá para instalar os três de uma lista só: veja os comandos na [página da série](https://gustavojuvencio.com/serie/) ou no repositório [claude-plugins](https://github.com/gustavo-crtl/claude-plugins).

## License

MIT
