// Places where HTML is inserted without escaping (flaw 12), and whether the
// same file uses a sanitizer.
import { lineFinder, lineText, matchesWithLines } from "./text.mjs";

const SINKS = [
  { name: "dangerouslySetInnerHTML", pattern: /dangerouslySetInnerHTML/g },
  { name: "innerHTML", pattern: /\.(innerHTML|outerHTML)\s*\+?=/g },
  { name: "insertAdjacentHTML", pattern: /\.insertAdjacentHTML\(/g },
  { name: "document.write", pattern: /\bdocument\.write(ln)?\(/g },
  { name: "v-html", pattern: /\bv-html\s*=/g },
  { name: "set:html", pattern: /\bset:html\s*=/g },
  { name: "{@html}", pattern: /\{@html\s/g },
  { name: "|safe", pattern: /\|\s*safe\b/g },
  { name: "Markup()", pattern: /\bMarkup\(/g },
  { name: "mark_safe", pattern: /\bmark_safe\(/g },
  { name: "<%- %>", pattern: /<%-/g },
  { name: "{{{ }}}", pattern: /\{\{\{[^}]+\}\}\}/g },
  { name: "markdown-to-html", pattern: /\bmarked(\.parse)?\(|\bmarkdownIt\(\)\.render\(|\bmd\.render\(|\bshowdown\b|\bmarkdown\.markdown\(/g },
];

const SANITIZERS = /\bDOMPurify\.sanitize\(|\bsanitizeHtml\(|\bsanitize\(|\bbleach\.clean\(|\bnh3\.clean\(|\bxss\(|\bescapeHtml\(|\bescape\(/;

export function collectRawHtml(classified, readSource) {
  const sinks = [];
  for (const { path: file, side } of classified) {
    if (["database", "build", "test", "docs"].includes(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const lineOf = lineFinder(source);
    const hits = [];
    const seen = new Set();
    for (const { name, pattern } of SINKS) {
      for (const { line } of matchesWithLines(source, pattern, lineOf)) {
        // el.innerHTML = a.innerHTML: one entry per line and sink is enough.
        if (seen.has(`${line}:${name}`)) continue;
        seen.add(`${line}:${name}`);
        hits.push({ file, line, side, sink: name, text: lineText(source, line) });
      }
    }
    if (!hits.length) continue;
    const sanitizerLines = source.split(/\r?\n/).map((text, index) => (SANITIZERS.test(text) ? index + 1 : null)).filter(Boolean);
    for (const hit of hits) sinks.push({ ...hit, sanitizerInFile: sanitizerLines.slice(0, 5) });
  }
  return sinks.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
}
