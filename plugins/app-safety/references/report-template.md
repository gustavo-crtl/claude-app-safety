# Report template

Two files, same date: `.safety/YYYY-MM-DD-safety.md` (for the person) and
`.safety/YYYY-MM-DD-safety.json` (for tests and tools). If a report with that
name exists, add `-2`, `-3`.

## Finding object (reviewers return these; the JSON report lists them)

```json
{
  "id": "S06",
  "status": "exposed",
  "severity": "critical",
  "file": "app/api/webhooks/stripe/route.ts",
  "line": 5,
  "lines": [5, 17],
  "evidence": "Reads request.json() and sets orders.status = 'paid' (line 10); no constructEvent, no stripe-signature header, no STRIPE_WEBHOOK_SECRET.",
  "searched": "Signature checks in the handler file and in lib/; inventory webhooks[].signals is empty.",
  "fix": "Verify the signature on the raw body with stripe.webhooks.constructEvent; then fetch the session from Stripe before marking the order paid; ignore repeated events.",
  "also": [{ "file": "...", "line": 0 }],
  "missing": null,
  "how_to_check": null
}
```

| Field | Rule |
|-------|------|
| `id` | `S01` … `S14` |
| `status` | `exposed`, `protected`, `unknown` (Could not tell) or `not_applicable` |
| `severity` | from the check file; adjust only where the check says so. `null` when not exposed |
| `file`, `line`, `lines` | where the problem is (exposed) or where the protection is (protected). Paths relative to the project root, with `/`. `null` for not_applicable |
| `evidence` | one or two sentences, with masked secrets |
| `searched` | where the reviewer looked for the protection (required for exposed and not_applicable) |
| `fix` | short fix for this code (exposed only) |
| `also` | other places with the same flaw (optional) |
| `missing`, `how_to_check` | for `unknown`: what was not in the code and how the person checks it themselves |

When one check has two independent problems in different places, return one
finding with the worst one in `file`/`line` and the others in `also`.

## JSON report

```json
{
  "tool": "app-safety",
  "version": "0.1.0",
  "date": "YYYY-MM-DD",
  "language": "pt",
  "project": "<folder name>",
  "stacks": ["nextjs", "supabase"],
  "codeFiles": 19,
  "counts": { "exposed": 0, "unknown": 0, "protected": 0, "not_applicable": 0 },
  "warnings": ["..."],
  "findings": [ /* 14 finding objects, S01 to S14 */ ]
}
```

Always 14 findings, one per check, even when not applicable.

## Markdown report (Portuguese example of the structure; translate the labels for English)

```markdown
# Relatório de segurança: <project> (<YYYY-MM-DD>)

Stack: <stacks, from the inventory>. <codeFiles> arquivos de código analisados.
Resultado: <n> expostas (<n> críticas, <n> altas, ...), <n> sem resposta, <n> protegidas, <n> não se aplicam.

> <warnings, one per line: generic mode, Git history ceiling reached, not a Git
> repository, shallow clone, .safety/ not in .gitignore, reduced mode without Node>

## Expostas

### 1. Crítica · <name_pt, or name_generic_pt for a variation>
- **Nome técnico:** <technical_pt> (<technical_en>)
- **Onde:** `<file>:<line>` (and `also`, if any)
- **O risco:** <what happens to the owner, in plain words; no attack steps>
- **Evidência:** <evidence>
- **Correção:** <numbered steps when there are several; rotate keys first when a secret leaked>

(ordered by severity: critical, high, medium, low; then by check id)

## Não deu para saber

### <name_pt>
- **Por quê:** <missing>
- **Como conferir:** <how_to_check; a read-only query or a place in the dashboard>

## Protegidas e não se aplicam

| Falha | Situação | Onde |
|-------|----------|------|
| <name_pt> | Protegida / Não se aplica | `<file>:<line>` or what was searched |

---
<fixed footer from writing-rules.md, in the report language>
```

Status labels: PT "Exposta", "Não deu para saber", "Protegida", "Não se aplica";
EN "Exposed", "Could not tell", "Protected", "Not applicable".
Severity labels: PT "Crítica", "Alta", "Média", "Baixa"; EN "Critical", "High", "Medium", "Low".
