# Brands API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-21 |
| **Domain rules used** | [domain-model.md](../domain-model.md#entities) `Brand` |

## Summary

Laptop brands (ASUS, Dell, Lenovo...). Anyone can read them, for example to fill the brand filter. Admins create, rename and delete them.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `listBrands` | `GET /api/brands` | Public | Paged list, sorted by name |
| `getBrand` | `GET /api/brands/{id}` | Public | One brand |
| `createBrand` | `POST /api/brands` | Admin | Create a brand |
| `updateBrand` | `PUT /api/brands/{id}` | Admin | Rename a brand |
| `deleteBrand` | `DELETE /api/brands/{id}` | Admin | Delete a brand |

## Shared behaviour

**Name**
- Trimmed before it is validated and stored. Must be 1–100 characters after trimming.
- Unique, case-insensitive: `Dell` and `DELL` clash.

**Slug**: the server generates it from the name. Clients never send it.
1. Lowercase the name.
2. Replace `đ` with `d`, then remove diacritics (`ă` → `a`, `ộ` → `o`).
3. Replace each run of characters other than `a-z` and `0-9` with one `-`.
4. Trim `-` from both ends.

Example: `"  Lenovo  Legion! "` → `lenovo-legion`.
- A name whose slug comes out empty (e.g. `"!!!"`) is invalid: 400 with `errors.name`.
- The slug is unique. A different name that gives an existing slug (`Acer` exists, create `ACER!`) is a conflict: 409.
- Renaming regenerates the slug.

**Auth for writes**: `Admin`. No token or an invalid token → 401. A `Customer` token → 403. These checks run before validation and before the 404 lookup.

## Schemas

```yaml
BrandDto:
  type: object
  required: [id, name, slug]
  properties:
    id:   { type: integer, example: 1 }
    name: { type: string, maxLength: 100, example: "Lenovo Legion" }
    slug: { type: string, maxLength: 100, example: "lenovo-legion" }

BrandRequest:            # used by create and update
  type: object
  required: [name]
  properties:
    name: { type: string, minLength: 1, maxLength: 100, description: "Trimmed; see Name rules", example: "Lenovo Legion" }

PagedResult<BrandDto>:   # shared paging shape from README.md
  type: object
  required: [items, page, pageSize, totalCount]
  properties:
    items:      { type: array, items: { $ref: BrandDto } }
    page:       { type: integer, example: 1 }
    pageSize:   { type: integer, example: 20 }
    totalCount: { type: integer, example: 0 }
```

---

## Operation: `listBrands` (GET /api/brands)

Returns brands sorted by `name` ascending (case-insensitive), then by `id`.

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
| 200 | always, even when empty | `PagedResult<BrandDto>` |
| 400 | `page` < 1, or `pageSize` outside 1–100 | ProblemDetails + `errors.page` / `errors.pageSize` |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| BRD-LIST-01 | brands `dell`, `Asus`, `Lenovo` | GET with no token and no params | 200, names in order `Asus`, `dell`, `Lenovo`, `page` = 1, `pageSize` = 20, `totalCount` = 3 |
| BRD-LIST-02 | 5 brands | GET `?page=2&pageSize=2` | 200, the 3rd and 4th brands by name, `totalCount` = 5 |
| BRD-LIST-03 | no brands | GET | 200, `items` = `[]`, `totalCount` = 0 |
| BRD-LIST-04 | — | GET `?pageSize=101` | 400, `errors.pageSize` present |
| BRD-LIST-05 | — | GET `?page=0` | 400, `errors.page` present |

---

## Operation: `getBrand` (GET /api/brands/{id})

**Security:** `Public`

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | the brand exists | `BrandDto` |
| 404 | no brand with that id | ProblemDetails |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| BRD-GET-01 | a brand | GET its id with no token | 200, `BrandDto` with its `id`, `name`, `slug` |
| BRD-GET-02 | no brands | GET `/api/brands/999` | 404 |

---

## Operation: `createBrand` (POST /api/brands)

Creates one brand.

**Security:** `Admin`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: BrandRequest }
      example: { name: "Lenovo Legion" }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 201 | created | `BrandDto` | `Location: /api/brands/{id}` |
| 400 | name missing, blank, longer than 100 after trimming, or gives an empty slug | ProblemDetails + `errors.name` | |
| 401 | no / invalid token | — | |
| 403 | not Admin | — | |
| 409 | the name or the slug is already taken | ProblemDetails, `title` = "Brand already exists." | |

```json
// 201 example
{ "id": 1, "name": "Lenovo Legion", "slug": "lenovo-legion" }
```

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| BRD-CREATE-01 | an Admin token | POST `{ "name": "Dell Technologies" }` | 201, `name` = `Dell Technologies`, `slug` = `dell-technologies`, and a GET on `Location` returns the same body |
| BRD-CREATE-02 | an Admin token | POST `{ "name": "  Lenovo  Legion! " }` | 201, `name` = `Lenovo  Legion!` (trimmed only), `slug` = `lenovo-legion` |
| BRD-CREATE-03 | an Admin token | POST `{ "name": "Điện Máy Xanh" }` | 201, `slug` = `dien-may-xanh` |
| BRD-CREATE-04 | an Admin token | POST `{ "name": "   " }` | 400, `errors.name` present, no brand created |
| BRD-CREATE-05 | an Admin token | POST a name of 101 characters | 400, `errors.name` present |
| BRD-CREATE-06 | an Admin token | POST `{ "name": "!!!" }` | 400, `errors.name` present |
| BRD-CREATE-07 | brand `Dell` exists | POST `{ "name": "DELL" }` | 409, `title` = "Brand already exists.", still one brand |
| BRD-CREATE-08 | brand `Acer` exists | POST `{ "name": "ACER!" }` | 409, `title` = "Brand already exists." |
| BRD-CREATE-09 | no token | POST a valid body | 401, no brand created |
| BRD-CREATE-10 | a Customer token | POST a valid body | 403, no brand created |

---

## Operation: `updateBrand` (PUT /api/brands/{id})

Renames a brand and regenerates its slug.

**Security:** `Admin`

**Request**: body is `BrandRequest`, as for create.

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | updated | `BrandDto` |
| 400 | as for create | ProblemDetails + `errors.name` |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no brand with that id | ProblemDetails |
| 409 | the name or slug belongs to another brand | ProblemDetails, `title` = "Brand already exists." |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| BRD-UPDATE-01 | brand `Dell`, an Admin token | PUT `{ "name": "Dell Alienware" }` | 200, `name` = `Dell Alienware`, `slug` = `dell-alienware`, and GET returns the same |
| BRD-UPDATE-02 | brand `dell`, an Admin token | PUT `{ "name": "Dell" }` on the same brand | 200, `name` = `Dell` (renaming to itself is not a conflict) |
| BRD-UPDATE-03 | brands `Dell` and `Asus`, an Admin token | PUT `{ "name": "asus" }` on `Dell` | 409, `title` = "Brand already exists.", `Dell` unchanged |
| BRD-UPDATE-04 | an Admin token | PUT a valid body on `/api/brands/999` | 404 |
| BRD-UPDATE-05 | brand `Dell`, an Admin token | PUT `{ "name": "" }` | 400, `errors.name` present, `Dell` unchanged |
| BRD-UPDATE-06 | brand `Dell`, no token | PUT a valid body | 401 |
| BRD-UPDATE-07 | brand `Dell`, a Customer token | PUT a valid body | 403 |

---

## Operation: `deleteBrand` (DELETE /api/brands/{id})

Hard-deletes a brand.

**Security:** `Admin`

**Responses**

| Status | When | Body |
|--------|------|------|
| 204 | deleted | — |
| 401 | no / invalid token | — |
| 403 | not Admin | — |
| 404 | no brand with that id | ProblemDetails |
| 409 | any product (active or not) uses the brand | ProblemDetails, `title` = "Brand is still used by products." |

**Business rules**
- A brand that any product uses, active or not, cannot be deleted: 409 ([products.md](products.md#shared-behaviour)).

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| BRD-DELETE-01 | a brand, an Admin token | DELETE its id | 204, and a GET on it returns 404 |
| BRD-DELETE-02 | an Admin token | DELETE `/api/brands/999` | 404 |
| BRD-DELETE-03 | a brand, no token | DELETE its id | 401, the brand still exists |
| BRD-DELETE-04 | a brand, a Customer token | DELETE its id | 403, the brand still exists |
| BRD-DELETE-05 | a brand used by a product, an Admin token | DELETE its id | 409, `title` = "Brand is still used by products.", the brand still exists |

---

## Open questions

- None.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-21 | Initial contract, `Approved` | the `test(brands, categories)` commit |
| 2026-12-22 | Added `BRD-DELETE-05`: delete of a brand used by products returns 409 | the `test(products)` commit |
