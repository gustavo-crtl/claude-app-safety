// How the app trusts a login token (flaw 16) and how it resets a password
// (flaw 20). A decode is not a verdict: in the browser it may only show a name.
import { lineText, linesMatching } from "./text.mjs";

const SKIPPED_SIDES = new Set(["database", "build", "test", "docs"]);
const isPython = (file) => file.endsWith(".py");

const DECODE_JS = /\b(jwt|jsonwebtoken|JWT)\.decode\(|\bjwtDecode\(|\bjwt_decode\(|\bdecodeJwt\(|\.split\(\s*["']\.["']\s*\)\s*\[\s*1\s*\]/;
const DECODE_PY = /\bget_unverified_(claims|header)\(|["']verify_signature["']\s*:\s*False|\bverify\s*=\s*False/;
const VERIFY_JS = /\bjwt\.verify\(|\bjwtVerify\(|\bverifyIdToken\(|\bauth\.getUser\(|\bauth\.getClaims\(|\bverifyToken\(/;
const VERIFY_PY = /\bjwt\.decode\(|\bverify_id_token\(/;
const WEAK_ALGORITHM = /\balgorithms?\s*[:=]\s*\[?\s*["']none["']/i;

const SECRET_NAME = String.raw`\w*(?:JWT|SECRET|SESSION|TOKEN|AUTH)\w*`;
const DEFAULT_SECRET = new RegExp([
  String.raw`process\.env\.${SECRET_NAME}\s*(?:\|\||\?\?)\s*["'\x60][^"'\x60]+["'\x60]`,
  String.raw`(?:getenv|environ\.get)\(\s*["']${SECRET_NAME}["']\s*,\s*["'][^"']+["']`,
].join("|"));
// The value itself never goes to the inventory, even a made-up one.
const hideDefault = (text) => text.replace(/((?:\|\||\?\?|,)\s*)(["'`])[^"'`]+\2/g, "$1$2****$2");

const RESET_TOPIC = /reset[-_\s]?(password|token|code|link)|password[-_\s]?reset|forgot[-_\s]?password|recover[-_\s]?password|resetPassword|sendPasswordReset|(redefinir|recuperar|esqueci)[-_\s]?(a[-_\s]?)?senha/i;
const RESET_SIGNALS = {
  provider: /\bresetPasswordForEmail\(|\bsendPasswordResetEmail\(|\bgeneratePasswordResetLink\(|reset_password_email_code/,
  weakRandom: /\bMath\.random\(|\bDate\.now\(\)\.toString|\brandom\.(randint|choice|random|choices)\(|\bcreateHash\(\s*["'](md5|sha1)["']/,
  strongRandom: /\brandomBytes\(|\brandomUUID\(|\bgetRandomValues\(|\bsecrets\.token_\w+\(|\bnanoid\(/,
  hostHeader: /headers\.(host|origin)\b|headers\.get\(\s*["'](host|x-forwarded-host|origin)["']|headers\[\s*["'](host|x-forwarded-host|origin)["']|\breq\.get\(\s*["'](host|origin)["']|\breq\.hostname\b|\brequest\.(base_url|get_host\()/i,
  expiry: /expir|\bttl\b|timedelta\(|interval\s+'/i,
  singleUse: /used_at|usedAt|\bused\b|delete[^\n]*(token|reset)|(token|reset)\w*\s*[:=]\s*(null|None)\b/i,
  savesPassword: /password(_hash|Hash)?\s*[:=]|\bupdateUser\(\s*\{\s*password|\bconfirmPasswordReset\(/i,
};

const isComment = (text) => /^\s*(\/\/|#|\*|\/\*|<!--|--)/.test(text);

function codeLines(source, pattern, limit = 6) {
  const lines = source.split(/\r?\n/);
  return linesMatching(source, pattern)
    .filter((line) => !isComment(lines[line - 1]))
    .slice(0, limit)
    .map((line) => ({ line, text: hideDefault(lineText(source, line, 120)) }));
}

export function collectTokens(classified, readSource) {
  const result = { decodes: [], verifies: [], weakAlgorithms: [], defaultSecrets: [], serverGetSession: [] };
  for (const { path: file, side } of classified) {
    if (SKIPPED_SIDES.has(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const add = (list, pattern) => codeLines(source, pattern).forEach((hit) => list.push({ file, side, ...hit }));
    // PyJWT and python-jose verify by default; jsonwebtoken's decode never does.
    add(result.decodes, isPython(file) ? DECODE_PY : DECODE_JS);
    add(result.verifies, isPython(file) ? VERIFY_PY : VERIFY_JS);
    add(result.weakAlgorithms, WEAK_ALGORITHM);
    add(result.defaultSecrets, DEFAULT_SECRET);
    if (side !== "client") add(result.serverGetSession, /\bauth\.getSession\(/);
  }
  return result;
}

export function collectPasswordReset(classified, readSource) {
  const found = [];
  for (const { path: file, side } of classified) {
    if (SKIPPED_SIDES.has(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const topic = codeLines(source, RESET_TOPIC);
    if (!topic.length && !RESET_TOPIC.test(file)) continue;
    const signals = Object.fromEntries(Object.entries(RESET_SIGNALS).map(([name, pattern]) => [name, codeLines(source, pattern)]));
    found.push({ file, side, places: topic, signals });
  }
  return found;
}
