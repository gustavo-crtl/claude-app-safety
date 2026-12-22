---
id: L06
group: legal
name_pt: Assinatura que renova calada
name_en: A subscription that renews in silence
technical_pt: Renovação automática sem aviso ou sem cancelamento
technical_en: Automatic renewal without notice or without a way to cancel
severity: high
stacks: [all]
sources: [cdc, d7962]
reviewer: legal-reviewer
explained_link: null
---

## What to look for

- `legal.billing[]`: `recurring-charge` (the code that charges every month or
  year), `recurring-price`, `renewal-notice`, `trial`, `cancel`, `withdrawal`.
- The page where the person subscribes: does it show the price, how often it is
  charged, and that it renews by itself? For a free trial, the date and the
  price of the first charge?
- A way to cancel that a customer can reach: a cancel button, the gateway's
  customer portal, or at least a contact that says it handles cancellations.

## Exposed when

There is a recurring charge, the subscription page is in the code, and:

- the page does not say that it renews or how often it charges; or
- a free trial becomes paid and the page does not say so; or
- there is no way to cancel anywhere: no button, no portal, no instruction.

Cite the subscribe button or the price, and in `searched` say where you looked.

## Protected when

The page says the price, the period and that it renews, **and** there is a way
to cancel. Cite both.

## Could not tell when

- The offer page is on another platform (Hotmart, Kiwify, a payment link).
- The gateway's own checkout shows the renewal, but your page does not. Say what
  the gateway page needs to show.
- The plan text comes from a database or a CMS.

## Not applicable when

Nothing is charged more than once.

## Legal basis

- `cdc`, art. 6, III, and art. 31: clear and visible information, price included.
- `cdc`, art. 46: a contract does not bind a consumer who could not know its
  content beforehand.
- `d7962`, art. 4, I and V: a summary before the purchase, and electronic
  service that can handle a cancellation.
- `cdc`, art. 49, and `d7962`, art. 5: 7 days to withdraw from an online
  purchase, with the same tool used to buy.

No rule above asks for a cancel **button**: recommend it, do not call it
mandatory. The bill in `legal-rules.md` is not in force.

## Standard fix

- Next to the subscribe button: "R$ 29 per month, renews automatically, cancel
  whenever you want".
- Turn on the gateway's customer portal, or add "Cancel subscription" to the
  account page.
- Send a message before a trial ends and before a yearly renewal.
- Say how to use the 7-day right of withdrawal.

## Do not confuse with

- A one-time payment in installments ("12x de R$ 10"): that does not renew.
- S08 (paid features checked on the server): that is access, not information.
- "Refund" in an admin route: that is not information for the customer.
