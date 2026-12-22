// Evidence for the legal checks (L01 to L07), collected only with --legal:
// trackers and when they load, cookie banners, form fields and checkboxes,
// company data, legal links and recurring charges. It never decides a status.
import { extensionOf } from "./classify.mjs";
import { lineFinder, lineText } from "./text.mjs";

// "ads" needs consent in the ANPD guide; "analytics" depends on how the data is
// used; "cookieless" tools set no cookie by default; a tag manager hides its
// tags in a dashboard the code does not show.
const TRACKERS = [
  { name: "Meta Pixel", kind: "ads", pattern: /connect\.facebook\.net|\bfbq\(\s*["']init|react-facebook-pixel|facebook\.com\/tr\?/ },
  { name: "Google Ads", kind: "ads", pattern: /["'=]AW-\d{6,}|googleadservices\.com|googlesyndication\.com|doubleclick\.net/ },
  { name: "TikTok Pixel", kind: "ads", pattern: /analytics\.tiktok\.com|\bttq\.load\(/ },
  { name: "LinkedIn Insight", kind: "ads", pattern: /snap\.licdn\.com|_linkedin_partner_id/ },
  { name: "Pinterest Tag", kind: "ads", pattern: /s\.pinimg\.com\/ct|\bpintrk\(\s*["']load/ },
  { name: "X Pixel", kind: "ads", pattern: /static\.ads-twitter\.com|\btwq\(\s*["'](init|config)/ },
  { name: "Microsoft Ads", kind: "ads", pattern: /bat\.bing\.com/ },
  { name: "Taboola", kind: "ads", pattern: /cdn\.taboola\.com/ },
  { name: "Google Tag Manager", kind: "tag-manager", pattern: /googletagmanager\.com\/(gtm\.js|ns\.html)|<GoogleTagManager\b|["'=]GTM-[A-Z0-9]{4,}/ },
  { name: "Google Analytics", kind: "analytics", pattern: /googletagmanager\.com\/gtag|google-analytics\.com|\bgtag\(\s*["']config|["']react-ga4?["']|<GoogleAnalytics\b|["'=]G-[A-Z0-9]{6,}/ },
  { name: "Microsoft Clarity", kind: "analytics", pattern: /clarity\.ms|@microsoft\/clarity/ },
  { name: "Hotjar", kind: "analytics", pattern: /static\.hotjar\.com|@hotjar\/browser|react-hotjar/ },
  { name: "PostHog", kind: "analytics", pattern: /\bposthog\.init\(|<PostHogProvider\b/ },
  { name: "Mixpanel", kind: "analytics", pattern: /\bmixpanel\.init\(|cdn\.mxpnl\.com/ },
  { name: "Amplitude", kind: "analytics", pattern: /\bamplitude\.init\(|cdn\.amplitude\.com/ },
  { name: "Segment", kind: "analytics", pattern: /cdn\.segment\.com|@segment\/analytics-next/ },
  { name: "Cloudflare Web Analytics", kind: "cookieless", pattern: /static\.cloudflareinsights\.com/ },
  { name: "Plausible", kind: "cookieless", pattern: /plausible\.io\/js|["'](next-plausible|plausible-tracker)["']/ },
  { name: "Umami", kind: "cookieless", pattern: /data-website-id=|cloud\.umami\.is/ },
  { name: "Fathom", kind: "cookieless", pattern: /cdn\.usefathom\.com|["']fathom-client["']/ },
  { name: "Vercel Analytics", kind: "cookieless", pattern: /["']@vercel\/(analytics|speed-insights)/ },
];

// A Content-Security-Policy or a preconnect names the domain without loading it.
const NOT_A_LOAD = /\b(script|connect|img|frame|default|style)-src(-elem)?\b|Content-Security-Policy|\brel=["'](dns-prefetch|preconnect)["']/i;

const CONSENT_LIBRARIES = {
  Cookiebot: /consent\.cookiebot\.com|["']@cookiebot\//i,
  OneTrust: /cdn\.cookielaw\.org|onetrust/i,
  CookieYes: /cdn-cookieyes\.com/i,
  iubenda: /cdn\.iubenda\.com/i,
  Usercentrics: /usercentrics/i,
  AdOpt: /goadopt\.io/i,
  Termly: /app\.termly\.io/i,
  Klaro: /["']klaro(\/|["'])|klaro\.js/i,
  "vanilla-cookieconsent": /["'/]vanilla-cookieconsent|cookieconsent\.(umd|esm)/i,
  "react-cookie-consent": /["']react-cookie-consent["']/i,
  c15t: /["']@?c15t\b/i,
};

const CONSENT_SIGNAL = /consent|consentimento|lgpd|cookies?_?-?(accepted|aceit|allowed)|(accepted|aceit\w*)_?-?cookies?|type=["']text\/plain["']|data-(cookieconsent|cookiecategory|category)=/i;
const ACCEPT = /\b(aceitar?|aceito|accept(All)?|allow all|concordo|entendi|ciente|got it|i agree)\b/i;
const REJECT = /\b(recus(ar?|o)|rejeit(ar?|o)|reject(All)?|declin(e|ar)|deny|refuse|(only|apenas|somente|s[óo])\s+(os\s+)?(cookies\s+)?(necess|essen))/i;
const BUTTON = /<button\b|<a\b|<[\w.]*Button\b|createElement|innerHTML|type=["'](button|submit)["']/;

const FIELD_KINDS = [
  { kind: "cpf", sensitive: true, pattern: /\bcpf\b/i },
  { kind: "rg", sensitive: true, pattern: /\brg\b/i },
  { kind: "birthdate", sensitive: true, pattern: /birth[\s_-]?da(te|y)|date[\s_-]?of[\s_-]?birth|\bdob\b|\bbirthday\b|nascimento|\bbday\b/i },
  { kind: "gender", sensitive: true, pattern: /\b(gender|g[êe]nero|sexo)\b/i },
  { kind: "belief-or-origin", sensitive: true, pattern: /religi[ãa]o|\breligion\b|\betnia\b|ethnicity|\bra[çc]a\b/i },
  { kind: "health", sensitive: true, pattern: /\b(sa[úu]de|health|doen[çc]a|disease|diagn[óo]stico|medica[çc][ãa]o)\b/i },
  { kind: "income", sensitive: true, pattern: /\b(renda|income|sal[áa]rio|salary)\b/i },
  { kind: "email", sensitive: false, pattern: /e-?mail/i },
  { kind: "phone", sensitive: false, pattern: /phone|telefone|celular|whats-?app|\btel\b/i },
  { kind: "address", sensitive: false, pattern: /address|endere[çc]o|\bcep\b|zip-?code|postal/i },
  { kind: "name", sensitive: false, pattern: /\b((full|first|last|user)[\s_-]?name|nome|name)\b/i },
];

const COMPANY = [
  // The CNPJ accepts letters in the first 12 positions since July 2026.
  { kind: "cnpj", pattern: /\b[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\/[0-9A-Z]{4}-?\d{2}\b|\bCNPJ\b/ },
  { kind: "legal-name", pattern: /\bLTDA\b|\bLtda\b|\bS\/A\b|\bEIRELI\b|\bMEI\b|raz[ãa]o\s*social|nome empresarial/ },
  { kind: "address", pattern: /\b(Rua|Avenida|Av\.|Alameda|Travessa|Rodovia|Praça)\s+\S.*\d|\bCEP:?\s*\d{5}-?\d{3}/ },
  { kind: "contact", pattern: /mailto:|["'`]tel:|wa\.me\/|api\.whatsapp\.com/i },
];

const BILLING = [
  { kind: "recurring-charge", pattern: /mode:\s*["']subscription["']|\brecurring\s*:|\bpreapproval\b|\bpreApproval\b|\bsubscriptions\.create\(|createSubscription\(/ },
  { kind: "recurring-price", pattern: /(R\$|US\$|\$|€)\s*\{?[\d.,]+[^\n]{0,40}(\/|por|per|ao|a)\s*(m[êe]s|month|mo|ano|year|yr)\b|\/(m[êe]s|month|mo|ano|year)\b|\b(plano|plan|assinatura|cobran[çc]a|billed)\s+(mensal|anual|monthly|yearly|annually)/i },
  { kind: "renewal-notice", pattern: /renov\w*\s+(\w+\s+){0,3}autom|autom\w*\s+renov|auto-?renew|renews?\s+(automatically|every|each|on|at|monthly|yearly)|renova\s+(todo|a cada|por)|cobran[çc]a\s+recorrente|cobrad[oa]\s+(todo|a cada|mensal|anual)/i },
  { kind: "cancel", pattern: /cancel(ar|amento|e)?\s+(a\s+|sua\s+|de\s+|da\s+|o\s+|seu\s+|your\s+|my\s+|the\s+)?(assinatura|subscription|plano|plan|membership)|cancel_?subscription|subscriptions\.(cancel|del)\(|cancel_at_period_end|billing_?portal|customer portal|cancele quando|cancel any ?time/i },
  { kind: "trial", pattern: /trial_period|trial_end|free trial|teste gr[áa]tis|(dias|days)\s+(gr[áa]tis|free)|m[êe]s gr[áa]tis/i },
  { kind: "withdrawal", pattern: /arrependimento|reembolso|\brefund|devolu[çc][ãa]o/i },
];

const BRAZIL = /\blang=["']pt(-BR)?["']|["']pt-BR["']|["']BRL["']|currency:\s*["']brl["']|R\$\s?\{?\d|\bCNPJ\b|\bLGPD\b/i;

const PAGE_EXTENSIONS = /\.(tsx|jsx|js|ts|vue|svelte|astro|html|mdx?)$/;
const TEXT_IN_JSON = /(^|\/)(locales?|messages|i18n|lang|languages|translations)\/.*\.json$/i;
const MAX_PER_KIND = 12;

const LEGAL_PAGES = [
  // Cookies first: "politica-de-cookies" is not the privacy policy.
  { kind: "cookies", pattern: /(pol[ií]tica|policy|aviso|notice)[\w-]*cookies?|cookies?[-_]?(policy|notice|politica)|^cookies$/i },
  { kind: "privacy", pattern: /privac|lgpd/i },
  { kind: "terms", pattern: /(^|[-_])(termos|terms|tos)([-_]|$)|terms(of|and)|termosde/i },
  { kind: "refund", pattern: /reembolso|refund|devoluc|arrependimento/i },
];

const legalKind = (segment) => LEGAL_PAGES.find(({ pattern }) => pattern.test(segment))?.kind ?? null;

/** Blanks comments but keeps the line numbers. "src/**" globs are left alone. */
function withoutComments(source) {
  const blank = (text) => text.replace(/[^\n]/g, " ");
  return source
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/(^|[\s{(;,])(\/\*[\s\S]*?\*\/)/g, (_, before, comment) => before + blank(comment))
    .replace(/^[ \t]*\/\/.*$/gm, blank);
}

// A person's CPF must not travel from the code to the report.
const snippet = (source, line) => lineText(source, line, 140).replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b(?!\/)/g, "***");

/** The whole opening tag, even over several lines and with { a > b } inside. */
function readTag(source, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < source.length && i < start + 3000; i += 1) {
    const char = source[i];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'" || char === "`") quote = char;
    else if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth <= 0) return source.slice(start, i + 1);
  }
  return source.slice(start, start + 300);
}

const attribute = (tag, name) => tag.match(new RegExp(`(?:^|[\\s:@])${name}\\s*=\\s*\\{?\\s*["'\`]([^"'\`]*)["'\`]`, "i"))?.[1] ?? null;

/** Line where a checkbox starts as checked: in the tag, or in the state it reads. */
function preCheckedLine(tag, tagLine, name, source, lineOf) {
  if (/\s(checked|defaultChecked)(?=[\s/>])(?!\s*=)|\s(checked|defaultChecked)\s*=\s*(\{\s*true\s*\}|["'](true|checked)?["'])/.test(tag)) return tagLine;
  const bound = tag.match(/\b(?:checked|defaultChecked|bind:checked|v-model|modelValue)\s*=\s*[{"']\s*!{0,2}([\w$.]+)/)?.[1];
  for (const key of new Set([bound?.replace(/\.value$/, "").split(".").pop(), name].filter((value) => value && /^[\w$]+$/.test(value)))) {
    const id = key.replace(/\$/g, "\\$");
    const start = source.search(new RegExp(
      `\\[\\s*${id}\\s*,[^\\]]*\\]\\s*=\\s*(?:React\\.)?useState(?:<[^>]*>)?\\(\\s*true\\b|` +
      `\\b(?:const|let|var)\\s+${id}(?:\\s*:\\s*\\w+)?\\s*=\\s*(?:(?:ref|signal|\\$state)(?:<[^>]*>)?\\(\\s*)?true\\b|` +
      `\\b${id}\\s*:\\s*true\\b`));
    if (start >= 0) return lineOf(start);
  }
  return null;
}

/** The checkbox with its label: the <label> around it, or the text right after it. */
function checkboxText(source, start, tag) {
  const label = source.slice(0, start).search(/<label\b(?![\s\S]*<\/label>)[\s\S]*$/i);
  const after = source.slice(start + tag.length, start + tag.length + 400);
  const end = after.search(label >= 0 ? /<\/label>/i : /<(input|select|textarea|button|\/form|\/div|\/li)\b|<\/label>|<[A-Z]\w*(Checkbox|Switch|Input)\b/);
  return `${source.slice(label >= 0 ? label : start, start)}${tag}${end >= 0 ? after.slice(0, end) : after}`.replace(/\s+/g, " ").trim();
}

function checkboxPurpose(text) {
  const purposes = [];
  if (/newsletter|marketing|promo[çc]|promotion|\bofertas?\b|\boffers?\b|novidades|\bnews\b|parceiros|partners/i.test(text)) purposes.push("marketing");
  if (/\btermos\b|\bterms\b|privacidade|privacy/i.test(text)) purposes.push("terms-or-privacy");
  if (/cookies?|analytics|estat[íi]stica/i.test(text)) purposes.push("cookies");
  return purposes;
}

function formOf(file, side, source, lineOf) {
  const fields = [];
  const checkboxes = [];
  const inputs = /<(input|select|textarea|(?:[A-Z][\w.]*)?(?:Input|Select|Textarea|TextArea|Checkbox|Switch|DatePicker|Field))(?=[\s/>])/g;
  for (const match of source.matchAll(inputs)) {
    const tag = readTag(source, match.index);
    const line = lineOf(match.index);
    const type = attribute(tag, "type")?.toLowerCase() ?? null;
    if (["hidden", "submit", "button", "image", "reset"].includes(type)) continue;
    const name = attribute(tag, "name") ?? tag.match(/\bregister\(\s*["'`]([^"'`]+)/)?.[1] ?? attribute(tag, "id") ?? null;
    const required = /\srequired(?=[\s/>=])(?!\s*=\s*\{\s*false)/.test(tag);

    if (type === "checkbox" || /(Checkbox|Switch)$/.test(match[1])) {
      const around = checkboxText(source, match.index, tag);
      checkboxes.push({ line, name, required, preCheckedLine: preCheckedLine(tag, line, name, source, lineOf), purposes: checkboxPurpose(around), text: snippet(around, 1) });
      continue;
    }
    const known = `${[name, attribute(tag, "id"), attribute(tag, "placeholder"), attribute(tag, "label"), attribute(tag, "aria-label"), attribute(tag, "autocomplete"), type].filter(Boolean).join(" ")} ${tag.match(/\b(?:value|v-model|bind:value)\s*=\s*[{"']\s*([\w$.]+)/)?.[1] ?? ""}`
      .replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_.]/g, " ");
    const kind = FIELD_KINDS.find(({ pattern }) => pattern.test(known));
    fields.push({ line, name, type, kind: kind?.kind ?? null, sensitive: kind?.sensitive ?? false, required });
  }
  if (!fields.length && !checkboxes.length) return null;
  const form = source.search(/<form\b|<[A-Z]\w*Form\b/);
  return { file, side, line: form >= 0 ? lineOf(form) : (fields[0] ?? checkboxes[0]).line, fields: fields.slice(0, 40), checkboxes: checkboxes.slice(0, 20) };
}

/** Accept and reject buttons, only in files that talk about cookies. */
function bannerOf(file, side, source) {
  if (!/cookie/i.test(source) || !BUTTON.test(source)) return null;
  const lines = source.split(/\r?\n/);
  const cookieLines = lines.flatMap((text, index) => (/cookies?\b/i.test(text) ? [index + 1] : []));
  const near = (line) => cookieLines.some((other) => Math.abs(other - line) <= 25);
  const pick = (pattern) => lines.flatMap((text, index) => (pattern.test(text) && !/\bheaders?\b|\baccept=/i.test(text) && near(index + 1) ? [{ line: index + 1, text: snippet(source, index + 1) }] : [])).slice(0, 6);
  const accept = pick(ACCEPT);
  return accept.length ? { file, side, line: accept[0].line, accept, reject: pick(REJECT) } : null;
}

function matchLines(file, side, source, rules, skipLine) {
  const found = [];
  source.split(/\r?\n/).forEach((text, index) => {
    if (skipLine?.test(text)) return;
    for (const { kind, pattern } of rules) {
      if (pattern.test(text)) found.push({ kind, file, line: index + 1, side, text: snippet(source, index + 1) });
    }
  });
  return found;
}

const capPerKind = (items) => {
  const counts = {};
  return items.filter(({ kind }) => (counts[kind] = (counts[kind] || 0) + 1) <= MAX_PER_KIND);
};

/** Legal pages that exist as files: app/privacidade/page.tsx, content/termos.md. */
function legalPages(allFiles, sideOf) {
  const pages = [];
  for (const file of allFiles) {
    if (!PAGE_EXTENSIONS.test(file) || ["test", "docs", "database", "build"].includes(sideOf.get(file)?.side)) continue;
    if (/(^|\/)(docs?|components?|lib|utils|hooks|blog|posts?)\//i.test(file)) continue;
    const parts = file.replace(PAGE_EXTENSIONS, "").split("/");
    const last = parts.pop();
    const segment = /^(page|index|\+page)$/.test(last) ? parts.pop() ?? "" : last;
    const kind = legalKind(segment);
    if (kind) pages.push({ kind, file });
  }
  return pages;
}

/** Links to legal pages, and routes declared in code (<Route path="/termos">). */
function legalLinks(file, side, source, lineOf) {
  const found = [];
  for (const match of source.matchAll(/\b(href|to|url|path|link|slug)\s*[=:]\s*\{?\s*["'`]([^"'`\n]+)["'`]/gi)) {
    const segment = match[2].replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
    const kind = legalKind(segment.replace(/\.(html?|pdf|md)$/i, ""));
    if (kind) found.push({ kind, file, line: lineOf(match.index), side, target: match[2], isRoute: match[1].toLowerCase() === "path" });
  }
  return found;
}

/**
 * @param {object[]} classified files with side, from classifyFiles()
 * @param {string[]} allFiles every walked file
 * @param {object[]} packages packages with their libraries
 * @param {(file: string) => string | null} readSource
 */
export function collectLegal(classified, allFiles, packages, readSource) {
  const sideOf = new Map(classified.map((file) => [file.path, file]));
  const legal = { sells: { paymentLibraries: [...new Set(packages.flatMap((pkg) => pkg.libraries.payments))], recurringCharge: false }, brazil: [], trackers: [], consent: { libraries: [], banners: [] }, forms: [], company: [], pages: legalPages(allFiles, sideOf), links: [], billing: [] };

  const sources = [
    ...classified.filter(({ path, side }) => !["database", "test", "docs"].includes(side) && !path.endsWith(".py")).map(({ path, side }) => ({ path, side })),
    ...allFiles.filter((path) => TEXT_IN_JSON.test(path)).map((path) => ({ path, side: "text" })),
  ];
  for (const { path: file, side } of sources) {
    const original = readSource(file);
    if (original === null) continue;
    const source = withoutComments(original);
    const lines = source.split(/\r?\n/);
    const lineOf = lineFinder(source);

    const consentSignals = lines.flatMap((text, index) => (CONSENT_SIGNAL.test(text) ? [{ line: index + 1, text: snippet(source, index + 1) }] : [])).slice(0, 6);
    for (const { name, kind, pattern } of TRACKERS) {
      const hits = lines.flatMap((text, index) => (pattern.test(text) && !NOT_A_LOAD.test(text) ? [index + 1] : []));
      if (hits.length) legal.trackers.push({ name, kind, file, line: hits[0], lines: hits.slice(0, 6), side, text: snippet(source, hits[0]), consentSignals });
    }
    for (const [name, pattern] of Object.entries(CONSENT_LIBRARIES)) {
      const index = lines.findIndex((text) => pattern.test(text) && !NOT_A_LOAD.test(text));
      if (index >= 0) legal.consent.libraries.push({ name, file, line: index + 1 });
    }
    if (side === "build") continue; // configs load trackers, but have no screens

    const brazilLine = lines.findIndex((text) => BRAZIL.test(text));
    if (brazilLine >= 0) legal.brazil.push({ file, line: brazilLine + 1, text: snippet(source, brazilLine + 1) });
    legal.links.push(...legalLinks(file, side, source, lineOf));
    legal.company.push(...matchLines(file, side, source, COMPANY, /\bplaceholder\s*=|\bmask\s*=/i)
      .map((item) => (/0{2}\.?0{3}\.?0{3}\/0{4}-?0{2}|X{2}\.X{3}\.X{3}/i.test(item.text) ? { ...item, placeholder: true } : item)));
    legal.billing.push(...matchLines(file, side, source, BILLING, /^\s*import\b/));
    if (side === "text" || extensionOf(file) === ".py") continue;

    const form = formOf(file, side, source, lineOf);
    if (form) legal.forms.push(form);
    const banner = bannerOf(file, side, source);
    if (banner) legal.consent.banners.push(banner);
  }
  legal.brazil = legal.brazil.slice(0, 5);
  legal.company = capPerKind(legal.company);
  legal.links = capPerKind(legal.links);
  legal.billing = capPerKind(legal.billing);
  legal.sells.recurringCharge = legal.billing.some(({ kind }) => kind === "recurring-charge");
  return legal;
}
