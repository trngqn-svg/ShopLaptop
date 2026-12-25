# Favorites API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-25 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules 6, 7, 10, 11 |

## Summary

The products a logged-in user saved for later. Each user has one private list and only ever sees and changes their own.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `listFavorites` | `GET /api/favorites` | Customer | The caller's saved products, last added first |
| `addFavorite` | `PUT /api/favorites/{productId}` | Customer | Save a product |
| `removeFavorite` | `DELETE /api/favorites/{productId}` | Customer | Remove a product |

`Customer` here means any logged-in user, whatever their role.

## Shared behaviour

**Ownership**: the user always comes from the token. No operation takes a user id, so nobody, Admins included, can read or change someone else's list.

**Idempotent writes**: adding a saved product or removing one that is not saved succeeds and changes nothing. A double click or a retry is never an error.

**Limit**: at most 100 favorites per user, counting only active products. The page size limit is also 100, so one call to `listFavorites?pageSize=100` tells the client which hearts to fill. That is why product responses carry no `isFavorite` field and stay the same for everyone.

**Hidden products** ([rule 6](../domain-model.md#business-rules)): an inactive product is left out of the list for every caller, Admins included. The favorite is kept, so the product returns to its old place when it is active again. This can put a list slightly over 100; nothing is removed, but nothing can be added until it is below 100.

**Live data**: items are ordinary `ProductSummaryDto`s read at request time, so price, sale, stock and rating are current. Nothing is copied when a product is saved.

**Auth**: no token or an invalid token → 401. This check runs before validation and before the 404 lookup.

## Schemas

No new shapes. The list is `PagedResult<ProductSummaryDto>` ([products.md](products.md#schemas)). The writes have no request or response body.

---

## Operation: `listFavorites` (GET /api/favorites)

Last added first; ties are broken by product id descending.

**Security:** `Customer`

**Request**

```yaml
parameters:
  - { name: page,     in: query, schema: { type: integer, minimum: 1, default: 1 } }
  - { name: pageSize, in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | always, even when empty | `PagedResult<ProductSummaryDto>` |
| 400 | bad `page` / `pageSize` | ProblemDetails + `errors.<param>` |
| 401 | no / invalid token | — |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| FAV-LIST-01 | A saved P1, then P2; B saved P3 | A GETs | 200, P2 then P1 only, `totalCount` = 2, each item matches `ProductSummaryDto` |
| FAV-LIST-02 | a user with no favorites | GET | 200, `items` = `[]`, `totalCount` = 0 |
| FAV-LIST-03 | A saved 3 products | A GETs `?page=2&pageSize=2` | 200, the first one saved only, `totalCount` = 3 |
| FAV-LIST-04 | A saved P1 (price 2000) | an Admin starts a sale at 1700, then A GETs | P1 with `finalPrice` = 1700 |
| FAV-LIST-05 | A saved P1, then P2; an Admin hides P1 | A GETs; the Admin shows P1 again and A GETs | P2 only, `totalCount` = 1; then P2, P1 |
| FAV-LIST-06 | an Admin saved P1, then hid it | the Admin GETs | 200, `items` = `[]` |
| FAV-LIST-07 | — | GET with no token; GET `?pageSize=101` with a Customer token | 401; 400 with `errors.pageSize` |

---

## Operation: `addFavorite` (PUT /api/favorites/{productId})

**Security:** `Customer`

**Responses**

| Status | When | Body |
|--------|------|------|
| 204 | saved, or already saved (its place in the list does not change) | — |
| 401 | no / invalid token | — |
| 404 | no active product with that id (for Admins too) | ProblemDetails |
| 409 | the caller already has 100 active favorites and this is not one of them | ProblemDetails, `title` = "Your favorites list is full." |

**Business rules**
- (`UserId`, `ProductId`) is the primary key, so two adds at the same moment store one row and both return 204.
- Two adds of different products at the same moment may pass the limit by one. That is harmless, so it is accepted and not tested.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| FAV-ADD-01 | an active product, a Customer token | PUT | 204, and it is in the caller's list |
| FAV-ADD-02 | A saved P1, then P2 | A PUTs P1 again | 204, list still P2, P1 with `totalCount` = 2 |
| FAV-ADD-03 | a product | A sends two PUTs at the same time | 204 both, `totalCount` = 1 |
| FAV-ADD-04 | an inactive product | PUT an unknown id and the inactive one as Customer; PUT the inactive one as Admin | 404 each time, nothing saved |
| FAV-ADD-05 | A has 100 active favorites | A PUTs one more, then PUTs a saved one | 409 with the title above, `totalCount` = 100; then 204 |
| FAV-ADD-06 | A has 100 favorites and an Admin hides one of them | A PUTs a new product | 204 |
| FAV-ADD-07 | a product | PUT with no token | 401 |

---

## Operation: `removeFavorite` (DELETE /api/favorites/{productId})

**Security:** `Customer`

**Responses**

| Status | When | Body |
|--------|------|------|
| 204 | removed, or it was not saved (also for an unknown or inactive product) | — |
| 401 | no / invalid token | — |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| FAV-REMOVE-01 | A and B both saved P1 | A DELETEs P1, twice | 204 both times; gone from A's list, still in B's |
| FAV-REMOVE-02 | a Customer token | DELETE an unknown id | 204 |
| FAV-REMOVE-03 | A saved P1, then an Admin hid it | A DELETEs P1; the Admin shows it again | 204; it does not come back to A's list |
| FAV-REMOVE-04 | A saved P1 | DELETE with no token | 401, still in A's list |

---

## Open questions

None.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-25 | Initial contract, `Approved` | the `test(favorites)` commit |
