---
id: S12
group: security
name_pt: Script no usuário
name_en: Script in the user's content
technical_pt: XSS (cross-site scripting)
technical_en: XSS (cross-site scripting)
severity: high
stacks: [all]
reviewer: secrets-injection-reviewer
explained_link: null
---

## What to look for

- `rawHtml[]`: every sink (`dangerouslySetInnerHTML`, `innerHTML`,
  `insertAdjacentHTML`, `document.write`, `v-html`, `set:html`, `{@html}`,
  `|safe`, `Markup()`, `mark_safe`, `<%-`, `{{{ }}}`, Markdown rendered to HTML)
  and `sanitizerInFile`.
- Where the inserted value comes from: user-written content (reviews,
  comments, profile fields, messages, file names), query strings, AI output,
  third-party APIs. Follow the variable back to its source.
- `href={userValue}` / `src={userValue}` with user-controlled URLs (`javascript:` links).

## Exposed when

Content written by users (or by an AI from user input, or taken from the URL)
reaches a raw HTML sink without sanitization. Database columns named `*_html`
that users can insert (check the insert policy or route) count as user content.
Cite the sink line and name the source.

## Protected when

The value is sanitized before insertion (DOMPurify, sanitize-html, bleach, nh3)
with a safe configuration, or the sink only receives content written by the
site owner (constants, Markdown files in the repository, CMS content edited
only by admins). Cite the sanitizer or the source.

## Could not tell when

The source of the value is not visible in the code (comes from another service
or a table whose write rules are not in the repository).

## Not applicable when

`rawHtml[]` is empty and no user-controlled URL is used in `href`/`src`.

## Standard fix

- Render user content as text (React, Vue, Svelte and Astro escape it by default).
- When HTML is needed (rich text, Markdown), sanitize with DOMPurify or
  sanitize-html on the server or right before rendering; allow only the tags you use.
- Accept only `http(s)` URLs in user-provided links.
- Add a Content Security Policy as a second barrier.

## Do not confuse with

- Sinks fed only by the owner's own content (blog posts from Markdown files,
  fixed SVG icons): protected, not exposed.
