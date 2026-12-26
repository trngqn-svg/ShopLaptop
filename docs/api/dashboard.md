# Dashboard API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-26 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules 3, 4, 9, 12 |

## Summary

The numbers on the admin home page: what needs attention now, and how the shop sold over the last days. Read-only, computed from existing data. No new table or migration.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `getDashboard` | `GET /api/dashboard` | Admin | Everything the page shows, except the latest orders |

The latest orders come from `GET /api/orders?all=true&pageSize=5` ([orders.md](orders.md#operation-listorders-get-apiorders)), so they are not repeated here.

Out of scope for this version: comparison with the previous period, custom date ranges, profit (products have no cost price), new customers (accounts have no creation date), chat statistics (nothing is stored yet), export.

## Shared behaviour

**Two parts**
- `attention` is the situation **now**. It does not depend on `days`.
- `sales` covers the orders **placed** in the last `days` days, today included.

**Days are Vietnam days** (UTC+7). An order placed at 17:00 UTC on 25 December belongs to 26 December. With `days=7` on 26 December, the range is 20 to 26 December, each day in full.

**What counts**

| Number | Orders that count |
|--------|-------------------|
| Revenue | `Delivered` only: payment is cash on delivery, so the money arrives then |
| Expected revenue | `Pending`, `Confirmed` and `Shipping`: placed, not yet paid |
| Order counts per day, best sellers | Every status except `Cancelled` |
| `ordersByStatus` | Every order |

- Amounts are the recorded `total` of the orders ([rule 3](../domain-model.md#business-rules)), never today's product prices.
- Revenue belongs to the day the order was **placed**, because an order does not record when it was delivered. So the revenue of recent days still grows as their orders are delivered.

**Stock groups** are the same as on the admin Products page, so the numbers match the tabs they link to: low stock is 1 to 5 units, out of stock is 0, and hidden products count too.

## Schemas

```yaml
DashboardDto:
  type: object
  required: [attention, sales]
  properties:
    attention: { $ref: AttentionDto }
    sales:     { $ref: SalesDto }

AttentionDto:
  type: object
  required: [pendingOrders, recheckRequests, lowStock, outOfStock, lowestStock]
  properties:
    pendingOrders:   { type: integer, description: "Orders with status Pending, whatever their date" }
    recheckRequests: { type: integer, description: "Reviews with an open recheck request" }
    lowStock:        { type: integer, description: "Products with 1 to 5 units" }
    outOfStock:      { type: integer, description: "Products with 0 units" }
    lowestStock:     { type: array, maxItems: 5, items: { $ref: StockItemDto }, description: "Products with 0 to 5 units, lowest stock first, then id ascending" }

StockItemDto:
  type: object
  required: [productId, name, sku, thumbnailUrl, stock]
  properties:
    productId:    { type: integer, example: 1 }
    name:         { type: string, example: "ASUS ROG Strix G16" }
    sku:          { type: string, example: "G614JV" }
    thumbnailUrl: { type: [string, "null"] }
    stock:        { type: integer, minimum: 0, maximum: 5 }

SalesDto:
  type: object
  required: [from, to, revenue, expectedRevenue, ordersByStatus, daily, topProducts]
  properties:
    from:            { type: string, format: date, example: "2026-12-20", description: "First Vietnam day of the range" }
    to:              { type: string, format: date, example: "2026-12-26", description: "Last Vietnam day: today" }
    revenue:         { type: number, format: decimal, example: 107450000 }
    expectedRevenue: { type: number, format: decimal, example: 57475000 }
    ordersByStatus:  { type: object, example: { "Pending": 4, "Confirmed": 0, "Shipping": 0, "Delivered": 1, "Cancelled": 0 }, description: "Always all five statuses" }
    daily:           { type: array, items: { $ref: DailySalesDto }, description: "Exactly `days` entries, oldest first. Days without orders are included with zeros" }
    topProducts:     { type: array, maxItems: 5, items: { $ref: TopProductDto }, description: "Most units first, then productId ascending" }

DailySalesDto:
  type: object
  required: [date, revenue, orderCount]
  properties:
    date:       { type: string, format: date, example: "2026-12-26" }
    revenue:    { type: number, format: decimal, description: "Delivered orders placed on this day" }
    orderCount: { type: integer, description: "Orders placed on this day, cancelled ones left out" }

TopProductDto:
  type: object
  required: [productId, name, thumbnailUrl, unitsSold]
  properties:
    productId:    { type: integer, example: 1 }
    name:         { type: string, description: "The product's current name; one product can have several names in old orders" }
    thumbnailUrl: { type: [string, "null"] }
    unitsSold:    { type: integer, minimum: 1 }
```

---

## Operation: `getDashboard` (GET /api/dashboard)

Returns both parts. Writes nothing.

**Security:** `Admin`

**Request**

```yaml
parameters:
  - { name: days, in: query, schema: { type: integer, enum: [7, 30, 90], default: 30 } }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | always, even when the shop has no orders | `DashboardDto` |
| 400 | `days` is not 7, 30 or 90 | ProblemDetails + `errors.days` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |

```json
// 200 example, ?days=7, daily shortened
{
  "attention": {
    "pendingOrders": 4, "recheckRequests": 0, "lowStock": 10, "outOfStock": 2,
    "lowestStock": [{ "productId": 8, "name": "HP Pavilion 15", "sku": "SMP008", "thumbnailUrl": null, "stock": 0 }]
  },
  "sales": {
    "from": "2026-12-20", "to": "2026-12-26", "revenue": 107450000, "expectedRevenue": 57475000,
    "ordersByStatus": { "Pending": 4, "Confirmed": 0, "Shipping": 0, "Delivered": 1, "Cancelled": 0 },
    "daily": [{ "date": "2026-12-20", "revenue": 0, "orderCount": 0 }, { "date": "2026-12-26", "revenue": 107450000, "orderCount": 5 }],
    "topProducts": [{ "productId": 1, "name": "ASUS ROG Strix G16", "thumbnailUrl": null, "unitsSold": 3 }]
  }
}
```

**Business rules**
- All counting happens in the database. The response never holds customer data.
- The numbers are read at request time, not cached.

**Acceptance criteria**

"In range" means placed today unless stated. Tests write order dates directly to the test database, because the API always uses the current time.

| ID | Given | When | Then |
|----|-------|------|------|
| DASH-GET-01 | no orders, products or reviews | an Admin GETs | 200, matches `DashboardDto`; every count and amount is 0, `ordersByStatus` has all five statuses, `daily` has 30 entries, both product lists are `[]` |
| DASH-GET-02 | one order in range per status, with totals 1000, 2000, 3000, 4000, 5000 in the order `Pending`, `Confirmed`, `Shipping`, `Delivered`, `Cancelled` | GET | `revenue` = 4000, `expectedRevenue` = 6000, each status = 1, today's `daily` entry has `revenue` 4000 and `orderCount` 4 |
| DASH-GET-03 | — | GET with `?days=7`, `?days=30`, `?days=90` | `daily` has 7, 30, 90 entries, oldest first with no gaps; the first is `from`, the last is `to` = today in Vietnam |
| DASH-GET-04 | `Delivered` orders placed at the first instant of the 7-day range (00:00 Vietnam time) and one second before it | GET `?days=7`, then `?days=30` | only the first counts, on the `from` day; then both count, on neighbouring days |
| DASH-GET-05 | a `Delivered` order of P1 at 2000, then P1's price becomes 3000 | GET | `revenue` = 2000 |
| DASH-GET-06 | P1 × 2 in a `Pending` order and P1 × 1 in a `Delivered` one, P2 × 5 in a `Delivered` one, P3 × 9 in a `Cancelled` one, P4 × 9 in an order from 40 days ago; P1 is then renamed | GET | `topProducts` = P2 (5), P1 (3) with its new name |
| DASH-GET-07 | six products sold once each | GET | `topProducts` has the five lowest ids, in order |
| DASH-GET-08 | active products with stock 0, 1, 5 and 6, and a hidden one with stock 3 | GET | `lowStock` = 3, `outOfStock` = 1, `lowestStock` has stocks 0, 1, 3, 5 |
| DASH-GET-09 | a `Pending` order placed 100 days ago | GET `?days=7` | `pendingOrders` = 1, `ordersByStatus.Pending` = 0, `expectedRevenue` = 0 |
| DASH-GET-10 | a public review, a hidden one, a hidden one with an open recheck request, and one whose author asked for a recheck and then deleted it | GET | `recheckRequests` = 1 |
| DASH-GET-11 | an Admin token | GET `?days=0`, `?days=31`, `?days=abc` | 400 each time, `errors.days` present |
| DASH-GET-12 | — | GET with no token, then with a Customer token | 401, then 403 |

---

## Open questions

None. Decided by the owner on 2026-12-26:

1. **Revenue** is `Delivered` orders only, on the day they were **placed**. Counting by delivery day needs the order status history first (a new table). If that is built later, this rule changes here first.
2. **Days** are always Vietnam days (UTC+7), wherever the admin's computer is.
3. **Ranges** are 7, 30 and 90 days, default 30. No custom dates yet.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-26 | Initial contract, `Approved` | the `test(dashboard)` commit |
