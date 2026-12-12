// Key patterns for flaws 3 and 13. Matches are always masked: the inventory
// never contains a full secret. Real .env files are never scanned here
// (whether they are tracked by Git is checked in gitscan.mjs).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isEnvFile, isExampleEnvFile } from "./env.mjs";
import { lineFinder, maskSecret } from "./text.mjs";

// `publicByDesign` keys are reported with that note, not as leaks.
export const SECRET_PATTERNS = [
  { id: "private-key", pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/g },
  { id: "aws-access-key", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { id: "stripe-secret-key", pattern: /\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{20,}\b/g },
  { id: "stripe-webhook-secret", pattern: /\bwhsec_[0-9A-Za-z]{24,}\b/g },
  { id: "anthropic-key", pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}/g },
  { id: "openai-key", pattern: /\bsk-(?:proj-|svcacct-|admin-)?(?!ant-)[A-Za-z0-9_-]{32,}/g },
  { id: "github-token", pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/g },
  { id: "slack-token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { id: "google-api-key", pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g, note: "Google API key; if it is the Firebase web config it is public by design" },
  { id: "sendgrid-key", pattern: /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/g },
  { id: "supabase-secret-key", pattern: /\bsb_secret_[A-Za-z0-9_-]{20,}/g },
  { id: "supabase-publishable-key", pattern: /\bsb_publishable_[A-Za-z0-9_-]{20,}/g, publicByDesign: true },
  { id: "mercadopago-access-token", pattern: /\b(?:APP_USR|TEST)-\d{10,}-\d{6}-[a-f0-9]{32}-\d{6,}\b/g },
  { id: "database-url-with-password", pattern: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss):\/\/[^:\s'"`/]+:[^@\s'"`]{3,}@[^\s'"`]+/g },
  { id: "jwt", pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  { id: "generic-secret-assignment", pattern: /\b(?:secret|password|passwd|api_?key|apikey|access_?token|auth_?token|private_?key)["']?\s*[:=]\s*["'`]([^"'`\s]{12,})["'`]/gi, group: 1, lowConfidence: true },
];

const PLACEHOLDER = /^(your|my|xxx|changeme|change_me|example|placeholder|dummy|test|sample|<|\$\{|process\.env|import\.meta)|x{6,}|\*{4,}|\.\.\./i;
const SCANNABLE_BUILD_FILE = /\.(m?js|cjs|css|html|json|map|txt)$/;

function decodeJwtRole(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

/** Every secret-looking match in a text, already masked. */
export function findSecrets(text) {
  const lineOf = lineFinder(text);
  const found = [];
  // Specific rules come first; a later rule never reports a span already taken
  // (e.g. the generic assignment around a Stripe key).
  const taken = [];
  for (const rule of SECRET_PATTERNS) {
    for (const match of text.matchAll(rule.pattern)) {
      const value = rule.group ? match[rule.group] : match[0];
      if (rule.lowConfidence && PLACEHOLDER.test(value)) continue;
      const start = match.index + (rule.group ? match[0].indexOf(value) : 0);
      const end = start + value.length;
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      taken.push([start, end]);
      const line = lineOf(start);
      const hit = { pattern: rule.id, line, masked: maskSecret(value) };
      if (rule.id === "jwt") {
        const role = decodeJwtRole(value);
        if (role === "anon") hit.publicByDesign = "Supabase anon JWT: public by design";
        else if (role === "service_role") hit.pattern = "supabase-service-role-jwt";
        else if (role) hit.role = role;
        else hit.lowConfidence = true;
      }
      if (rule.publicByDesign) hit.publicByDesign = "publishable key: public by design";
      if (rule.note) hit.note = rule.note;
      if (rule.lowConfidence) hit.lowConfidence = true;
      found.push(hit);
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

/** Scans the walked project files (never real .env files). */
export function scanFilesForSecrets(classifiedByPath, files, readSource) {
  const findings = [];
  for (const file of files) {
    if (isEnvFile(file) && !isExampleEnvFile(file)) continue;
    const source = readSource(file);
    if (source === null) continue;
    for (const hit of findSecrets(source)) {
      findings.push({ file, side: classifiedByPath.get(file)?.side || "other", ...hit });
    }
  }
  return findings;
}

/**
 * Build output (.next/static, dist): a key found here already ships to every
 * visitor. Bounded so a huge build folder cannot stall the inventory.
 */
export function scanBuildOutputs(root, buildDirs, { maxFiles = 3000, maxBytes = 2 * 1024 * 1024 } = {}) {
  const findings = [];
  let scanned = 0;
  let truncated = false;
  const visit = (relativeDir) => {
    if (truncated) return;
    let entries;
    try {
      entries = readdirSync(join(root, relativeDir), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const relativePath = `${relativeDir}/${entry.name}`;
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (entry.name === "cache" || entry.name === "node_modules") continue;
        visit(relativePath);
      } else if (entry.isFile() && SCANNABLE_BUILD_FILE.test(entry.name)) {
        if (scanned >= maxFiles) {
          truncated = true;
          return;
        }
        const absolutePath = join(root, relativePath);
        try {
          if (statSync(absolutePath).size > maxBytes) continue;
          scanned += 1;
          for (const hit of findSecrets(readFileSync(absolutePath, "utf8"))) findings.push({ file: relativePath, ...hit });
        } catch {
          // unreadable file: skip
        }
      }
    }
  };
  for (const dir of buildDirs) visit(dir);
  return { scannedFiles: scanned, truncated, findings };
}
