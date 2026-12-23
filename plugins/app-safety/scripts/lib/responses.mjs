// Reads and answers that carry whole records (flaw 17), and the paths a
// scheduler calls (flaw 18). A wide read is a lead: on a public catalog it is fine.
import { lineText, linesMatching } from "./text.mjs";

const SKIPPED_SIDES = new Set(["database", "build", "test", "docs"]);

const WIDE = [
  { kind: "all-columns", pattern: /\.select\(\s*(["'`]\s*\*|\))/ },
  { kind: "joined-all-columns", pattern: /\.select\([^\n]*\w\s*\(\s*\*\s*\)/ },
  { kind: "sql-all-columns", pattern: /\bselect\s+(\w+\.)?\*(?=[\s,])/i },
  { kind: "returning-all", pattern: /\breturning\s+\*/i },
  { kind: "orm-object", pattern: /\b(res|reply)\.(json|send)\(\s*(user|users|account|accounts|customer|customers|profile|profiles|member|members)\s*\)|\bNextResponse\.json\(\s*(user|users|account|accounts|customer|customers|profile|profiles|member|members)\s*[,)]|^\s*return\s+(current_user|user|users|account|customer|profile)\s*;?\s*$/ },
  { kind: "serializer-all-fields", pattern: /\bfields\s*=\s*["']__all__["']/ },
];

export function collectWideResponses(classified, readSource) {
  const wide = [];
  for (const { path: file, side } of classified) {
    if (SKIPPED_SIDES.has(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const lines = source.split(/\r?\n/);
    const responseModel = /\bresponse_model\s*=/.test(source);
    for (const { kind, pattern } of WIDE) {
      for (const line of linesMatching(source, pattern)) {
        if (/^\s*(\/\/|#|\*|\/\*|--)/.test(lines[line - 1])) continue;
        wide.push({ file, line, side, kind, text: lineText(source, line, 140), ...(file.endsWith(".py") ? { responseModelInFile: responseModel } : {}) });
      }
    }
  }
  return { wide: wide.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line)) };
}

/** Paths scheduled in vercel.json. */
export function collectCron(paths, readSource) {
  const found = [];
  for (const file of paths.filter((path) => /(^|\/)vercel\.json$/.test(path))) {
    const source = readSource(file) ?? "";
    let config = null;
    try {
      config = JSON.parse(source);
    } catch {
      continue;
    }
    for (const cron of Array.isArray(config?.crons) ? config.crons : []) {
      if (typeof cron?.path !== "string") continue;
      const line = source.split(/\r?\n/).findIndex((text) => text.includes(`"${cron.path}"`)) + 1;
      found.push({ file, line: line || 1, path: cron.path, schedule: String(cron.schedule ?? "") });
    }
  }
  return found;
}
