# claude-app-safety

> **Independent project, not affiliated with or endorsed by Anthropic.** This tool does not replace a professional security audit. It only reads your local code and may miss issues.

Silent flaws that put AI-built apps at risk, and how to fix them.

`app-safety` is a Claude Code plugin that reads **your own local project** and checks 14 security flaws that do not show up in normal use: an API key in the browser, an open database, a payment webhook anyone can fake, a price the customer can change, and more. Each finding comes with the file and line, the risk in plain language, and the fix.

**Status: in development (v0.1).** Done so far: the project inventory (the evidence the skill will judge) with tests, and the first vulnerable example. The `/safety` skill itself is not written yet.

## Supported stacks

Next.js, React (Vite or Create React App), Express, Supabase, Firebase, Astro and Python (FastAPI). Monorepos get one entry per package. Other stacks fall back to a generic mode.

## What the inventory does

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

## Português

Plugin do Claude Code que lê o código do **seu próprio** projeto e aponta 14 falhas silenciosas de segurança, com arquivo, linha, risco em português simples e a correção. Em desenvolvimento: por enquanto existe o inventário do projeto (stack, rotas, banco, webhooks, IA, HTML cru, segredos mascarados e histórico do Git com teto), com testes, e o primeiro exemplo vulnerável.

Projeto independente, sem vínculo com a Anthropic. Não substitui uma auditoria de segurança profissional. Só lê o seu código local e pode deixar passar falhas.

## License

MIT
