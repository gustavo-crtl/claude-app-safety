// Evidence for the v0.4 checks: server requests to an address that is not fixed
// (flaw 21), internal details in answers (flaw 22), SQL text built with values
// (flaw 23) and searches that feed an AI prompt (flaw 11). Leads, not verdicts.
import { lineFinder, lineText, linesMatching, matchesWithLines } from "./text.mjs";

const SKIPPED_SIDES = new Set(["database", "build", "test", "docs"]);
const isComment = (text) => /^\s*(\/\/|#|\*|\/\*|<!--|--)/.test(text);
const byPlace = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line);

// --- Flaw 21: requests made by the server ---------------------------------------

const REQUEST_JS = /(?<![\w.$])(fetch|axios|got|needle|ky)(?:\.(?:get|post|put|head|request|stream))?\(\s*([^\n]*)|\b(?:page)\.(goto)\(\s*([^\n]*)/g;
const REQUEST_PY = /\b(requests|httpx|client|session)\.(?:get|post|put|head|request|stream)\(\s*([^\n]*)|\b(urlopen)\(\s*([^\n]*)/g;
// Fixed address: a literal with its host, the app's own path, an environment
// variable or a constant in capitals.
const FIXED = /^(?:f?["'`](?:https?:\/\/[^/"'`${]+(?:[/"'`?]|$)|\/)|`\$\{(?:process\.env\.|import\.meta\.env\.|[A-Z][A-Z0-9_]*\})|process\.env\.|os\.(?:environ|getenv)|settings\.|[A-Z][A-Z0-9_]+\b)/;
const URL_GUARDS = {
  hostCheck: /\b(allowed|trusted|allow)_?\w*(hosts?|domains?|origins?)\b|\b(hosts?|domains?)\w*\.(has|includes)\(|\.(hostname|host)\b[^\n]*(===|!==|==|!=|\bin\b)|\b(has|includes)\([^)\n]*\.(hostname|host)\b/i,
  privateAddressCheck: /\bis_private\b|\bipaddress\.|\bisPrivate\w*\(|\bipaddr\b|\bblockList\b|\bBlockList\b|\bssrf\b/i,
  redirectControl: /\bredirect\s*:\s*["'](manual|error)["']|\bmaxRedirects\s*:\s*0|\b(allow|follow)_redirects\s*=\s*False/,
};

function outboundRequests(file, side, source, lines, lineOf) {
  const pattern = file.endsWith(".py") ? REQUEST_PY : REQUEST_JS;
  const found = [];
  for (const { match, line } of matchesWithLines(source, pattern, lineOf)) {
    const via = match[1] || match[3];
    const argument = match[2] ?? match[4] ?? "";
    // client.get("key") and session.get(Model, id) are not requests.
    if (["client", "session"].includes(via) && !/\b(httpx|aiohttp|requests)\b/.test(source)) continue;
    if (!argument || isComment(lines[line - 1]) || FIXED.test(argument)) continue;
    found.push({ file, line, side, via, text: lineText(source, line, 140) });
  }
  if (!found.length) return [];
  const guards = Object.fromEntries(Object.entries(URL_GUARDS).map(([name, guard]) => [name, linesMatching(source, guard).filter((line) => !isComment(lines[line - 1])).slice(0, 4)]));
  return found.map((item) => ({ ...item, guards }));
}

// --- Flaw 22: internal details in answers -----------------------------------------

const ANSWER = /\b(json|send|end|write|render|detail|content|body|Response|message|error|stack|trace)\b/;
const DETAILS = [
  { kind: "stack", pattern: /\b(err|error|e|ex|exc)( as \w+\))?\??\.stack\b|\btraceback\.format_exc\(/, needsAnswer: true },
  { kind: "message", pattern: /\b(err|error|e|ex|exc)( as \w+\))?\??\.(message|detail|hint|sqlMessage)\b|\bString\((err|error|e)\)|\b(str|repr)\((e|err|error|ex|exc)\)/, needsAnswer: true },
  { kind: "whole-error", pattern: /\.(json|send)\(\s*(err|error|e)\s*[,)]|\.(json|send)\(\s*\{\s*(err|error)\s*[,}]/ },
];
const LOG_ONLY = /\b(console|logger|log|logging|Sentry)\s*\.|\bcapture(Exception|Message)\(|\bprint\(|\bthrow\b|\braise\s+(ValueError|RuntimeError|Exception)\b/;
const CONFIG = [
  { kind: "debug-mode", pattern: /\bdebug\s*=\s*True\b|^\s*DEBUG\s*=\s*True\b/ },
  { kind: "source-maps", pattern: /\bproductionBrowserSourceMaps\s*:\s*true\b|\bsourcemap\s*:\s*(true|["']inline["'])/ },
];

function errorDetails(file, side, source, lines) {
  const found = [];
  const add = (kind, line) => {
    if (!found.some((hit) => hit.line === line)) found.push({ file, line, side, kind, text: lineText(source, line, 140) });
  };
  if (!SKIPPED_SIDES.has(side) && side !== "client") {
    for (const { kind, pattern, needsAnswer } of DETAILS) {
      for (const line of linesMatching(source, pattern)) {
        const text = lines[line - 1];
        if (isComment(text) || LOG_ONLY.test(text) || (needsAnswer && !ANSWER.test(text.replace(pattern, "")))) continue;
        add(kind, line);
      }
    }
  }
  // Source maps are set in build files (next.config, vite.config).
  if (!["database", "test", "docs"].includes(side)) {
    for (const { kind, pattern } of CONFIG) {
      for (const line of linesMatching(source, pattern)) if (!isComment(lines[line - 1])) add(kind, line);
    }
  }
  return found;
}

// --- Flaw 23: SQL text built with values --------------------------------------------

const SQL_START = /^\s*(select\b[\s\S]*\bfrom\b|insert\s+into\b|update\s+[\w."]+\s+set\b|delete\s+from\b|with\s+\w+\s+as\b)/i;
// A tag (sql`...`, Prisma.sql`...`, $queryRaw`...`) sends the values apart.
const TEMPLATE = /([\w$.]*)`((?:[^`\\]|\\.)*)`/g;
const JS_CONCAT = /(["'])((?:(?!\1)[^\\\n]|\\.)*)\1\s*\+\s*(?!["'`])[\w$(]/g;
const PY_FORMATTED = /\b[fF][rR]?("""|'''|"|')([\s\S]*?)\1/g;
const PY_CONCAT = /("""|'''|"|')((?:(?!\1)[\s\S])*?)\1\s*(?:%\s*[\w(]|\+\s*(?!["'])\w|\.format\()/g;

function sqlStrings(file, side, source, lines, lineOf) {
  const found = [];
  const add = (how, sql, line, first) => {
    if (!SQL_START.test(sql) || isComment(lines[line - 1])) return;
    if (!found.some((hit) => hit.line === line)) found.push({ file, line, side, how, inserts: first, text: lineText(source, line, 140) });
  };
  if (file.endsWith(".py")) {
    for (const { match, line } of matchesWithLines(source, PY_FORMATTED, lineOf)) {
      const values = [...match[2].matchAll(/\{([^{}]+)\}/g)].map((value) => value[1].trim());
      if (values.length) add("f-string", match[2], line, values.slice(0, 5));
    }
    for (const { match, line } of matchesWithLines(source, PY_CONCAT, lineOf)) add("concatenation", match[2], line, []);
  } else {
    for (const { match, line } of matchesWithLines(source, TEMPLATE, lineOf)) {
      if (match[1] && !/Unsafe$|\braw$/.test(match[1])) continue;
      const values = [...match[2].matchAll(/\$\{([^{}]+)\}/g)].map((value) => value[1].trim());
      if (values.length) add("template", match[2], line, values.slice(0, 5));
    }
    for (const { match, line } of matchesWithLines(source, JS_CONCAT, lineOf)) add("concatenation", match[2], line, []);
  }
  return found;
}

// --- Flaw 11: searches that feed a prompt ----------------------------------------------

const SEARCH = [
  { kind: "vector-function", pattern: /\.rpc\(\s*["'`](match|search|query)_\w+["'`]/ },
  { kind: "vector-operator", pattern: /<=>|<->|<#>|\.(cosine|l2|max_inner_product)_distance\(/ },
  { kind: "vector-store", pattern: /\.(similaritySearch\w*|similarity_search\w*|asRetriever|as_retriever)\(/ },
  { kind: "vector-index", pattern: /\.query\(\s*(\{\s*(vector|topK)|vector\s*=|query_(embeddings|texts)\s*=)/ },
];
const OWNER = /\b(user|owner|tenant|org|organization|customer|account|workspace|team)_?[iI]d\b|\bauth\.uid\(\)|\bnamespace\b/;

function promptSearches(file, side, source, lines) {
  const found = [];
  for (const { kind, pattern } of SEARCH) {
    for (const line of linesMatching(source, pattern)) {
      if (isComment(lines[line - 1]) || found.some((hit) => hit.line === line)) continue;
      // The owner filter is usually in the same statement: a few lines around.
      const near = lines.slice(Math.max(0, line - 5), line + 5).join("\n");
      found.push({ file, line, side, kind, ownerNearby: OWNER.test(near), text: lineText(source, line, 140) });
    }
  }
  return found;
}

/** @param {{path: string, side: string}[]} classified */
export function collectServerRisks(classified, readSource) {
  const result = { outbound: [], errorDetails: [], sqlStrings: [], aiSearches: [] };
  for (const { path: file, side } of classified) {
    if (["database", "test", "docs"].includes(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const lines = source.split(/\r?\n/);
    result.errorDetails.push(...errorDetails(file, side, source, lines));
    if (SKIPPED_SIDES.has(side) || side === "client") continue;
    const lineOf = lineFinder(source);
    result.outbound.push(...outboundRequests(file, side, source, lines, lineOf));
    result.sqlStrings.push(...sqlStrings(file, side, source, lines, lineOf));
    result.aiSearches.push(...promptSearches(file, side, source, lines));
  }
  for (const list of Object.values(result)) list.sort(byPlace);
  return result;
}
