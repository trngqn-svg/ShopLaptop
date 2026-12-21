# <Resource> API contract

<!--
HOW TO USE THIS TEMPLATE
- Copy to docs/api/<resource>.md (plural, kebab-case: products.md, orders.md, auth.md).
- One "## Operation" section per endpoint. Delete every <placeholder> and every comment.
- Shapes are written as OpenAPI 3.1 YAML so they are exact and can later be merged into one openapi.yaml.
- Shared conventions (errors, paging, status codes, auth header) are in README.md. Do not repeat them here,
  only state what is different or specific.
- Every acceptance criterion gets an ID. Test names include that ID, so each test traces back to one line here.
-->

| | |
|---|---|
| **Status** | `Draft` → `Approved` (set when the test commit lands; after that, change tests first) |
| **Owner / last change** | <name>, <YYYY-MM-DD> |
| **Domain rules used** | [domain-model.md](../domain-model.md#business-rules) rules <n, n> |

## Summary

<1–3 sentences: what this resource is and who uses these endpoints.>

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `listThings` | `GET /api/things` | Public | <...> |
| `getThing` | `GET /api/things/{id}` | Public | <...> |
| `createThing` | `POST /api/things` | Admin | <...> |

## Schemas

<!-- Request and response DTOs. Names match the C# DTO and the TS type exactly. -->

```yaml
ThingDto:
  type: object
  required: [id, name, price]
  properties:
    id:    { type: integer, example: 1 }
    name:  { type: string, maxLength: 200, example: "ASUS ROG Strix G16" }
    price: { type: number, format: decimal, minimum: 0.01, example: 1499.00 }
    note:  { type: [string, "null"], description: "null when not set" }

CreateThingRequest:
  type: object
  required: [name, price]
  additionalProperties: false
  properties:
    name:  { type: string, minLength: 1, maxLength: 200 }
    price: { type: number, format: decimal, minimum: 0.01 }
```

---

## Operation: `createThing` (POST /api/things)

<What it does, in one sentence. Side effects: what is written, what changes.>

**Security:** `Admin` <!-- Public | Customer | Admin. Customer = any logged-in user. -->

**Request**

```yaml
parameters: []          # path / query params: name, in, required, schema
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: CreateThingRequest }
      example: { name: "ASUS ROG Strix G16", price: 1499.00 }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 201 | created | `ThingDto` | `Location: /api/things/{id}` |
| 400 | body fails schema or validation | ProblemDetails + `errors` | |
| 401 | no / invalid token | — | |
| 403 | not Admin | — | |
| 409 | <business conflict, e.g. duplicate sku> | ProblemDetails, `title` = "<exact title>" | |

```json
// 201 example
{ "id": 1, "name": "ASUS ROG Strix G16", "price": 1499.00, "note": null }
```

**Business rules**
- <Each rule this operation enforces, written so it can be checked. Example: "`sku` is unique, case-insensitive.">

**Acceptance criteria** <!-- Given / When / Then. One line = one test. ID = <RES>-<OP>-<nn>. -->

| ID | Given | When | Then |
|----|-------|------|------|
| THG-CREATE-01 | an Admin token, valid body | POST | 201, body matches `ThingDto`, `Location` resolves via GET |
| THG-CREATE-02 | an Admin token, `price: 0` | POST | 400, `errors.price` present |
| THG-CREATE-03 | no token | POST | 401 |
| THG-CREATE-04 | a Customer token | POST | 403 |
| THG-CREATE-05 | an existing thing with the same sku | POST | 409, nothing new in DB |

---

## Open questions

<!-- Anything undecided. A contract with open questions stays Draft and must not get tests yet. -->
- <...>

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| <YYYY-MM-DD> | Initial contract | <hash> |
