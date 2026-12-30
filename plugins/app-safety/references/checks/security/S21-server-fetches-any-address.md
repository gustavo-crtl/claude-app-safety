---
id: S21
group: security
name_pt: O servidor abre qualquer link
name_en: A server that opens any link
technical_pt: SSRF (o servidor busca um endereço escolhido pelo usuário)
technical_en: SSRF (Server-Side Request Forgery)
severity: high
severity_rule: critical when the answer of the request goes back to the user and nothing limits the address
stacks: [all]
reviewer: money-input-reviewer
explained_link: null
---

## What to look for

- `outbound[]`: requests made by the server to an address that is not fixed in
  the code. Typical features: import from a link, link preview, photo by URL,
  webhook address typed by the customer, PDF or screenshot of a page.
- Where the address comes from: request body, query, a database column that
  users fill in.
- `outbound[].guards`: lines of the same file with a list of allowed hosts
  (`hostCheck`), a check of private addresses (`privateAddressCheck`) and
  control of redirects (`redirectControl`). Empty lists are strong evidence, but
  follow the helpers the handler calls.

## Exposed when

A person who uses the app chooses the address, or its host, and the server
opens it with no list of allowed hosts and no block for private and internal
addresses. The server can then reach places that only it should see: the
hosting's internal services, a database panel, another machine of the network.

Also exposed when the check is only on the text of the address (starts with
`https`, contains the name of a site) and the final host is still free, or when
the first address is checked and redirects are followed without a new check.

Cite the line of the request. In `also`, cite where the address comes in.
**Critical** when the content of the answer goes back to the user.

## Protected when

- the host is compared with a fixed list, exactly, and redirects are refused or
  checked again; or
- the address is resolved, private and internal ranges are refused, and the
  connection uses the checked address; or
- the user chooses only an id or a path, and the host is fixed in the code.

Cite the line of the check.

## Could not tell when

The request goes through a proxy or service that may filter addresses and its
configuration is not in the repository.

## Not applicable when

The server makes no requests, or every address is fixed in the code or in the
environment. A request made by the browser is not this flaw.

## Standard fix

- When the sites are known, keep a list of allowed hosts and compare the exact
  host. This is the simplest and strongest option.
- When any site must work: accept only `https`, resolve the name, refuse
  private, local and link-local addresses, connect to the address that was
  checked, and refuse redirects or check each one again.
- Set a time limit and a maximum size, and return only the fields the page needs.

## Do not confuse with

- S05 (a number or text without validation): an address the server opens is S21.
- S06 (the webhook the app receives): S21 is about requests the app sends.
- S19 (the file itself): a photo by URL may have both flaws, each with its line.
