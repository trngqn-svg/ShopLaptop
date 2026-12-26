# Customers API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-26 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules 3, 4, 12 |

## Summary

The admin Customers pages: find a customer, and see who they are and what they bought. Read-only.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `listCustomers` | `GET /api/customers` | Admin | Search and sort customers with their order totals |
| `getCustomer` | `GET /api/customers/{id}` | Admin | One customer |

The orders of one customer come from `GET /api/orders?all=true&userId={id}`, a new filter in [orders.md](orders.md#operation-listorders-get-apiorders) (ORD-LIST-10 to 13), so they are not repeated here.

Out of scope for this version: editing, locking or deleting an account, resetting a password, granting roles, notes, sending email, export, a customer's reviews and favorites.

## Shared behaviour

**Who is a customer**: every account without the `Admin` role, also one that never ordered. An Admin account is not listed, and `getCustomer` returns 404 for it, even if it has placed orders.

**Numbers** use the same rules as the [dashboard](dashboard.md#shared-behaviour):

| Field | Orders that count |
|-------|-------------------|
| `orderCount`, `lastOrderAt` | Every status except `Cancelled` |
| `totalSpent` | `Delivered` only, from the recorded `total` of the orders |

**`createdAt` is new.** Accounts have no creation date today. A migration adds a nullable `CreatedAt` (UTC) to the user, set by `register` and by the admin seeder. Accounts that exist before the migration keep `null`, shown as "Unknown". No date is made up for them.

**Personal data**
- Only Admins can call these operations.
- Responses hold only the fields below. Never the password hash, tokens, login failures, favorites or anything about the chat, whose records are anonymous ([rule 13](../domain-model.md#business-rules)).
- The list has no pictures: 100 of them could be several MB. The page shows initials there.

## Schemas

```yaml
CustomerSummaryDto:      # list item
  type: object
  required: [id, fullName, email, phoneNumber, createdAt, orderCount, totalSpent, lastOrderAt]
  properties:
    id:          { type: string, example: "3f2b6c1e-..." }
    fullName:    { type: string, example: "Nguyen Van An" }
    email:       { type: string, example: "an@example.com" }
    phoneNumber: { type: [string, "null"], example: "0901234567", description: "From the profile, not from orders" }
    createdAt:   { type: [string, "null"], format: date-time, description: "null for accounts older than this field" }
    orderCount:  { type: integer, example: 3 }
    totalSpent:  { type: number, format: decimal, example: 107450000 }
    lastOrderAt: { type: [string, "null"], format: date-time, description: "null when orderCount is 0" }

CustomerDto:
  type: object
  required: [id, fullName, email, phoneNumber, createdAt, orderCount, totalSpent, lastOrderAt, avatar, ordersByStatus]
  properties:
    # every field of CustomerSummaryDto, plus:
    avatar:         { type: [string, "null"], description: "data URL, as in profile.md" }
    ordersByStatus: { type: object, example: { "Pending": 1, "Confirmed": 0, "Shipping": 0, "Delivered": 2, "Cancelled": 1 }, description: "Always all five statuses" }

PagedResult<CustomerSummaryDto>:   # shared paging shape from README.md
```

---

## Operation: `listCustomers` (GET /api/customers)

**Security:** `Admin`

**Request**

```yaml
parameters:
  - { name: page,      in: query, schema: { type: integer, minimum: 1, default: 1 } }
  - { name: pageSize,  in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
  - { name: q,         in: query, schema: { type: string, maxLength: 100 }, description: "Part of the name, email or phone number" }
  - { name: hasOrders, in: query, schema: { type: boolean }, description: "true = orderCount > 0, false = orderCount is 0, omitted = both" }
  - { name: sort,      in: query, schema: { type: string, enum: [newest, name_asc, orders_desc, spent_desc], default: newest } }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | always, even when empty | `PagedResult<CustomerSummaryDto>` |
| 400 | bad `page` / `pageSize`, unknown `sort`, or `q` over 100 characters | ProblemDetails + `errors.<param>` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |

```json
// 200 example
{
  "items": [{
    "id": "3f2b6c1e-...", "fullName": "Nguyen Van An", "email": "an@example.com", "phoneNumber": "0901234567",
    "createdAt": "2026-12-26T10:00:00Z", "orderCount": 3, "totalSpent": 107450000, "lastOrderAt": "2026-12-26T11:00:00Z"
  }],
  "page": 1, "pageSize": 20, "totalCount": 1
}
```

**Business rules**
- `q` is trimmed and matches case-insensitively. Blank means no search. `%` and `_` are ordinary characters.
- For the phone number, spaces, dots and dashes in `q` are ignored: "090 123" finds `0901234567`. A `q` of only such characters matches no phone number.
- `newest` puts unknown creation dates last. Ties in every sort are broken by `id`, so pages never overlap.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CUST-LIST-01 | a customer who just registered, no orders | an Admin GETs | 200, matches `CustomerSummaryDto`; `createdAt` ≈ now, `orderCount` = 0, `totalSpent` = 0, `lastOrderAt` and `phoneNumber` = null |
| CUST-LIST-02 | a customer with one order per status, totals 1000, 2000, 3000, 4000, 5000 in the order `Pending`, `Confirmed`, `Shipping`, `Delivered`, `Cancelled`, the cancelled one newest | GET | `orderCount` = 4, `totalSpent` = 4000, `lastOrderAt` = the date of the newest order that is not cancelled |
| CUST-LIST-03 | an Admin with an order, and a customer | GET | only the customer, `totalCount` = 1 |
| CUST-LIST-04 | customers "Nguyen Van An" (an@example.com, 0901234567) and "Tran Binh" (binh_1@example.com) | GET `?q=VAN AN`, `?q=BINH_1@`, `?q=090 123-4`, `?q=%`, `?q=  ` | An; Binh; An; nobody; both |
| CUST-LIST-05 | customer A with a `Pending` order, B with only a `Cancelled` one, C with none | GET `?hasOrders=true`, then `false` | A; then B and C |
| CUST-LIST-06 | customers registered at different times, one with unknown date, with different names, order counts and amounts spent | GET with each `sort`, and without | each in its order; without = `newest`, unknown date last |
| CUST-LIST-07 | three customers with the same creation date | GET `?pageSize=2`, then `&page=2` | 2 items, then 1, no customer twice, `totalCount` = 3 |
| CUST-LIST-08 | an Admin token | GET `?page=0`, `?pageSize=101`, `?sort=age`, `?q=` with 101 characters | 400 each time, with `errors.page`, `errors.pageSize`, `errors.sort`, `errors.q` |
| CUST-LIST-09 | — | GET with no token, then with a Customer token | 401, then 403 |

---

## Operation: `getCustomer` (GET /api/customers/{id})

**Security:** `Admin`

**Request**

```yaml
parameters:
  - { name: id, in: path, required: true, schema: { type: string } }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the customer exists | `CustomerDto` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no such account, or it is an Admin | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CUST-GET-01 | the customer of CUST-LIST-02, with a phone number and a picture | an Admin GETs | 200, the same numbers as in the list, each status = 1, the phone number, and `avatar` as they set it |
| CUST-GET-02 | a customer without orders or picture | GET | all five statuses are 0, `avatar` = null |
| CUST-GET-03 | another customer has orders | GET the first customer | the other's orders are not counted |
| CUST-GET-04 | a customer | GET | the body has exactly the fields of `CustomerDto` |
| CUST-GET-05 | an Admin token | GET an unknown id, then the Admin's own id | 404 both times |
| CUST-GET-06 | — | GET with no token, then with the customer's own token | 401, then 403 |

---

## Open questions

None. Decided by the owner on 2026-12-26:

1. **The creation date is stored from now on.** It needs a migration, and every account made before it has no date for good.
2. **Read-only.** Locking an account changes security behaviour (it must also end running sessions and decide what happens to open orders), so it would get its own contract.
3. **Admin accounts are left out**, also when an Admin has ordered something. Their orders still show on the Orders page and in the revenue.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-26 | Initial contract, `Approved` | the `test(customers)` commit |
