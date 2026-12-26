# Orders API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-26 |
| **Domain rules used** | [domain-model.md](../domain-model.md#entities) `Order`, `OrderItem`; [business rules](../domain-model.md#business-rules) 1–5, 7 |

## Summary

Orders placed at checkout. Payment is cash on delivery only, so an order is just the items, a shipping address and a status. Logged-in users place orders, read their own and cancel them while `Pending`. Admins see every order and move it through its statuses.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `createOrder` | `POST /api/orders` | Customer | Place an order from cart lines |
| `listOrders` | `GET /api/orders` | Customer (`all=true`: Admin) | Own orders, newest first; Admin can list everyone's |
| `getOrder` | `GET /api/orders/{id}` | Customer | One order with its items (own only; Admin: any) |
| `cancelOrder` | `POST /api/orders/{id}/cancel` | Customer | Cancel an own `Pending` order |
| `updateOrderStatus` | `PUT /api/orders/{id}/status` | Admin | Move an order to its next status |

`Customer` here means any logged-in user, whatever their role. An Admin can also place orders for themselves.

## Shared behaviour

**Prices come from the server** ([rule 1](../domain-model.md#business-rules)). The client sends only `productId` and `quantity` per line. Any other field in a line (`unitPrice`, `price`, `total`...) is ignored. The server reads each product's current `finalPrice` (the sale price while a sale is active, see [products.md](products.md#shared-behaviour)) and `name` and copies them into the order item as `unitPrice` and `productName` ([rule 3](../domain-model.md#business-rules)). Later product edits never change existing orders, and neither does a sale starting or ending.

**Price check at checkout**: the client may send `expectedTotal`, the total the customer saw. If it differs from the total the server computes, the order fails with 409 "Prices have changed." and nothing is written, so nobody is charged an amount they did not see. It is only compared, never used as a price. Checks run in this order: validation (400), promotion code (409), prices (409), stock (409).

**Money**: `lineTotal = unitPrice × quantity`; `subtotal = Σ lineTotal`; `total = subtotal − discount`. The discount is 0 without a promotion code. No shipping fee or tax.

**Stock** ([rule 2](../domain-model.md#business-rules)): creating an order checks every line's stock and decrements it in one transaction. If any line is short, the whole order fails with 409 and no stock changes. Two orders racing for the last units never oversell: one wins, the other gets 409.

**Cancelling returns stock**: when an order moves to `Cancelled` (by the customer or an Admin), every item's `quantity` is added back to its product's `stock`, in the same transaction as the status change. This happens even if the product is now inactive.

**Status transitions** ([rule 4](../domain-model.md#business-rules)). Anything not listed returns 409, `title` = "Invalid status transition.":

| From | Allowed to |
|------|------------|
| `Pending` | `Confirmed`, `Cancelled` |
| `Confirmed` | `Shipping`, `Cancelled` |
| `Shipping` | `Delivered` |
| `Delivered`, `Cancelled` | — (final) |

**Ownership** ([rule 5](../domain-model.md#business-rules)): for a non-Admin caller, an order that belongs to someone else does not exist: 404, never 403. An Admin can read any order through `getOrder`.

**Shipping fields**: trimmed before validation and storage.
- `shippingName`: 1–200 characters.
- `shippingPhone`: after removing spaces, dots and dashes, an optional leading `+` followed by 9–15 digits. Stored in that compact form (`"090 123-4567"` → `"0901234567"`).
- `shippingAddress`: 1–500 characters.

**Lines**:
- `items` has 1–20 lines. Each `productId` appears at most once (no duplicate lines; the client merges them).
- `quantity` is an integer 1–99.
- Every `productId` must name an existing, active product. Otherwise 400 with `errors["items[i].productId"]` (`i` = 0-based line index).

**Auth**: no token or an invalid token → 401. A valid non-Admin token on an Admin operation → 403. These checks run before validation and before the 404 lookup.

**Timestamps**: `createdAt` is UTC, set by the server.

### Status history

Every order keeps the list of its statuses: which one, since when, and who set it. There is no new endpoint: `OrderDto` gets the field `statusHistory`, so `createOrder`, `getOrder`, `cancelOrder` and `updateOrderStatus` all return it. The order lists do not.

- Table `OrderStatusChanges`: `Id`, `OrderId` (FK, cascade delete), `Status` (stored as string), `ActorId` (FK to user), `ChangedAt` (UTC, server time). Rows are only added, never changed or removed.
- Placing an order adds `Pending`, with `ChangedAt` = the order's `createdAt` and the buyer as actor. Every later transition adds one row, **in the same transaction** as the status change: a refused or failed change adds nothing.
- **Who sees whom**: `changedBy` is the actor's current full name for an Admin caller, and always `null` for anyone else, so customers never learn the names of staff. `byCustomer` is there for everyone, so the customer can tell "cancelled by you" from "cancelled by the shop".
- **Orders placed before this feature**: the migration adds their `Pending` row from `createdAt` and the buyer, both known facts. The times of their later steps were never recorded and are not made up. So such an order can be `Delivered` while its history holds only `Pending`. **`status` always says where the order is now**; the history only adds times.

**Client requirements**: the order pages of customers and Admins show the time under each step that has one, and nothing under a step without one. A cancelled order shows when it was cancelled and by whom ("you", "the customer" or "the shop"; Admins also see the name). An Admin sees the name for every step.

### Promotion codes

`createOrder` takes an optional `promotionCode`. The rules for the code, its discount and its conditions are in [promotions.md](promotions.md#shared-behaviour).

- The server computes the discount itself. `expectedTotal` is compared with the total **after** the discount.
- If the code cannot be used, the whole order fails with 409 "This code cannot be used." It is never placed at the full price instead.
- The order keeps its own copy: `promotionCode` and `discount`. Later changes to the code do not touch it.
- The use is counted in the same transaction as the order. If anything fails, no use is counted. Cancelling gives the use back, whoever cancels.
- Revenue and customer spending use `total`, so they are what the customer really pays.
- Orders placed before this feature have `discount` = 0 and `promotionCode` = null.

## Schemas

```yaml
OrderStatus:
  type: string
  enum: [Pending, Confirmed, Shipping, Delivered, Cancelled]

OrderItemDto:
  type: object
  required: [productId, productName, unitPrice, quantity, lineTotal]
  properties:
    productId:   { type: integer, example: 1 }
    productName: { type: string, example: "ASUS ROG Strix G16", description: "Snapshot at order time" }
    unitPrice:   { type: number, format: decimal, example: 1499.00, description: "Snapshot at order time" }
    quantity:    { type: integer, example: 2 }
    lineTotal:   { type: number, format: decimal, example: 2998.00 }

OrderStatusChangeDto:
  type: object
  required: [status, changedAt, byCustomer, changedBy]
  properties:
    status:     { $ref: OrderStatus }
    changedAt:  { type: string, format: date-time }
    byCustomer: { type: boolean, description: "The buyer did this, not the shop" }
    changedBy:  { type: [string, "null"], example: "Administrator", description: "Full name, for Admin callers only; null for everyone else" }

OrderDto:
  type: object
  required: [id, userId, customerEmail, status, shippingName, shippingPhone, shippingAddress, subtotal, promotionCode, discount, total, createdAt, items, statusHistory]
  properties:
    id:              { type: integer, example: 1 }
    userId:          { type: string, example: "3f2b6c1e-..." }
    customerEmail:   { type: string, example: "an@example.com", description: "The ordering user's current email" }
    status:          { $ref: OrderStatus }
    shippingName:    { type: string, maxLength: 200, example: "Nguyen Van An" }
    shippingPhone:   { type: string, maxLength: 16, example: "0901234567" }
    shippingAddress: { type: string, maxLength: 500, example: "12 Nguyen Hue, District 1, HCMC" }
    subtotal:        { type: number, format: decimal, example: 2998.00, description: "Σ lineTotal" }
    promotionCode:   { type: [string, "null"], example: null }
    discount:        { type: number, format: decimal, example: 0, description: "0 without a code" }
    total:           { type: number, format: decimal, example: 2998.00, description: "subtotal − discount" }
    createdAt:       { type: string, format: date-time }
    items:           { type: array, items: { $ref: OrderItemDto }, description: "In the order the lines were sent" }
    statusHistory:   { type: array, items: { $ref: OrderStatusChangeDto }, description: "Oldest first. Can lack steps of orders older than this field" }

OrderSummaryDto:         # list item
  type: object
  required: [id, userId, customerEmail, status, total, itemCount, createdAt]
  properties:
    id:            { type: integer }
    userId:        { type: string }
    customerEmail: { type: string }
    status:        { $ref: OrderStatus }
    total:         { type: number, format: decimal }
    itemCount:     { type: integer, description: "Σ quantity over the items", example: 3 }
    createdAt:     { type: string, format: date-time }

CreateOrderRequest:
  type: object
  required: [shippingName, shippingPhone, shippingAddress, items]
  properties:
    shippingName:    { type: string, minLength: 1, maxLength: 200 }
    shippingPhone:   { type: string }
    shippingAddress: { type: string, minLength: 1, maxLength: 500 }
    promotionCode:   { type: [string, "null"], description: "Optional. null or blank = no code" }
    expectedTotal:   { type: [number, "null"], format: decimal, description: "Optional. Total shown to the customer, after the discount" }
    items:
      type: array
      minItems: 1
      maxItems: 20
      items:
        type: object
        required: [productId, quantity]
        properties:
          productId: { type: integer }
          quantity:  { type: integer, minimum: 1, maximum: 99 }

UpdateOrderStatusRequest:
  type: object
  required: [status]
  properties:
    status: { $ref: OrderStatus }

PagedResult<OrderSummaryDto>:   # shared paging shape from README.md
```

---

## Operation: `createOrder` (POST /api/orders)

Places an order for the caller with status `Pending`, decrements stock, and returns it.

**Security:** `Customer`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: CreateOrderRequest }
      example:
        shippingName: "Nguyen Van An"
        shippingPhone: "090 123 4567"
        shippingAddress: "12 Nguyen Hue, District 1, HCMC"
        items:
          - { productId: 1, quantity: 2 }
          - { productId: 5, quantity: 1 }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 201 | placed | `OrderDto` | `Location: /api/orders/{id}` |
| 400 | a field or line fails the rules above, or a product is unknown or inactive | ProblemDetails + `errors` (`shippingName`, `shippingPhone`, `shippingAddress`, `items`, `items[i].productId`, `items[i].quantity`) | |
| 401 | no / invalid token | — | |
| 409 | a line asks for more than the product's stock | ProblemDetails, `title` = "Not enough stock.", extension `productIds` = ids of every short product | |
| 409 | `promotionCode` is given and cannot be used | ProblemDetails, `title` = "This code cannot be used.", extensions as in [promotions.md](promotions.md#shared-behaviour) | |
| 409 | `expectedTotal` is given and differs from the computed total | ProblemDetails, `title` = "Prices have changed.", extension `total` = the current total | |

```json
// 201 example
{
  "id": 1, "userId": "3f2b6c1e-...", "customerEmail": "an@example.com", "status": "Pending",
  "shippingName": "Nguyen Van An", "shippingPhone": "0901234567", "shippingAddress": "12 Nguyen Hue, District 1, HCMC",
  "subtotal": 3797.00, "promotionCode": null, "discount": 0, "total": 3797.00, "createdAt": "2026-12-22T10:00:00Z",
  "items": [
    { "productId": 1, "productName": "ASUS ROG Strix G16", "unitPrice": 1499.00, "quantity": 2, "lineTotal": 2998.00 },
    { "productId": 5, "productName": "Dell XPS 13", "unitPrice": 799.00, "quantity": 1, "lineTotal": 799.00 }
  ],
  "statusHistory": [{ "status": "Pending", "changedAt": "2026-12-22T10:00:00Z", "byCustomer": true, "changedBy": null }]
}
```

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| ORD-CREATE-01 | products P1 (price 1499.00, stock 5) and P2 (price 799.00, stock 3), a Customer token | POST the example body (P1 × 2, P2 × 1) | 201, `status` = `Pending`, `userId` / `customerEmail` = the caller, `shippingPhone` = `0901234567`, items in sent order with name and price snapshots, `lineTotal`s 2998.00 / 799.00, `total` = 3797.00, `createdAt` ≈ now UTC; a GET on `Location` returns the same body |
| ORD-CREATE-02 | the same setup | POST the example body | P1 stock is now 3, P2 stock is now 2 |
| ORD-CREATE-03 | P1 priced 1499.00, a Customer token | POST a line `{ productId: P1, quantity: 1, unitPrice: 1 }` and `"total": 1` | 201, `unitPrice` = 1499.00, `total` = 1499.00 |
| ORD-CREATE-04 | an order for P1 at 1499.00 | Admin changes P1's name and price, then GET the order | order item still has the old name and 1499.00 |
| ORD-CREATE-05 | P1 stock 5, P2 stock 1, a Customer token | POST P1 × 2, P2 × 2 | 409, `title` = "Not enough stock.", `productIds` = [P2]; no order created; P1 stock still 5, P2 still 1 |
| ORD-CREATE-06 | P1 stock 1, two Customer tokens | both POST P1 × 1 at the same time | exactly one 201 and one 409; P1 stock = 0; one order exists |
| ORD-CREATE-07 | P1 stock 2, a Customer token | POST P1 × 2 (exactly the stock) | 201, P1 stock = 0 |
| ORD-CREATE-08 | a Customer token | POST with `items: []` | 400, `errors.items` present |
| ORD-CREATE-09 | a Customer token | POST 21 lines | 400, `errors.items` present |
| ORD-CREATE-10 | P1, a Customer token | POST two lines for P1 | 400, `errors.items` present |
| ORD-CREATE-11 | P1, a Customer token | POST P1 × 0, then P1 × 100 | 400, `errors["items[0].quantity"]` present both times |
| ORD-CREATE-12 | a Customer token | POST a line for product 999 | 400, `errors["items[0].productId"]` present |
| ORD-CREATE-13 | P1 active, P2 inactive, a Customer token | POST P1 × 1, P2 × 1 | 400, `errors["items[1].productId"]` present; P1 stock unchanged |
| ORD-CREATE-14 | P1, a Customer token | POST with blank `shippingName`, blank `shippingAddress` | 400, `errors.shippingName`, `errors.shippingAddress` present |
| ORD-CREATE-15 | P1, a Customer token | POST with `shippingPhone` = `"12345"`, then `"09abc12345"` | 400, `errors.shippingPhone` present both times |
| ORD-CREATE-16 | P1 | POST a valid body with no token | 401, no order, stock unchanged |
| ORD-CREATE-17 | P1, an Admin token | POST a valid body | 201, `userId` = the Admin's id |
| ORD-CREATE-18 | P1 price 2000 with an active sale at 1700 | POST P1 × 2 | 201, `unitPrice` = 1700, `total` = 3400 |
| ORD-CREATE-19 | P1 price 2000 with an enabled sale that ended yesterday | POST P1 × 1 | 201, `unitPrice` = 2000 |
| ORD-CREATE-20 | an order for P1 at the sale price 1700 | Admin disables the sale, then GET the order | `unitPrice` and `total` still 1700 |
| ORD-CREATE-21 | P1 price 2000, no active sale | POST P1 × 1 with `expectedTotal: 1700` | 409, `title` = "Prices have changed.", `total` = 2000; no order, stock unchanged |
| ORD-CREATE-22 | P1 with an active sale at 1700 | POST P1 × 1 with `expectedTotal: 1700` | 201, `total` = 1700 |

---

## Operation: `listOrders` (GET /api/orders)

Returns the caller's own orders, newest first (`createdAt` descending, then `id` descending). With `all=true` an Admin gets every user's orders.

**Security:** `Customer`; `all=true` needs `Admin`

**Request**

```yaml
parameters:
  - { name: page,     in: query, schema: { type: integer, minimum: 1, default: 1 } }
  - { name: pageSize, in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
  - { name: status,   in: query, schema: { $ref: OrderStatus }, description: "Only orders with this status" }
  - { name: all,      in: query, schema: { type: boolean, default: false } }
  - { name: userId,   in: query, schema: { type: string }, description: "Only this user's orders. Needs all=true" }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | always, even when empty | `PagedResult<OrderSummaryDto>` |
| 400 | bad `page` / `pageSize`, unknown `status`, or `userId` without `all=true` | ProblemDetails + `errors.<param>` |
| 401 | no / invalid token | — |
| 403 | `all=true` without an Admin token | — |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| ORD-LIST-01 | user A has 2 orders, user B has 1 | A GETs | 200, only A's 2 orders, newest first, `totalCount` = 2, each matches `OrderSummaryDto` |
| ORD-LIST-02 | an order of P1 × 2 and P2 × 1 | its owner GETs | `itemCount` = 3, `total` as in the order |
| ORD-LIST-03 | a user with no orders | GET | 200, `items` = `[]`, `totalCount` = 0 |
| ORD-LIST-04 | user A has 3 orders | A GETs `?page=2&pageSize=2` | 200, the oldest order only, `totalCount` = 3 |
| ORD-LIST-05 | user A has a `Pending` and a `Cancelled` order | A GETs `?status=Cancelled` | 200, the cancelled one only |
| ORD-LIST-06 | users A and B have orders, an Admin token | GET `?all=true` | 200, every order, with each `customerEmail` |
| ORD-LIST-07 | a Customer token | GET `?all=true` | 403 |
| ORD-LIST-08 | — | GET with no token | 401 |
| ORD-LIST-09 | a Customer token | GET `?status=Lost` | 400, `errors.status` present |
| ORD-LIST-10 | user A has a `Pending` and a `Cancelled` order, user B has a `Pending` one, an Admin token | GET `?all=true&userId=A`, then also `&status=Pending` | A's two orders with `totalCount` = 2, then only A's `Pending` one |
| ORD-LIST-11 | an Admin token | GET `?all=true&userId=unknown` | 200, `items` = `[]` |
| ORD-LIST-12 | a Customer token | GET `?all=true&userId=<someone else>` | 403 |
| ORD-LIST-13 | a Customer token, then an Admin token | GET `?userId=<someone else>` without `all` | 400 both times, `errors.userId` present |

---

## Operation: `getOrder` (GET /api/orders/{id})

**Security:** `Customer` (own orders); `Admin` (any order)

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the order exists and is the caller's, or the caller is Admin | `OrderDto` |
| 401 | no / invalid token | — |
| 404 | no such order, or it belongs to someone else and the caller is not Admin | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| ORD-GET-01 | user A's order | A GETs it | 200, `OrderDto` with its items |
| ORD-GET-02 | user A's order | user B GETs it | 404 |
| ORD-GET-03 | user A's order, an Admin token | GET it | 200 |
| ORD-GET-04 | a Customer token | GET `/api/orders/999` | 404 |
| ORD-GET-05 | an order | GET it with no token | 401 |

---

## Operation: `cancelOrder` (POST /api/orders/{id}/cancel)

The owner cancels their order while it is `Pending`. Status becomes `Cancelled` and stock is returned.

**Security:** `Customer` (own orders only, Admins included: an Admin cancels other people's orders through `updateOrderStatus`)

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | cancelled | `OrderDto` |
| 401 | no / invalid token | — |
| 404 | no such order, or it is not the caller's | ProblemDetails |
| 409 | the order is not `Pending` | ProblemDetails, `title` = "Only pending orders can be cancelled." |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| ORD-CANCEL-01 | A's `Pending` order of P1 × 2 (P1 stock now 3) | A POSTs cancel | 200, `status` = `Cancelled`; P1 stock = 5 |
| ORD-CANCEL-02 | A's order that an Admin moved to `Confirmed` | A POSTs cancel | 409, `title` = "Only pending orders can be cancelled.", still `Confirmed`, stock unchanged |
| ORD-CANCEL-03 | A's `Cancelled` order | A POSTs cancel again | 409, stock not returned twice |
| ORD-CANCEL-04 | A's `Pending` order | user B POSTs cancel | 404, still `Pending` |
| ORD-CANCEL-05 | A's `Pending` order of P1, then P1 deactivated | A POSTs cancel | 200, P1 stock returned |
| ORD-CANCEL-06 | an order | POST cancel with no token | 401 |

---

## Operation: `updateOrderStatus` (PUT /api/orders/{id}/status)

Moves any order to a new status, following the transition table. Moving to `Cancelled` returns stock.

**Security:** `Admin`

**Request**: body is `UpdateOrderStatusRequest`, e.g. `{ "status": "Confirmed" }`.

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | updated | `OrderDto` |
| 400 | `status` missing or not one of the five values | ProblemDetails + `errors.status` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no such order | ProblemDetails |
| 409 | the transition is not allowed (including to the same status) | ProblemDetails, `title` = "Invalid status transition." |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| ORD-STATUS-01 | a `Pending` order, an Admin token | PUT `Confirmed`, then `Shipping`, then `Delivered` | 200 each time with the new `status`; stock never changes |
| ORD-STATUS-02 | a `Confirmed` order of P1 × 2, an Admin token | PUT `Cancelled` | 200, `Cancelled`, P1 stock + 2 |
| ORD-STATUS-03 | a `Pending` order, an Admin token | PUT `Shipping` | 409, `title` = "Invalid status transition.", still `Pending` |
| ORD-STATUS-04 | a `Shipping` order, an Admin token | PUT `Cancelled` | 409, stock unchanged |
| ORD-STATUS-05 | a `Delivered` order, an Admin token | PUT `Pending` | 409 |
| ORD-STATUS-06 | a `Pending` order, an Admin token | PUT `Pending` | 409 |
| ORD-STATUS-07 | an order, an Admin token | PUT `{ "status": "Lost" }` | 400, `errors.status` present |
| ORD-STATUS-08 | an Admin token | PUT `Confirmed` on `/api/orders/999` | 404 |
| ORD-STATUS-09 | an order, its owner's Customer token | PUT `Confirmed` | 403 |
| ORD-STATUS-10 | an order | PUT `Confirmed` with no token | 401 |

---

## Acceptance criteria: status history

These cover several operations, see [Status history](#status-history).

| ID | Given | When | Then |
|----|-------|------|------|
| ORD-HIST-01 | a Customer token | POST a valid order, then GET it | both bodies have exactly one entry with exactly the fields of `OrderStatusChangeDto`: `Pending`, `changedAt` = `createdAt`, `byCustomer` = true, `changedBy` = null |
| ORD-HIST-02 | a `Pending` order, an Admin token | PUT `Confirmed`, `Shipping`, `Delivered` | each response ends with the new status; the last one has the four statuses in order, times never going back, the last ≈ now; the three new ones have `byCustomer` = false and `changedBy` = the Admin's name |
| ORD-HIST-03 | the order of ORD-HIST-02 | its owner GETs it | the same four entries, every `changedBy` = null |
| ORD-HIST-04 | a `Pending` order | its owner cancels it, then an Admin GETs it | `Pending`, `Cancelled`, both `byCustomer` = true; `changedBy` is null for the owner and the customer's name for the Admin |
| ORD-HIST-05 | a `Confirmed` order, an Admin token | PUT `Cancelled`, then its owner GETs it | the last entry is `Cancelled` with `byCustomer` = false and `changedBy` = null |
| ORD-HIST-06 | a `Pending` order | PUT `Shipping` as Admin (409), PUT `Confirmed` as Customer (403), another customer cancels it (404) | still one entry |
| ORD-HIST-07 | a `Pending` order, an Admin token | two PUT `Confirmed` at the same time | one 200 and one 409; exactly one `Confirmed` entry |
| ORD-HIST-08 | writing to the history fails | Admin PUTs `Cancelled` on a `Pending` order | 500; the order is still `Pending` and no stock came back |
| ORD-HIST-09 | an order that fails with 409 "Not enough stock." | POST | no history row in the database |
| ORD-HIST-10 | a `Delivered` order whose history holds only `Pending` (an old order) | its owner GETs it | 200, `status` = `Delivered`, one entry |
| ORD-HIST-11 | an Admin who placed an order themselves | the Admin cancels it through `cancelOrder` | both entries have `byCustomer` = true and `changedBy` = the Admin's name |

The migration's own rows are checked by hand on the dev database, because the test database starts empty.

---

## Acceptance criteria: promotion codes

| ID | Given | When | Then |
|----|-------|------|------|
| ORD-PROMO-01 | P1 at 10000000, a code with 10% off | POST P1 × 2 with the code in lower case and `expectedTotal` 18000000, then GET it | both: `subtotal` = 20000000, `promotionCode` in upper case, `discount` = 2000000, `total` = 18000000; the code's `usedCount` = 1 |
| ORD-PROMO-02 | — | POST without a code, then with `"  "` | `subtotal` = `total`, `discount` = 0, `promotionCode` = null |
| ORD-PROMO-03 | codes that are unknown, expired, used up, already used by this customer, and with a higher minimum | POST with each | 409 "This code cannot be used." with the right `reasonCode`; no order, stock and `usedCount` unchanged |
| ORD-PROMO-04 | a code with 10% off | POST with the code and `expectedTotal` = the total without discount | 409 "Prices have changed.", `total` = the discounted one; `usedCount` = 0 |
| ORD-PROMO-05 | a code, P1 with stock 1 | POST P1 × 2 with the code | 409 "Not enough stock."; `usedCount` = 0 |
| ORD-PROMO-06 | a code with `usageLimit` 1 | two customers POST with it at the same time | one 201, one 409 `UsedUp`; one order, `usedCount` = 1 |
| ORD-PROMO-07 | a code without a limit | the same customer POSTs with it twice at the same time | one 201, one 409 `AlreadyUsed`; `usedCount` = 1 |
| ORD-PROMO-08 | a code with `usageLimit` 1, used by a `Pending` order | the owner cancels, then orders with it again | `usedCount` = 0, then 201 and 1; the cancelled order still shows its code and discount |
| ORD-PROMO-09 | a `Confirmed` order with a code | an Admin cancels it | `usedCount` goes down by 1 |
| ORD-PROMO-10 | a code with 100% off | POST | 201, `total` = 0 |
| ORD-PROMO-11 | a `Delivered` order of 20000000 with 2000000 off | GET the dashboard and the customer | `revenue` and `totalSpent` = 18000000 |
| ORD-PROMO-12 | — | POST with a made-up `discount` and `subtotal` | 201, both ignored |

---

## Open questions

None. Decided by the owner on 2026-12-26 for the status history:

1. **Staff names are hidden from customers.** A customer only sees whether they or the shop did it.
2. **Existing orders get only `Pending`**, from the date they were placed. Later steps stay without a time.
3. **The dashboard's revenue stays on the day an order was placed.** Delivered orders from before this feature have no delivery date and would drop out. Decide again once all orders of a 90-day period have a history.

Decided on 2026-12-22:

1. **Limits**: 1–20 lines per order, quantity 1–99 per line, duplicate `productId` lines rejected (400) rather than merged.
2. **Unknown or inactive product → 400** (`errors["items[i].productId"]`), like an unknown `brandId` on products. Only a stock shortage is 409.
3. **Stock shortage 409 lists every short product** in a `productIds` extension, so the cart can mark them.
4. **Phone format**: optional `+`, then 9–15 digits after removing spaces, dots and dashes; stored compact. No country-specific check.
5. **Admin list is `GET /api/orders?all=true`**, like `includeInactive` on products, instead of a separate `/api/admin/orders` route. The DTOs carry `customerEmail` so the admin page can show who ordered.
6. **Customer cancel is `POST /api/orders/{id}/cancel`**; Admins use `PUT /status` for everything, including cancelling `Confirmed` orders.
7. **No double-submit protection** (idempotency key) in the MVP: the SPA disables the button while posting.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-22 | Initial contract, `Approved` | the `test(orders)` commit |
| 2026-12-25 | Orders charge `finalPrice`; optional `expectedTotal` check | the `test(orders)` sale commit |
| 2026-12-26 | `listOrders` filter `userId` for the admin customer page, ORD-LIST-10 to 13 | the `test(customers)` commit |
| 2026-12-26 | Status history: `statusHistory` on `OrderDto`, table `OrderStatusChanges`, ORD-HIST-01 to 11 | the `test(orders)` history commit |
| 2026-12-26 | Promotion codes: `promotionCode` in the request, `subtotal`, `promotionCode`, `discount` on `OrderDto`, ORD-PROMO-01 to 12. Decisions in [promotions.md](promotions.md#open-questions) | the `test(promotions)` commit |
