# Promotions API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-26 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules 1–4, 7, 12, 14 |

## Summary

Discount codes. An Admin creates a code such as `TET2027`; a customer types it at checkout and pays less. Discounts on a single product already exist as sales ([products.md](products.md)) and are not changed.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `listPromotions` | `GET /api/promotions` | Admin | Search and filter codes |
| `getPromotion` | `GET /api/promotions/{id}` | Admin | One code |
| `createPromotion` | `POST /api/promotions` | Admin | Add a code |
| `updatePromotion` | `PUT /api/promotions/{id}` | Admin | Change everything except the code itself |
| `deletePromotion` | `DELETE /api/promotions/{id}` | Admin | Remove a code no order has used |
| `previewPromotion` | `POST /api/promotions/preview` | Customer | What a code would take off this cart, before ordering |

The code is charged by `createOrder`, see [orders.md](orders.md#promotion-codes) (ORD-PROMO-01 to 12).

Out of scope for this version: a public list of codes, codes for chosen products, brands, categories or customers, several codes on one order, free shipping (shipping is free already), automatic discounts without a code, sending codes by email, bulk generation.

## Shared behaviour

**Code**: 3–20 characters, letters `A–Z`, digits and `-`. Trimmed, never case-sensitive, stored and returned in upper case. Unique. It cannot be changed later: customers have already been told it.

**Discount**
- `Percent`: `value` is a whole number from 1 to 100. The discount is `subtotal × value / 100`, rounded **down** to a whole đồng, and at most `maxDiscount` when that is set.
- `Amount`: `value` is a whole amount in VND. `maxDiscount` must be null.
- The discount is never more than the subtotal, so a total is never negative. It can be 0.
- The subtotal is `Σ finalPrice × quantity`: a code also works on products that are on sale.

**Conditions**, checked in this order by the server's clock. The first one that fails is reported as 409, `title` = "This code cannot be used.", with the extension `reasonCode`:

| `reasonCode` | Meaning |
|--------------|---------|
| `Unknown` | no such code, it is turned off, or it has not started. All three look the same, so an upcoming code is not revealed |
| `Expired` | `endsAt` has passed |
| `UsedUp` | `usedCount` has reached `usageLimit` |
| `AlreadyUsed` | this customer has another order with the code that is not cancelled. **Each customer can use a code once** |
| `MinimumNotMet` | the subtotal is below `minSubtotal`. The extension `minSubtotal` holds that amount |

**Uses**: `usedCount` is the number of orders with the code that are not cancelled. It goes up in the same transaction that creates the order and down in the one that cancels it, so two customers racing for the last use never both get it.

**Changing a code never changes existing orders.** They keep their own copy of the code and the discount.

**`status`** is computed when read, the first that applies: `Disabled` (`isActive` = false), `Expired`, `Scheduled` (not started), `UsedUp`, `Active`.

## Schemas

```yaml
PromotionType:
  type: string
  enum: [Percent, Amount]

PromotionStatus:
  type: string
  enum: [Disabled, Expired, Scheduled, UsedUp, Active]

PromotionDto:
  type: object
  required: [id, code, type, value, maxDiscount, minSubtotal, startsAt, endsAt, usageLimit, usedCount, isActive, status, createdAt]
  properties:
    id:          { type: integer }
    code:        { type: string, example: "TET2027" }
    type:        { $ref: PromotionType }
    value:       { type: number, format: decimal, example: 10, description: "Percent, or VND" }
    maxDiscount: { type: [number, "null"], format: decimal, example: 2000000 }
    minSubtotal: { type: [number, "null"], format: decimal, example: 15000000 }
    startsAt:    { type: [string, "null"], format: date-time, description: "null = at once" }
    endsAt:      { type: [string, "null"], format: date-time, description: "null = no end" }
    usageLimit:  { type: [integer, "null"], description: "null = no limit" }
    usedCount:   { type: integer }
    isActive:    { type: boolean }
    status:      { $ref: PromotionStatus }
    createdAt:   { type: string, format: date-time }

UpdatePromotionRequest:
  type: object
  required: [type, value, isActive]
  properties:
    type:        { $ref: PromotionType }
    value:       { type: number, description: "Percent: whole, 1–100. Amount: whole VND, 1–999999999" }
    maxDiscount: { type: [number, "null"], description: "Whole VND, 1–999999999. Percent only" }
    minSubtotal: { type: [number, "null"], description: "Whole VND, 1–999999999" }
    startsAt:    { type: [string, "null"], format: date-time, description: "With an offset, as for sales" }
    endsAt:      { type: [string, "null"], format: date-time, description: "With an offset. After startsAt when both are set" }
    usageLimit:  { type: [integer, "null"], minimum: 1 }
    isActive:    { type: boolean }

CreatePromotionRequest:    # UpdatePromotionRequest plus:
  required: [code]
  properties:
    code: { type: string }

PreviewPromotionRequest:
  type: object
  required: [code, items]
  properties:
    code:  { type: string }
    items: { description: "Exactly the items of CreateOrderRequest, with the same rules" }

PromotionPreviewDto:
  type: object
  required: [code, subtotal, discount, total]
  properties:
    code:     { type: string, example: "TET2027" }
    subtotal: { type: number, format: decimal, example: 30000000 }
    discount: { type: number, format: decimal, example: 2000000 }
    total:    { type: number, format: decimal, example: 28000000, description: "subtotal − discount. Send it as expectedTotal when ordering" }
```

All Admin operations: no / invalid token → 401, not Admin → 403.

---

## Operation: `listPromotions` (GET /api/promotions)

Newest first (`createdAt` descending, then `id` descending).

**Security:** `Admin`

```yaml
parameters:
  - { name: page,     in: query, schema: { type: integer, minimum: 1, default: 1 } }
  - { name: pageSize, in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
  - { name: q,        in: query, schema: { type: string, maxLength: 100 }, description: "Part of the code, never case-sensitive. Blank = no filter" }
  - { name: status,   in: query, schema: { $ref: PromotionStatus } }
```

| Status | When | Body |
|--------|------|------|
| 200 | always, even when empty | `PagedResult<PromotionDto>` |
| 400 | bad `page` / `pageSize`, unknown `status`, `q` over 100 characters | ProblemDetails + `errors.<param>` |

| ID | Given | When | Then |
|----|-------|------|------|
| PROMO-LIST-01 | three codes | an Admin GETs | 200, newest first, each matches `PromotionDto` |
| PROMO-LIST-02 | one code per status, and one that is disabled, expired and used up at once | GET with each `status` | the matching ones; the last code only under `Disabled` |
| PROMO-LIST-03 | codes TET2027 and SALE-10 | GET `?q=tet`, `?q=e-1`, `?q=%` | the first; the second; nothing |
| PROMO-LIST-04 | three codes | GET `?page=2&pageSize=2` | the oldest one, `totalCount` = 3 |
| PROMO-LIST-05 | — | GET `?page=0`, `?pageSize=101`, `?status=Lost`, `?q=` with 101 characters | 400 with that field |
| PROMO-LIST-06 | — | every Admin operation with no token, then with a Customer token | 401, then 403, nothing changed |

---

## Operation: `getPromotion` (GET /api/promotions/{id})

**Security:** `Admin`. 200 `PromotionDto`, 404 when there is none.

| ID | Given | When | Then |
|----|-------|------|------|
| PROMO-GET-01 | a code | GET it, then an unknown id | 200 with the body of the create response; 404 |

---

## Operation: `createPromotion` (POST /api/promotions)

**Security:** `Admin`. Body: `CreatePromotionRequest`.

| Status | When | Body |
|--------|------|------|
| 201 | created | `PromotionDto`, `Location: /api/promotions/{id}` |
| 400 | a field fails its rule | ProblemDetails + `errors.<field>` |
| 409 | the code exists | ProblemDetails, `title` = "Code already exists." |

| ID | Given | When | Then |
|----|-------|------|------|
| PROMO-CREATE-01 | — | POST every field, code `" tet2027 "`, dates with `+07:00` | 201, code `TET2027`, dates in UTC, `usedCount` = 0, `Location` resolves to the same body |
| PROMO-CREATE-02 | — | POST only `code`, `type`, `value`, `isActive` | 201, the other settings null, `status` = `Active` |
| PROMO-CREATE-03 | — | POST codes `AB`, 21 characters, `TET 2027`, `TẾT`, missing | 400 `errors.code` each time |
| PROMO-CREATE-04 | — | POST `Percent` with 0, 101, 10.5; `Amount` with 0, 1000.5, 1000000000; missing value; type `Free` and missing | 400, `errors.value`, or `errors.type` for the last two |
| PROMO-CREATE-05 | — | POST `Amount` with a `maxDiscount`; `maxDiscount` 0; `minSubtotal` 0; `usageLimit` 0; missing `isActive` | 400 with that field |
| PROMO-CREATE-06 | — | POST `endsAt` = `startsAt`; a date without an offset | 400 `errors.endsAt`; 400 with that date |
| PROMO-CREATE-07 | TET2027 exists | POST `tet2027`; also two new equal codes at the same time | 409; exactly one 201 and one 409 |

---

## Operation: `updatePromotion` (PUT /api/promotions/{id})

Replaces all settings. `code`, `usedCount` or any other field in the body is ignored. A `usageLimit` below `usedCount` is allowed and makes the code `UsedUp`.

**Security:** `Admin`. Body: `UpdatePromotionRequest`. 200 `PromotionDto`, 400 as for create, 404.

| ID | Given | When | Then |
|----|-------|------|------|
| PROMO-UPDATE-01 | a code used once | PUT other settings, plus another `code` and `usedCount` | 200, settings changed, code and `usedCount` unchanged |
| PROMO-UPDATE-02 | an order with 10% off | PUT the code to 50% and `isActive` = false, then GET the order | the order's `discount` and `total` unchanged |
| PROMO-UPDATE-03 | a code | PUT `value` = 0; PUT an unknown id | 400, nothing changed; 404 |

---

## Operation: `deletePromotion` (DELETE /api/promotions/{id})

**Security:** `Admin`. 204, 404, or 409 `title` = "This code has been used. Turn it off instead." when any order has it, cancelled ones included.

| ID | Given | When | Then |
|----|-------|------|------|
| PROMO-DELETE-01 | an unused code | DELETE, then GET, then DELETE | 204, 404, 404 |
| PROMO-DELETE-02 | a code whose only order was cancelled | DELETE | 409, the code still exists |

---

## Operation: `previewPromotion` (POST /api/promotions/preview)

Computes the discount from current prices. Writes nothing and reserves nothing: `createOrder` checks everything again. Stock is not checked here.

**Security:** `Customer` (any logged-in user). Guests cannot try codes; checkout needs a login anyway.

| Status | When | Body |
|--------|------|------|
| 200 | the code can be used for these items | `PromotionPreviewDto` |
| 400 | blank `code`, or `items` break the rules of `createOrder` | ProblemDetails + `errors` |
| 401 | no / invalid token | — |
| 409 | a [condition](#shared-behaviour) fails | ProblemDetails, `title` = "This code cannot be used.", `reasonCode`, `minSubtotal` for `MinimumNotMet` |

| ID | Given | When | Then |
|----|-------|------|------|
| PROMO-PREVIEW-01 | P1 at 10000000 on sale for 9999999, 10% off | POST P1 × 1 with the code in lower case, plus a made-up `price` | 200, `subtotal` = 9999999, `discount` = 999999, `total` = 9000000; `usedCount` unchanged |
| PROMO-PREVIEW-02 | 10% off with `maxDiscount` 500000; 300000 off; 99999999 off; 100% off | POST P1 at 10000000 with each | discounts 500000; 300000; 10000000; 10000000 |
| PROMO-PREVIEW-03 | an unknown, a disabled and a scheduled code | POST each | 409 `Unknown` with identical bodies |
| PROMO-PREVIEW-04 | codes that end now or ended, are used up, were used by this customer, need more than the subtotal | POST each | 409 with `Expired`, `UsedUp`, `AlreadyUsed`, `MinimumNotMet` + `minSubtotal` |
| PROMO-PREVIEW-05 | a code whose `startsAt` has just passed and whose `minSubtotal` equals the subtotal | POST | 200 |
| PROMO-PREVIEW-06 | — | POST a blank code; no items; a hidden product; no token | 400 `errors.code`, `errors.items`, `errors["items[0].productId"]`; 401 |

---

## Client requirements

- The code field is on the checkout page. After "Apply", the summary shows the subtotal, the code with its discount, and the new total. The customer can remove the code.
- When a code stops working while ordering, nothing is ordered: show the reason, remove the code and show the full total, so the customer decides again.
- Order pages of customers and Admins show the subtotal, the code and the discount.

## Open questions

None. Decided by the owner on 2026-12-26:

1. **A customer can use a code once**, and a cancelled order gives the use back. One person can still register several accounts, so set `usageLimit` for generous codes.
2. **A code also works on products that are on sale**, on top of the sale price. `minSubtotal` and `maxDiscount` keep it in hand.
3. **One code per order.**

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-26 | Initial contract, approved | the `test(promotions)` commit |
