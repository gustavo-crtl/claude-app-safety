---
id: S04
group: security
name_pt: Mudar o preço
name_en: Changing the price
technical_pt: Confiar no valor vindo do cliente
technical_en: Trusting client-supplied prices
severity: critical
stacks: [all]
reviewer: money-input-reviewer
explained_link: null
---

## What to look for

- Routes tagged `money` (checkout, payment, order, cart, subscribe, credits)
  and Server Actions that create orders or payment sessions.
- Fields from the request used as money: `price`, `amount`, `total`,
  `unit_amount`, `value`, `valor`, `preco`, `discount`, `plan_price`,
  `credits`, and arrays of items carrying prices.
- Where they go: payment SDK calls (`checkout.sessions.create`,
  `paymentIntents.create`, Mercado Pago `preference.create`, Pix charges),
  order inserts (`database.calls[]` with `insert` on orders/payments).

## Exposed when

An amount that the customer can change in the request is charged by the gateway
or saved as the order total, without being recomputed from the database or the
gateway's price catalog. Includes discounts or coupons applied by a percentage
sent from the browser. Cite the line where the client value is used.

## Protected when

The server receives only product ids and quantities, loads prices from the
database (or uses the gateway's price ids, like Stripe `price: "price_..."`),
and computes the total itself. Cite the price lookup.

## Could not tell when

The amount is passed to another service of yours that is not in this
repository, or the gateway receives only an id whose price is configured in the
gateway dashboard.

## Not applicable when

The app takes no payments and stores no money values.

## Standard fix

- Accept only `productId` and `quantity` from the browser; look up the price in
  the database on the server; compute the total on the server.
- Prefer the gateway's price catalog (Stripe `price` ids, fixed products in
  Hotmart/Kiwify) over sending raw amounts.
- Validate the coupon on the server (see S07 for concurrent use).

## Do not confuse with

- S05 (negative or absurd quantities): S04 is about the price itself.
- Showing a price in the browser is fine; charging it without recomputing is not.
