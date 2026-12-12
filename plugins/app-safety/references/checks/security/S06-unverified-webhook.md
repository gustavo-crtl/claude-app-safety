---
id: S06
group: security
name_pt: Fingir o Pix pago
name_en: Faking a paid Pix
name_classic_case: a payment webhook for Pix (Mercado Pago, Asaas, Efí, Pagar.me, PagSeguro or any gateway that takes Pix)
name_generic_pt: Fingir o pagamento
name_generic_en: Faking a payment
technical_pt: Webhook sem verificação de assinatura
technical_en: Unverified webhook signature
severity: critical
stacks: [all]
reviewer: money-input-reviewer
explained_link: null
---

## What to look for

- `webhooks[]`: path, `gateways` (Stripe, Mercado Pago, Asaas, Efí, Pagar.me,
  PagSeguro, Hotmart, Kiwify), `signals.signature`, `signals.paymentLookup`,
  `signals.rawBody`, `signals.idempotency`, `updatesOrderOrPlan`.
- Read the handler: what it trusts from the body, and what it changes (order
  paid, plan premium, credits added, access released).

## Exposed when

The handler changes an order, plan, credits or access based only on the request
body, with **no** signature check **and no** lookup of the payment in the
gateway API. Cite the line that changes the state and say which signals are
missing. Also exposed: a signature "check" that compares a header with a
constant in the code, or that is computed but never enforced.

Gateway notes:
- Stripe: `stripe.webhooks.constructEvent(rawBody, signature, secret)` on the
  **raw** body. Parsing JSON first breaks the check; a handler that verifies the
  parsed body is not verified.
- Mercado Pago: `x-signature` with the webhook secret, or fetch the payment by
  id (`payment.get`) and use the status from that response.
- Asaas: the `asaas-access-token` header compared with the token you set.
- Hotmart: the `hottok` / `X-Hotmart-Hottok` value. Kiwify: the `signature` query parameter (HMAC).
- Efí, Pagar.me, PagSeguro: mTLS, HMAC or a lookup of the charge in the API.

## Protected when

The signature is verified with the gateway secret before any state change, or
the handler ignores the body's status and fetches the payment from the gateway
API by id. Cite the verification or lookup line. Idempotency is a bonus: its
absence alone does not make the finding exposed, but mention it in `fix`.

## Could not tell when

Verification happens in a proxy, an API gateway or another service not in this
repository, or the handler forwards the event elsewhere.

## Not applicable when

`webhooks[]` is empty and no payment library is present.

## Standard fix

1. Verify the signature with the gateway's webhook secret, using the raw body.
2. Before releasing anything, confirm the payment by id in the gateway API.
3. Store processed event ids and ignore repeats (idempotency).
4. Keep the secret only on the server (see S03).

## Do not confuse with

- S08 (premium checked only in the browser): an unverified webhook that sets
  `plan = premium` is S06; mention S08 only if the plan is also checked client-side.
