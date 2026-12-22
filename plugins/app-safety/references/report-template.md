# Report template

Two files, same date: `.safety/YYYY-MM-DD-safety.md` (for the person) and
`.safety/YYYY-MM-DD-safety.json` (for tests and tools). The `legal` mode uses
`YYYY-MM-DD-legal` for both. If a report with that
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
| `id` | `S01` … `S14` (security), `L01` … `L07` (legal) |
| `status` | `exposed`, `protected`, `unknown` (Could not tell) or `not_applicable` |
| `severity` | from the check file; adjust only where the check says so. `null` when not exposed. In legal findings it means risk, and `critical` does not exist |
| `file`, `line`, `lines` | where the problem is (exposed) or where the protection is (protected). Paths relative to the project root, with `/`. `null` for not_applicable |
| `evidence` | one or two sentences, with masked secrets |
| `searched` | where the reviewer looked for the protection (required for exposed and not_applicable) |
| `fix` | short fix for this code (exposed only) |
| `source` | legal findings only: the source key and article, such as `lgpd, art. 9` (required for exposed) |
| `also` | other places with the same flaw (optional) |
| `missing`, `how_to_check` | for `unknown`: what was not in the code and how the person checks it themselves |

When one check has two independent problems in different places, return one
finding with the worst one in `file`/`line` and the others in `also`.

## JSON report

```json
{
  "tool": "app-safety",
  "version": "0.2.0",
  "date": "YYYY-MM-DD",
  "language": "pt",
  "mode": "security",
  "project": "<folder name>",
  "stacks": ["nextjs", "supabase"],
  "codeFiles": 19,
  "counts": { "exposed": 0, "unknown": 0, "protected": 0, "not_applicable": 0 },
  "warnings": ["..."],
  "findings": [ /* one finding object per check, in id order */ ]
}
```

`mode` is `security` (14 findings, S01 to S14), `legal` (7, L01 to L07) or `all`
(21, security first). Always one finding per check, even when not applicable.
`counts` covers all the findings in the file.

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

## Markdown report with the legal checks

- `legal` mode: title "Relatório de conformidade: <project>" ("Compliance report"),
  same sections, and the labels below.
- `all` mode: title "Relatório de segurança e conformidade: <project>"
  ("Security and compliance report"). After the header, two parts: `## Segurança`
  and `## Conformidade (LGPD e consumidor)`, each with its own result line and
  the three sections as `###` headings.

An exposed legal finding looks like this:

```markdown
### 1. Risco alto · <name_pt>
- **Nome técnico:** <technical_pt> (<technical_en>)
- **Onde:** `<file>:<line>`
- **Por que importa:** <what the visitor or customer cannot see or choose, in plain words>
- **Evidência:** <evidence>
- **Base:** <"A lei pede" or "A ANPD recomenda">: <source and article, with the link from legal-rules.md>
- **Correção:** <steps>
```

Legal status labels: PT "Falta corrigir", "Não deu para saber", "Em ordem no
código", "Não se aplica"; EN "Needs fixing", "Could not tell", "In order in the
code", "Not applicable". The JSON keeps the same `status` values. Risk labels: PT
"Risco alto", "Risco médio", "Risco baixo"; EN "High risk", "Medium risk", "Low risk".

## Labels for the security checks

Status labels: PT "Exposta", "Não deu para saber", "Protegida", "Não se aplica";
EN "Exposed", "Could not tell", "Protected", "Not applicable".
Severity labels: PT "Crítica", "Alta", "Média", "Baixa"; EN "Critical", "High", "Medium", "Low".
