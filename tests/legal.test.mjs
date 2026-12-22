// Evidence for the legal checks: collected only with { legal: true }.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/app-safety/scripts/lib/inventory.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

const NEXT = { "package.json": { dependencies: { next: "15.0.0", react: "19.0.0" } } };
function legalOf(files, base = NEXT) {
  const root = makeProject({ ...base, ...files });
  try {
    return buildInventory(root, { git: false, legal: true }).legal;
  } finally {
    cleanup(root);
  }
}

test("the legal part is only there when asked", () => {
  const root = makeProject(NEXT);
  try {
    assert.equal("legal" in buildInventory(root, { git: false }), false);
    assert.equal("legal" in buildInventory(root, { git: false, legal: true }), true);
  } finally {
    cleanup(root);
  }
});

test("trackers: kind, line and consent signals in the same file", () => {
  const legal = legalOf({
    "app/layout.tsx": [
      'import { Analytics } from "@vercel/analytics/react";',
      '<Script src="https://connect.facebook.net/en_US/fbevents.js" />',
      '<Script src="https://www.googletagmanager.com/gtag/js?id=G-ABC1234567" />',
    ].join("\n"),
    "components/Pixel.tsx": '"use client";\nif (localStorage.getItem("cookie-consent") === "yes") {\n  ttq.load("X");\n}',
    "app/gtm.tsx": '<GoogleTagManager gtmId="GTM-ABCD12" />',
  });
  assert.deepEqual(legal.trackers.map((t) => `${t.file}:${t.line} ${t.name} ${t.kind} consent=${t.consentSignals.map((s) => s.line).join(",")}`).sort(), [
    "app/gtm.tsx:1 Google Tag Manager tag-manager consent=",
    "app/layout.tsx:1 Vercel Analytics cookieless consent=",
    "app/layout.tsx:2 Meta Pixel ads consent=",
    "app/layout.tsx:3 Google Analytics analytics consent=",
    "components/Pixel.tsx:3 TikTok Pixel ads consent=2",
  ]);
});

test("trackers: comments, CSP and preconnect do not load anything", () => {
  const legal = legalOf({
    "app/layout.tsx": [
      '// <Script src="https://connect.facebook.net/en_US/fbevents.js" />',
      '{/* <Script src="https://static.hotjar.com/c/hotjar.js" /> */}',
      '<link rel="preconnect" href="https://www.google-analytics.com" />',
    ].join("\n"),
    "public/old.html": '<!--\n<script src="https://connect.facebook.net/x.js"></script>\n-->',
    "next.config.mjs": 'const csp = "script-src https://www.googletagmanager.com/gtag";\nconst globs = ["src/**/*.ts"];',
  });
  assert.deepEqual(legal.trackers, []);
});

test("cookie banner: accept and reject buttons, and consent libraries", () => {
  const legal = legalOf({
    "components/CookieBanner.tsx": '"use client";\n<p>Usamos cookies.</p>\n<button className="primary">Aceitar</button>',
    "components/FullBanner.tsx": '"use client";\n<p>We use cookies.</p>\n<button>Accept all</button>\n<button>Reject</button>',
    "app/api/session/route.ts": 'import { cookies } from "next/headers";\nconst accept = request.headers.get("accept");',
    "app/layout.tsx": '<Script src="https://consent.cookiebot.com/uc.js" />',
  });
  assert.deepEqual(legal.consent.banners.map((b) => `${b.file} accept=${b.accept.map((a) => a.line)} reject=${b.reject.map((r) => r.line)}`), [
    "components/CookieBanner.tsx accept=3 reject=",
    "components/FullBanner.tsx accept=3 reject=4",
  ]);
  assert.deepEqual(legal.consent.libraries, [{ name: "Cookiebot", file: "app/layout.tsx", line: 1 }]);
});

test("forms: kinds of personal data, across lines, form libraries and v-model", () => {
  const legal = legalOf({
    "components/Signup.tsx": [
      '"use client";',
      "<form>",
      "  <input",
      '    name="email"',
      "    onChange={(e) => e.target.value.length > 3 && save(e)}",
      "    required",
      "  />",
      '  <input {...register("birthDate")} type="date" />',
      '  <Input name="cpf" placeholder="000.000.000-00" />',
      "  <input value={query} />",
      '  <input type="hidden" name="phone" />',
      "</form>",
    ].join("\n"),
    "components/Lead.vue": '<input v-model="form.telefone">',
  });
  const [lead, signup] = legal.forms;
  assert.deepEqual(lead.fields.map((f) => f.kind), ["phone"]);
  assert.equal(signup.line, 2);
  assert.deepEqual(signup.fields.map((f) => [f.line, f.kind, f.sensitive, f.required]), [
    [3, "email", false, true],
    [8, "birthdate", true, false],
    [9, "cpf", true, false],
    [10, null, false, false],
  ]);
});

test("checkboxes: checked in the tag or in the state, and what they are for", () => {
  const legal = legalOf({
    "components/A.tsx": [
      '"use client";',
      "const [newsletter, setNewsletter] = useState(true);",
      "const [terms, setTerms] = useState(false);",
      "<label><input type=\"checkbox\" checked={newsletter} onChange={toggle} /> Quero receber ofertas</label>",
      '<label><input type="checkbox" checked={terms} required /> Li os termos</label>',
    ].join("\n"),
    "components/B.tsx": '"use client";\n<label><Checkbox name="news" defaultChecked /> Newsletter</label>',
    "components/D.tsx": '"use client";\n<input type="checkbox" id="promo" checked={true} />\n<label htmlFor="promo">Ofertas</label>\n<input type="checkbox" id="ok" />\n<label htmlFor="ok">Termos</label>',
    "components/C.tsx": '"use client";\nuseForm({ defaultValues: { marketing: true } });\n<br />\n<input type="checkbox" {...register("marketing")} />',
  });
  const rows = legal.forms.flatMap((form) => form.checkboxes.map((box) => `${form.file}:${box.line} pre=${box.preCheckedLine} req=${box.required} ${box.purposes.join("+")}`));
  assert.deepEqual(rows, [
    "components/A.tsx:4 pre=2 req=false marketing",
    "components/A.tsx:5 pre=null req=true terms-or-privacy",
    "components/B.tsx:2 pre=2 req=false marketing",
    "components/C.tsx:4 pre=2 req=false marketing",
    "components/D.tsx:2 pre=2 req=false marketing",
    "components/D.tsx:4 pre=null req=false terms-or-privacy",
  ]);
});

test("company data: CNPJ (old and new format), placeholders, and a CPF never leaves the code", () => {
  const legal = legalOf({
    "components/Footer.tsx": [
      "<p>Loja Exemplo LTDA, CNPJ 12.345.678/0001-95</p>",
      "<p>12.ABC.345/01DE-35</p>",
      "<p>Rua das Flores, 100</p>",
      '<a href="mailto:contato@example.com">Contato</a>',
      "<p>CNPJ 00.000.000/0000-00</p>",
      "<p>Maria MEI, CPF 123.456.789-09</p>",
    ].join("\n"),
    "components/Form.tsx": '<input name="cnpj" placeholder="CNPJ 12.345.678/0001-95" />',
  });
  assert.deepEqual(legal.company.map((c) => `${c.line} ${c.kind}${c.placeholder ? " placeholder" : ""}`), [
    "1 cnpj", "1 legal-name", "2 cnpj", "3 address", "4 contact", "5 cnpj placeholder", "6 legal-name",
  ]);
  assert.ok(legal.company.every((c) => c.file === "components/Footer.tsx"));
  assert.doesNotMatch(JSON.stringify(legal), /123\.456\.789-09/);
});

test("legal pages and links: cookies are not privacy, components and blog posts are not pages", () => {
  const legal = legalOf({
    "app/privacidade/page.tsx": "",
    "app/politica-de-cookies/page.tsx": "",
    "content/termos-de-uso.md": "",
    "components/PrivacyBadge.tsx": "",
    "src/content/blog/lgpd-privacidade.md": "",
    "components/Footer.tsx": '<Link href="/privacidade">Privacidade</Link>\n<a href="https://example.com/terms?x=1">Terms</a>\n<a href="/precos">Preços</a>',
    "src/App.tsx": '<Route path="/politica-de-privacidade" element={<P />} />',
  });
  assert.deepEqual(legal.pages.map((p) => `${p.kind} ${p.file}`).sort(), [
    "cookies app/politica-de-cookies/page.tsx",
    "privacy app/privacidade/page.tsx",
    "terms content/termos-de-uso.md",
  ]);
  assert.deepEqual(legal.links.map((l) => `${l.kind} ${l.file}:${l.line} route=${l.isRoute}`), [
    "privacy components/Footer.tsx:1 route=false",
    "terms components/Footer.tsx:2 route=false",
    "privacy src/App.tsx:1 route=true",
  ]);
});

test("billing: recurring charge, renewal notice and cancel path, also in locale files", () => {
  const legal = legalOf({
    "app/api/checkout/route.ts": 'await stripe.checkout.sessions.create({ mode: "subscription" });',
    "app/precos/page.tsx": "<p>R$ 29,90/mês</p>\n<p>Cancele quando quiser</p>",
    "messages/pt.json": { plan: "A assinatura renova automaticamente todo mês." },
    "app/pay/page.tsx": 'const mode = "payment";',
  }, { "package.json": { dependencies: { next: "15.0.0", stripe: "17.0.0" } } });
  assert.deepEqual(legal.billing.map((b) => `${b.kind} ${b.file}:${b.line}`).sort(), [
    "cancel app/precos/page.tsx:2",
    "recurring-charge app/api/checkout/route.ts:1",
    "recurring-price app/precos/page.tsx:1",
    "renewal-notice messages/pt.json:2",
  ]);
  assert.deepEqual(legal.sells, { paymentLibraries: ["Stripe"], recurringCharge: true });
  assert.equal(legal.brazil[0].file, "app/precos/page.tsx");
});
