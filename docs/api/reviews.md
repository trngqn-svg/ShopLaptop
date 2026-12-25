# Reviews API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-25 |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules 5, 6, 8, 9, 10 |

## Summary

Star ratings with an optional comment, written by customers who bought the product and received it. Anyone can read them. An Admin can hide a review with a reason, and restore it, but can never change what it says. The author can edit or delete their review at any time, and ask for a hidden one to be checked again.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `listReviews` | `GET /api/products/{productId}/reviews` | Public | A product's public reviews with filter, sort and rating totals |
| `getMyReview` | `GET /api/products/{productId}/reviews/mine` | Customer | The caller's review, or why they cannot write one |
| `saveMyReview` | `PUT /api/products/{productId}/reviews/mine` | Customer | Create or replace the caller's review |
| `deleteMyReview` | `DELETE /api/products/{productId}/reviews/mine` | Customer | Soft-delete the caller's review |
| `requestRecheck` | `POST /api/products/{productId}/reviews/mine/recheck` | Customer | Ask an Admin to look at a hidden review again |
| `listAllReviews` | `GET /api/reviews` | Admin | Moderation list over all products, hidden reviews included |
| `setReviewVisibility` | `PUT /api/reviews/{id}/visibility` | Admin | Hide with a reason, or restore |
| `listModerationHistory` | `GET /api/reviews/{id}/moderation-history` | Admin | Every moderation step of one review |

`Customer` here means any logged-in user, whatever their role.

## Shared behaviour

**Two independent states.** *Moderation* (`isHidden`) belongs to the Admin, *deletion* belongs to the author. Neither changes the other. A review is **public** only when it is not hidden and not deleted.

**Who can review** ([rule 8](../domain-model.md#business-rules)): the caller needs at least one order of their own with status `Delivered` that contains the product. The server checks this on every save. An Admin has no exception. Otherwise the caller gets one of these reason codes, the first that applies:

| `reasonCode` | Meaning |
|---|---|
| `OrderNotDelivered` | an order with the product is `Pending`, `Confirmed` or `Shipping` |
| `OrderCancelled` | every order with the product was cancelled |
| `NotPurchased` | no order with the product |

**One review per user and product**, enforced by a unique index that also covers deleted rows. Saving again replaces the rating and comment of the same review.

**Soft delete.** Deleting sets a deletion time and withdraws an open recheck request. A deleted review is gone for everyone, Admins included: no list returns it and operations on it return 404. Only its moderation history stays readable.

**Writing again after deleting** reuses the same row and `id`: new rating and comment, new `createdAt`, not edited. The moderation state is kept, so a review that was hidden comes back hidden with the same `hiddenReason`. Deleting and posting again never gets around moderation.

**Moderation**
- Hiding needs a `reason` (1–500 characters, trimmed). The author sees it as `hiddenReason`.
- Restoring makes the review public again and clears `hiddenReason`. A reason is optional.
- No operation lets an Admin change another user's rating or comment, or delete their review.
- Editing a hidden review never makes it public. The author can ask for a recheck; the Admin then restores it, or hides it again with a new reason. Both answers close the request.
- Every hide, restore and recheck request adds a history entry in the same transaction. Entries are never changed or removed.

**Public API never returns hidden reviews**, whoever asks. An Admin token changes nothing on `listReviews`; Admins use `listAllReviews`.

**Rating totals** count public reviews only:
- `averageRating` = mean rating rounded to 1 decimal (halves round up), `null` when there are none.
- `reviewCount` = how many, 0 when there are none.
- `ratingDistribution` = count per star, always with all five keys.
- They describe the whole product: `rating`, `page` and `sort` do not change them.
- `ProductSummaryDto` and `ProductDto` carry `averageRating` and `reviewCount` too ([products.md](products.md#shared-behaviour)); the distribution is only here.

**Labels**
- `isVerifiedPurchase` is `true` on every review, because nobody else can write one. It is not stored.
- `isEdited` is `true` once the author changed the rating or comment after posting. Saving identical content changes nothing. Moderation does not count as an edit.

**Product visibility**: as in [products.md](products.md#shared-behaviour). On an unknown product, or an inactive one when the caller is not Admin, every `/api/products/{productId}/reviews` operation returns 404.

**Fields**
- `rating`: integer 1–5, required.
- `comment`: optional, trimmed, at most 1000 characters. Blank is stored as `null`. It is plain text: the client must never render it as HTML.
- `authorName`: the author's current `fullName`. The author's email and user id are never returned.

**Timestamps**: UTC, set by the server. `updatedAt` equals `createdAt` until the author edits.

**Concurrent writes**: when two writes hit the same review at the same moment (`xmin` check, or two first saves), the loser gets 409, `title` = "Review was changed. Try again.", and changes nothing. This applies to every write below and has no acceptance test because it cannot be triggered reliably.

**Auth**: no token or an invalid token → 401. A valid non-Admin token on an Admin operation → 403. These checks run first, then validation (400), then the lookup (404), then business rules (409).

## Schemas

```yaml
ReviewDto:               # public shape
  type: object
  required: [id, productId, authorName, rating, comment, isVerifiedPurchase, isEdited, createdAt, updatedAt]
  properties:
    id:                 { type: integer, example: 1 }
    productId:          { type: integer, example: 1 }
    authorName:         { type: string, example: "Nguyen Van An" }
    rating:             { type: integer, minimum: 1, maximum: 5, example: 5 }
    comment:            { type: [string, "null"], maxLength: 1000, example: "Fast and quiet." }
    isVerifiedPurchase: { type: boolean, const: true }
    isEdited:           { type: boolean, example: false }
    createdAt:          { type: string, format: date-time }
    updatedAt:          { type: string, format: date-time }

ModeratedReviewDto:      # for the author and Admins only; everything in ReviewDto plus:
  allOf:
    - $ref: ReviewDto
    - type: object
      required: [isHidden, hiddenReason, recheckRequestedAt, productName, productSlug]
      properties:
        isHidden:           { type: boolean }
        hiddenReason:       { type: [string, "null"], maxLength: 500, description: "null unless hidden" }
        recheckRequestedAt: { type: [string, "null"], format: date-time, description: "Set while a request is open" }
        productName:        { type: string }
        productSlug:        { type: string }

ReviewListDto:           # PagedResult<ReviewDto> plus the product's rating totals
  type: object
  required: [items, page, pageSize, totalCount, averageRating, reviewCount, ratingDistribution]
  properties:
    items:              { type: array, items: { $ref: ReviewDto } }
    page:               { type: integer }
    pageSize:           { type: integer }
    totalCount:         { type: integer, description: "After the rating filter; drives paging" }
    averageRating:      { type: [number, "null"], example: 4.3 }
    reviewCount:        { type: integer, example: 3 }
    ratingDistribution: { type: object, example: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 1 } }

MyReviewDto:
  type: object
  required: [status, reasonCode, review]
  properties:
    status:     { type: string, enum: [CanReview, Reviewed, NotEligible] }
    reasonCode: { type: [string, "null"], enum: [OrderNotDelivered, OrderCancelled, NotPurchased, null], description: "Set only when status is NotEligible" }
    review:     { oneOf: [{ $ref: ModeratedReviewDto }, { type: "null" }], description: "Set only when status is Reviewed" }

SaveReviewRequest:
  type: object
  required: [rating]
  properties:
    rating:  { type: integer, minimum: 1, maximum: 5 }
    comment: { type: [string, "null"], maxLength: 1000 }

SetReviewVisibilityRequest:
  type: object
  required: [isHidden]
  properties:
    isHidden: { type: boolean }
    reason:   { type: [string, "null"], maxLength: 500, description: "Required when isHidden is true" }

ModerationEntryDto:
  type: object
  required: [id, action, reason, actorName, createdAt]
  properties:
    id:        { type: integer }
    action:    { type: string, enum: [Hidden, Restored, RecheckRequested] }
    reason:    { type: [string, "null"] }
    actorName: { type: string, description: "The Admin, or the author for RecheckRequested" }
    createdAt: { type: string, format: date-time }

PagedResult<ModeratedReviewDto>, PagedResult<ModerationEntryDto>:   # shared paging shape from README.md
```

---

## Operation: `listReviews` (GET /api/products/{productId}/reviews)

**Security:** `Public`

**Request**

```yaml
parameters:
  - { name: page,     in: query, schema: { type: integer, minimum: 1, default: 1 } }
  - { name: pageSize, in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
  - { name: rating,   in: query, schema: { type: array, items: { type: integer, minimum: 1, maximum: 5 } }, explode: true, description: "?rating=5&rating=4" }
  - { name: sort,     in: query, schema: { type: string, enum: [newest, oldest, rating_desc, rating_asc], default: newest } }
```

Sort: `newest` = `createdAt` descending then `id` descending; `oldest` is the reverse. Equal ratings are ordered by `newest`.

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the product is visible, even with no reviews | `ReviewListDto` |
| 400 | bad `page`, `pageSize`, `rating` or `sort` | ProblemDetails + `errors.<param>` |
| 404 | the product is unknown or not visible to the caller | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-LIST-01 | reviews by A (5), then B (4), on one product and one on another product | GET with no token | 200, B's then A's only, `totalCount` = 2, each item has exactly the `ReviewDto` fields, `isVerifiedPurchase` = `true` |
| REV-LIST-02 | 3 reviews | GET `?page=2&pageSize=2` | 200, the oldest only, `totalCount` = 3, `reviewCount` = 3 |
| REV-LIST-03 | a product with no reviews | GET | 200, `items` = `[]`, `averageRating` = `null`, `reviewCount` = 0, all five distribution counts 0 |
| REV-LIST-04 | a public (5), a hidden (1) and a deleted (2) review | GET with no token, as the hidden review's author, and as Admin with `?includeHidden=true` | the public one only every time; `averageRating` = 5, `reviewCount` = 1, distribution 1 for "5" and 0 elsewhere |
| REV-LIST-05 | ratings 5, 4, 4 | GET `?rating=4`, then `?rating=4&rating=5` | 2 items, then 3; `averageRating` = 4.3, `reviewCount` = 3 and the distribution (5: 1, 4: 2) both times |
| REV-LIST-06 | ratings 4, 5, 3 written in that order | GET with each `sort` | newest 3,5,4; oldest 4,5,3; rating_desc 5,4,3; rating_asc 3,4,5 |
| REV-LIST-07 | an inactive product with a review | GET with no token; GET an unknown product; GET the inactive one as Admin | 404; 404; 200 |
| REV-LIST-08 | a product | GET `?pageSize=101`, `?rating=6`, `?sort=best` | 400 with `errors.pageSize`, `errors.rating`, `errors.sort` |

---

## Operation: `getMyReview` (GET /api/products/{productId}/reviews/mine)

Lets the product page decide what to show. Having no review is a normal answer, not a 404.

**Security:** `Customer`

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the product is visible | `MyReviewDto` |
| 401 | no / invalid token | — |
| 404 | the product is unknown or not visible to the caller | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-MINE-01 | A never ordered the product | A GETs | 200, `NotEligible`, `NotPurchased`, `review` = `null` |
| REV-MINE-02 | A's order with it is `Pending` | A GETs | 200, `NotEligible`, `OrderNotDelivered` |
| REV-MINE-03 | A's only order with it is `Cancelled`; then A places a second one | A GETs after each | `OrderCancelled`; then `OrderNotDelivered` |
| REV-MINE-04 | A's order with it is `Delivered`, no review | A GETs | 200, `CanReview`, `reasonCode` = `null`, `review` = `null` |
| REV-MINE-05 | A and B each reviewed it | A GETs | 200, `Reviewed`, A's review with the `ModeratedReviewDto` fields |
| REV-MINE-06 | A's review is hidden for "Spam" | A GETs | 200, `Reviewed`, `isHidden` = `true`, `hiddenReason` = "Spam" |
| REV-MINE-07 | A deleted their review | A GETs | 200, `CanReview`, `review` = `null` |
| REV-MINE-08 | a product | GET with no token; A GETs an unknown product | 401; 404 |

---

## Operation: `saveMyReview` (PUT /api/products/{productId}/reviews/mine)

Creates the caller's review, or replaces its rating and comment.

**Security:** `Customer`

**Request**: body is `SaveReviewRequest`, e.g. `{ "rating": 5, "comment": "Fast and quiet." }`. Any other field is ignored. An omitted `comment` means `null`.

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 201 | created, or written again after a delete | `ModeratedReviewDto` | `Location: /api/products/{productId}/reviews/mine` |
| 200 | replaced | `ModeratedReviewDto` | |
| 400 | `rating` or `comment` breaks the rules | ProblemDetails + `errors.<field>` | |
| 401 | no / invalid token | — | |
| 404 | the product is unknown or not visible to the caller | ProblemDetails | |
| 409 | the caller may not review this product | ProblemDetails, `title` = "Only customers who received this product can review it.", extension `reasonCode` | |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-SAVE-01 | A has a `Delivered` order with the product | A PUTs rating 5 and `"  Fast and quiet.  "` | 201, `Location` set, trimmed comment, `authorName` = A's full name, `isVerifiedPurchase` = `true`, `isEdited` = `isHidden` = `false`, `createdAt` = `updatedAt` ≈ now UTC; the public list shows it |
| REV-SAVE-02 | A's review | A PUTs rating 2 and no comment | 200, same `id` and `createdAt`, rating 2, `comment` = `null`, later `updatedAt`, `isEdited` = `true` (also in the public list); still one review |
| REV-SAVE-03 | A's review | A PUTs the same rating and comment | 200, `isEdited` = `false`, `updatedAt` unchanged |
| REV-SAVE-04 | A's order with the product moves `Pending` → `Confirmed` → `Shipping` → `Delivered` | A PUTs at each status | 409 with `OrderNotDelivered` three times, then 201 |
| REV-SAVE-05 | A's order is `Cancelled`; B never ordered | A PUTs; B PUTs | 409 `OrderCancelled`; 409 `NotPurchased`; no review created |
| REV-SAVE-06 | A's `Delivered` order has P1 only | A PUTs a review on P2 | 409 `NotPurchased` |
| REV-SAVE-07 | another user's `Delivered` order has the product | an Admin with no order PUTs | 409 `NotPurchased` |
| REV-SAVE-08 | A may review | A PUTs rating 0, 6, and none | 400, `errors.rating` present each time, no review created |
| REV-SAVE-09 | A may review | A PUTs a 1001-character comment, then a blank one | 400, `errors.comment` present; then 201 with `comment` = `null` |
| REV-SAVE-10 | A's hidden review | A PUTs new text with `"isHidden": false` | 200, new text, still hidden with the same `hiddenReason`, still not public |
| REV-SAVE-11 | A's public review, deleted by A | A PUTs again | 201, same `id`, later `createdAt`, `isEdited` = `false`, public again, `reviewCount` = 1 |
| REV-SAVE-12 | A's hidden review, deleted by A | A PUTs again | 201, same `id`, still hidden with the same `hiddenReason`, not public, `reviewCount` = 0 |
| REV-SAVE-13 | a product | PUT with no token; A PUTs on an unknown product | 401; 404 |

---

## Operation: `deleteMyReview` (DELETE /api/products/{productId}/reviews/mine)

Soft-deletes the caller's review, hidden or not.

**Security:** `Customer`

**Responses**

| Status | When | Body |
|--------|------|------|
| 204 | deleted | — |
| 401 | no / invalid token | — |
| 404 | the caller has no review here (or already deleted it), or the product is unknown or not visible to them | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-DELETE-01 | reviews by A (1) and B (5) | A DELETEs, then DELETEs again | 204, then 404; only B's is public, `averageRating` = 5; the row still exists in the database |
| REV-DELETE-02 | A's hidden review with an open recheck request | A DELETEs | 204; gone from `listAllReviews`; after A writes again, `recheckRequestedAt` = `null` |
| REV-DELETE-03 | B's review, none by A | A DELETEs | 404, B's review still public |
| REV-DELETE-04 | A's review | DELETE with no token | 401, still public |

---

## Operation: `requestRecheck` (POST /api/products/{productId}/reviews/mine/recheck)

Opens a recheck request for the caller's hidden review. No body. The review stays hidden. Editing first is not required.

**Security:** `Customer`

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the request is open | `ModeratedReviewDto` |
| 401 | no / invalid token | — |
| 404 | the caller has no review here, or the product is unknown or not visible to them | ProblemDetails |
| 409 | the review is not hidden | ProblemDetails, `title` = "Only a hidden review can be checked again." |
| 409 | a request is already open | ProblemDetails, `title` = "This review is already waiting to be checked." |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-RECHECK-01 | A's hidden review, edited by A | A POSTs | 200, `recheckRequestedAt` ≈ now UTC, still hidden and not public; it appears in `listAllReviews?recheckRequested=true` |
| REV-RECHECK-02 | an open request | A POSTs again | 409 "already waiting" title, still one `RecheckRequested` history entry |
| REV-RECHECK-03 | A's public review; B has no review | A POSTs; B POSTs | 409 "Only a hidden review" title; 404 |
| REV-RECHECK-04 | an open request | an Admin hides again with reason "Still spam"; A POSTs again | `recheckRequestedAt` = `null` and `hiddenReason` = "Still spam"; then 200 |
| REV-RECHECK-05 | A's hidden review | POST with no token | 401 |

---

## Operation: `listAllReviews` (GET /api/reviews)

Moderation list over every product, inactive ones included, newest first (`createdAt` descending, then `id` descending). Deleted reviews are left out.

**Security:** `Admin`

**Request**

```yaml
parameters:
  - { name: page,             in: query, schema: { type: integer, minimum: 1, default: 1 } }
  - { name: pageSize,         in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
  - { name: productId,        in: query, schema: { type: integer } }
  - { name: isHidden,         in: query, schema: { type: boolean }, description: "Omitted = both" }
  - { name: recheckRequested, in: query, schema: { type: boolean, default: false }, description: "true = only hidden reviews with an open request" }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | always, even when empty | `PagedResult<ModeratedReviewDto>` |
| 400 | bad `page` / `pageSize` | ProblemDetails + `errors.<param>` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-ADMIN-01 | a public review on P1, a hidden one on P2, a deleted one on P1 | an Admin GETs | the first two, newest first, with product name and slug, `totalCount` = 2 |
| REV-ADMIN-02 | the same setup | GET `?isHidden=true`, `?isHidden=false`, `?productId=<P1>` | the hidden one; the public one; the public one |
| REV-ADMIN-03 | a product | GET with no token, then with a Customer token; `?pageSize=101` as Admin | 401, 403; 400 with `errors.pageSize` |

---

## Operation: `setReviewVisibility` (PUT /api/reviews/{id}/visibility)

Hides a review with a reason, or restores it.
- Hiding an already hidden review is a new decision: it replaces the reason and closes an open recheck request.
- Restoring a review that is not hidden changes nothing and adds no history entry.

**Security:** `Admin`

**Request**: body is `SetReviewVisibilityRequest`, e.g. `{ "isHidden": true, "reason": "Spam" }`. Any other field is ignored.

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | set | `ModeratedReviewDto` |
| 400 | `isHidden` missing, `reason` blank when hiding, or over 500 characters | ProblemDetails + `errors.isHidden` / `errors.reason` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no such review, or its author deleted it | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-HIDE-01 | a review, an Admin token | PUT `isHidden: true` with `"  Spam  "` | 200, `isHidden` = `true`, `hiddenReason` = "Spam", `isEdited` = `false`, `updatedAt` unchanged; not public |
| REV-HIDE-02 | a review, an Admin token | PUT `isHidden: true` with no reason, a blank one, and 501 characters | 400, `errors.reason` present each time, still public |
| REV-HIDE-03 | a hidden review with an open recheck request | PUT `isHidden: false` | 200, `hiddenReason` = `recheckRequestedAt` = `null`; public again |
| REV-HIDE-04 | A's review (rating 1, "Bad"), an Admin token | PUT hide, then restore, each with `"rating": 5, "comment": "Great"` | rating and comment unchanged both times |
| REV-HIDE-05 | an Admin token | PUT `{}`; PUT a valid body on `/api/reviews/999/visibility`; PUT on a deleted review | 400 with `errors.isHidden`; 404; 404 |
| REV-HIDE-06 | A's review | PUT with no token, then with A's token | 401, then 403; still public |

---

## Operation: `listModerationHistory` (GET /api/reviews/{id}/moderation-history)

Newest first (`id` descending). Also works for a deleted review.

**Security:** `Admin`

**Request**: `page` and `pageSize` as usual.

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the review exists, deleted or not | `PagedResult<ModerationEntryDto>` |
| 400 | bad `page` / `pageSize` | ProblemDetails + `errors.<param>` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no such review | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| REV-HISTORY-01 | a review hidden for "Spam", rechecked by A, restored with no reason, restored again | an Admin GETs | `Restored` (null), `RecheckRequested` (null, A's name), `Hidden` ("Spam", the Admin's name); `totalCount` = 3 |
| REV-HISTORY-02 | a hidden review deleted, written again, then hidden for "Again" | an Admin GETs after the delete and at the end | 1 entry; then 2 entries on the same `id` |
| REV-HISTORY-03 | a review | GET with no token, then with its author's token; an Admin GETs `/api/reviews/999/moderation-history` | 401, 403; 404 |

---

## Open questions

None. Decided by the owner on 2026-12-25: soft delete works on hidden reviews too, writing again reuses the row and keeps the moderation state, a reason is required to hide, and hidden reviews are reachable only through the Admin API.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-25 | Initial contract, `Approved` | the `test(reviews)` commit |
