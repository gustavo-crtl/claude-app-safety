---
id: S07
group: security
name_pt: Cupom 100 vezes
name_en: Using a coupon 100 times
name_classic_case: a coupon, voucher, gift code or invite used more times than allowed
name_generic_pt: Usar duas vezes ao mesmo tempo
name_generic_en: Using it twice at the same time
technical_pt: Condição de corrida (race condition)
technical_en: Race condition
severity: high
stacks: [all]
reviewer: money-input-reviewer
explained_link: null
---

## What to look for

Read-check-write sequences on limited resources: coupon uses, "one per person"
offers, stock, wallet balance, credits, free trials, referral bonuses, votes.
In `database.calls[]` look for a `select` of a counter or balance followed by an
`update`/`insert` of the same table in the same handler, and in the migrations
for `unique` constraints and functions (`rpc`) that do the work atomically.

## Exposed when

The code reads the current value, compares it in JavaScript/Python and then
writes the new value in a separate call, without a transaction with row lock,
without an atomic conditional update and without a unique constraint that
stops duplicates. Many simultaneous requests all pass the check before any of
them writes. Cite the read and the write lines (`lines`).

## Protected when

- an atomic statement does check and write together
  (`update coupons set uses = uses + 1 where id = $1 and uses < max_uses`,
  checking the affected row count), or
- a database function called by `rpc` does it inside one transaction with
  `select ... for update`, or
- a `unique` constraint (e.g. `unique (coupon_id, user_id)`) rejects the duplicate.
Cite the statement, function or constraint.

## Could not tell when

The logic is in a database function or constraint that is not in the
repository, or the code calls an external service that holds the counter.

## Not applicable when

Nothing in the app is limited per use, per person or by balance.

## Standard fix

- Make the check and the write one atomic operation (conditional `UPDATE ...
  WHERE uses < max_uses`, or a database function with a transaction).
- Add a `unique` constraint for "once per person".
- Decrement stock and balances with conditional updates, never read-then-write.

## Do not confuse with

- S10 (no limit on attempts): S07 is about simultaneous requests passing a check.
- S04 (client-supplied discount): a coupon value sent by the browser is S04.
