# API contracts

One file per resource: `products.md`, `orders.md`, `auth.md`... Copy [_template.md](_template.md) to start a new one.

We work **design-first**: the contract is written and reviewed before any code and is the source of truth. Shapes use OpenAPI 3.1 YAML. In dev, the API serves its generated spec at `/openapi/v1.json` (built into ASP.NET Core). If that spec disagrees with the contract, the code is wrong.

## Conventions (apply to every endpoint unless the contract says otherwise)

- Base path `/api`. JSON only, `camelCase` fields. Plural resource nouns: `/api/products/{id}`.
- Auth: `Authorization: Bearer <jwt>`. Each endpoint lists `Public`, `Customer` or `Admin`.
- Missing or invalid token → `401`. Valid token but wrong role → `403`.
- Pagination on every list: `?page=1&pageSize=20` (`pageSize` max 100). Response shape:
  ```json
  { "items": [], "page": 1, "pageSize": 20, "totalCount": 0 }
  ```
- Errors are always [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) `ProblemDetails`. Validation errors include `errors: { field: [messages] }`.
- Status codes: `200` read/update, `201` + `Location` create, `204` delete/no body, `400` validation, `404` not found or not yours, `409` business-rule conflict (out of stock, bad status transition, duplicate).
- Money is a JSON number in VND, always a whole number of đồng ([ADR-006](../decisions.md#adr-006)). Dates are ISO-8601 UTC (`2026-12-21T10:00:00Z`).

## Workflow

Every endpoint goes through these steps, in order:

1. **Contract.** Write or update `docs/api/<resource>.md` from the template: every field, every status code, every business rule, and acceptance criteria with IDs. Mark it `Draft`. If it has open questions, ask the user. A contract with open questions gets no tests.
2. **Commit 1: tests.** Write one test per acceptance-criterion ID, with the ID in the test name (`THG_CREATE_01_returns_201_and_location`). Mark the contract `Approved`.
   - Test files live in `backend/tests/`, one class per operation: `tests/ShopLaptop.Tests/Api/<Resource>/<OperationId>Tests.cs`.
   - Use `WebApplicationFactory<Program>` against the local test database (see [architecture.md](../architecture.md#tests)). Go through HTTP, not by calling services directly.
   - The tests must compile. Add an empty DTO or a stub endpoint that returns `501` if needed, and put those stubs in this commit too. The tests must fail.
   - Commit message: `test(<resource>): <endpoint> contract tests`
3. **Commit 2: implementation.** Make the tests pass. **This commit must not add, change or delete any file under `backend/tests/` or in `docs/api/`.**
   - Commit message: `feat(<resource>): implement <endpoint>`
   - Check before committing: `git diff --cached --name-only -- backend/tests docs/api` must print nothing. Then `dotnet test` must be green.
4. **If a test looks wrong:** stop and say why. Do not change it in the implementation commit. A fix goes contract → tests in its own `test(...)` commit, then the implementation continues.

## Contracts

| Resource | File | Status |
|----------|------|--------|
| Auth | [auth.md](auth.md) | `Approved` |
| Brands | [brands.md](brands.md) | `Approved` |
| Categories | [categories.md](categories.md) | `Approved` |
| Products | [products.md](products.md) | `Approved` |
| Orders | [orders.md](orders.md) | `Approved` |
| Reviews | [reviews.md](reviews.md) | `Approved` |
| Favorites | [favorites.md](favorites.md) | `Approved` |
| Chat | [chat.md](chat.md) | `Approved` |
| Profile | [profile.md](profile.md) | `Approved` |
| Dashboard | [dashboard.md](dashboard.md) | `Approved` |
| Customers | [customers.md](customers.md) | `Approved` |
| AI Insights | [ai-insights.md](ai-insights.md) | `Approved` |
| Promotions | [promotions.md](promotions.md) | `Approved` |
