# Categories API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-21 |
| **Domain rules used** | [domain-model.md](../domain-model.md#entities) `Category` |

## Summary

Laptop categories (Gaming, Office, Ultrabook, Workstation...). Anyone can read them, for example to fill the category filter. Admins create, rename and delete them.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `listCategories` | `GET /api/categories` | Public | Paged list, sorted by name |
| `getCategory` | `GET /api/categories/{id}` | Public | One category |
| `createCategory` | `POST /api/categories` | Admin | Create a category |
| `updateCategory` | `PUT /api/categories/{id}` | Admin | Rename a category |
| `deleteCategory` | `DELETE /api/categories/{id}` | Admin | Delete a category |

## Shared behaviour

**Name**
- Trimmed before it is validated and stored. Must be 1–100 characters after trimming.
- Unique, case-insensitive: `Gaming` and `GAMING` clash.

**Slug**: the server generates it from the name. Clients never send it.
1. Lowercase the name.
2. Replace `đ` with `d`, then remove diacritics (`ă` → `a`, `ộ` → `o`).
3. Replace each run of characters other than `a-z` and `0-9` with one `-`.
4. Trim `-` from both ends.

Example: `"  Gaming  Pro! "` → `gaming-pro`.
- A name whose slug comes out empty (e.g. `"!!!"`) is invalid: 400 with `errors.name`.
- The slug is unique. A different name that gives an existing slug (`Office` exists, create `OFFICE!`) is a conflict: 409.
- Renaming regenerates the slug.

**Auth for writes**: `Admin`. No token or an invalid token → 401. A `Customer` token → 403. These checks run before validation and before the 404 lookup.

## Schemas

```yaml
CategoryDto:
  type: object
  required: [id, name, slug]
  properties:
    id:   { type: integer, example: 1 }
    name: { type: string, maxLength: 100, example: "Gaming Pro" }
    slug: { type: string, maxLength: 100, example: "gaming-pro" }

CategoryRequest:            # used by create and update
  type: object
  required: [name]
  properties:
    name: { type: string, minLength: 1, maxLength: 100, description: "Trimmed; see Name rules", example: "Gaming Pro" }

PagedResult<CategoryDto>:   # shared paging shape from README.md
  type: object
  required: [items, page, pageSize, totalCount]
  properties:
    items:      { type: array, items: { $ref: CategoryDto } }
    page:       { type: integer, example: 1 }
    pageSize:   { type: integer, example: 20 }
    totalCount: { type: integer, example: 0 }
```

---

## Operation: `listCategories` (GET /api/categories)

Returns categories sorted by `name` ascending (case-insensitive), then by `id`.

**Security:** `Public`

**Request**

```yaml
parameters:
  - { name: page,     in: query, required: false, schema: { type: integer, minimum: 1, default: 1 } }
  - { name: pageSize, in: query, required: false, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | always, even when empty | `PagedResult<CategoryDto>` |
| 400 | `page` < 1, or `pageSize` outside 1–100 | ProblemDetails + `errors.page` / `errors.pageSize` |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CAT-LIST-01 | categories `office`, `Gaming`, `Ultrabook` | GET with no token and no params | 200, names in order `Gaming`, `office`, `Ultrabook`, `page` = 1, `pageSize` = 20, `totalCount` = 3 |
| CAT-LIST-02 | 5 categories | GET `?page=2&pageSize=2` | 200, the 3rd and 4th categories by name, `totalCount` = 5 |
| CAT-LIST-03 | no categories | GET | 200, `items` = `[]`, `totalCount` = 0 |
| CAT-LIST-04 | — | GET `?pageSize=101` | 400, `errors.pageSize` present |
| CAT-LIST-05 | — | GET `?page=0` | 400, `errors.page` present |

---

## Operation: `getCategory` (GET /api/categories/{id})

**Security:** `Public`

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the category exists | `CategoryDto` |
| 404 | no category with that id | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CAT-GET-01 | a category | GET its id with no token | 200, `CategoryDto` with its `id`, `name`, `slug` |
| CAT-GET-02 | no categories | GET `/api/categories/999` | 404 |

---

## Operation: `createCategory` (POST /api/categories)

Creates one category.

**Security:** `Admin`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: CategoryRequest }
      example: { name: "Gaming Pro" }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 201 | created | `CategoryDto` | `Location: /api/categories/{id}` |
| 400 | name missing, blank, longer than 100 after trimming, or gives an empty slug | ProblemDetails + `errors.name` | |
| 401 | no / invalid token | — | |
| 403 | not Admin | — | |
| 409 | the name or the slug is already taken | ProblemDetails, `title` = "Category already exists." | |

```json
// 201 example
{ "id": 1, "name": "Gaming Pro", "slug": "gaming-pro" }
```

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CAT-CREATE-01 | an Admin token | POST `{ "name": "Business Laptop" }` | 201, `name` = `Business Laptop`, `slug` = `business-laptop`, and a GET on `Location` returns the same body |
| CAT-CREATE-02 | an Admin token | POST `{ "name": "  Gaming  Pro! " }` | 201, `name` = `Gaming  Pro!` (trimmed only), `slug` = `gaming-pro` |
| CAT-CREATE-03 | an Admin token | POST `{ "name": "Văn phòng Đồ họa" }` | 201, `slug` = `van-phong-do-hoa` |
| CAT-CREATE-04 | an Admin token | POST `{ "name": "   " }` | 400, `errors.name` present, no category created |
| CAT-CREATE-05 | an Admin token | POST a name of 101 characters | 400, `errors.name` present |
| CAT-CREATE-06 | an Admin token | POST `{ "name": "!!!" }` | 400, `errors.name` present |
| CAT-CREATE-07 | category `Gaming` exists | POST `{ "name": "GAMING" }` | 409, `title` = "Category already exists.", still one category |
| CAT-CREATE-08 | category `Office` exists | POST `{ "name": "OFFICE!" }` | 409, `title` = "Category already exists." |
| CAT-CREATE-09 | no token | POST a valid body | 401, no category created |
| CAT-CREATE-10 | a Customer token | POST a valid body | 403, no category created |

---

## Operation: `updateCategory` (PUT /api/categories/{id})

Renames a category and regenerates its slug.

**Security:** `Admin`

**Request**: body is `CategoryRequest`, as for create.

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | updated | `CategoryDto` |
| 400 | as for create | ProblemDetails + `errors.name` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no category with that id | ProblemDetails |
| 409 | the name or slug belongs to another category | ProblemDetails, `title` = "Category already exists." |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CAT-UPDATE-01 | category `Gaming`, an Admin token | PUT `{ "name": "Gaming RTX" }` | 200, `name` = `Gaming RTX`, `slug` = `gaming-rtx`, and GET returns the same |
| CAT-UPDATE-02 | category `gaming`, an Admin token | PUT `{ "name": "Gaming" }` on the same category | 200, `name` = `Gaming` (renaming to itself is not a conflict) |
| CAT-UPDATE-03 | categories `Gaming` and `Office`, an Admin token | PUT `{ "name": "office" }` on `Gaming` | 409, `title` = "Category already exists.", `Gaming` unchanged |
| CAT-UPDATE-04 | an Admin token | PUT a valid body on `/api/categories/999` | 404 |
| CAT-UPDATE-05 | category `Gaming`, an Admin token | PUT `{ "name": "" }` | 400, `errors.name` present, `Gaming` unchanged |
| CAT-UPDATE-06 | category `Gaming`, no token | PUT a valid body | 401 |
| CAT-UPDATE-07 | category `Gaming`, a Customer token | PUT a valid body | 403 |

---

## Operation: `deleteCategory` (DELETE /api/categories/{id})

Hard-deletes a category.

**Security:** `Admin`

**Responses**

| Status | When | Body |
|--------|------|------|
| 204 | deleted | — |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no category with that id | ProblemDetails |
| 409 | any product (active or not) uses the category | ProblemDetails, `title` = "Category is still used by products." |

**Business rules**
- A category that any product uses, active or not, cannot be deleted: 409 ([products.md](products.md#shared-behaviour)).

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| CAT-DELETE-01 | a category, an Admin token | DELETE its id | 204, and a GET on it returns 404 |
| CAT-DELETE-02 | an Admin token | DELETE `/api/categories/999` | 404 |
| CAT-DELETE-03 | a category, no token | DELETE its id | 401, the category still exists |
| CAT-DELETE-04 | a category, a Customer token | DELETE its id | 403, the category still exists |
| CAT-DELETE-05 | a category used by a product, an Admin token | DELETE its id | 409, `title` = "Category is still used by products.", the category still exists |

---

## Open questions

- None.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-21 | Initial contract, `Approved` | the `test(brands, categories)` commit |
| 2026-12-22 | Added `CAT-DELETE-05`: delete of a category used by products returns 409 | the `test(products)` commit |
