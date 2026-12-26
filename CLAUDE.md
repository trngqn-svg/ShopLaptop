# ShopLaptop

An online laptop shop. The ASP.NET Core Web API (.NET 10) is in `backend/`, the React + TypeScript + Vite SPA is in `frontend/`, and the database is PostgreSQL.
The two halves talk only over HTTP/JSON under `/api/*`.

**First time here? Read [docs/README.md](docs/README.md) before you change anything.** It covers the overview, architecture, domain rules and API contracts.
Before working on an endpoint, read its contract in `docs/api/`.

> Lines marked `TODO` are defaults to confirm. A doc that disagrees with the code is a bug: fix whichever one is wrong.

## Commands

Run from the folder shown. Run the relevant check before you say a task is done. Backend tests need local Postgres running and use the separate `shoplaptop_test` DB ([docs/architecture.md](docs/architecture.md#tests)).

| Task | Folder | Command |
|------|--------|---------|
| Build | `backend/` | `dotnet build` |
| Run API (https://localhost:7001) | `backend/` | `dotnet run --project src/ShopLaptop.Api` |
| Test | `backend/` | `dotnet test` |
| One test class | `backend/` | `dotnet test --filter "FullyQualifiedName~<ClassName>"` |
| Add migration | `backend/` | `dotnet ef migrations add <Name> -p src/ShopLaptop.Infrastructure -s src/ShopLaptop.Api` |
| Apply migrations | `backend/` | `dotnet ef database update -p src/ShopLaptop.Infrastructure -s src/ShopLaptop.Api` |
| Install | `frontend/` | `npm install` |
| Dev server (http://localhost:5173, proxies `/api`) | `frontend/` | `npm run dev` |
| Lint + type-check | `frontend/` | `npm run lint && npx tsc -b` |
| Production build | `frontend/` | `npm run build` |

Local DB setup is in [docs/architecture.md](docs/architecture.md#local-setup).

## API workflow: contract → tests → implementation (mandatory)

Every new or changed endpoint follows these steps. Full details are in [docs/api/README.md](docs/api/README.md#workflow).

1. **Contract first.** Write or update `docs/api/<resource>.md` from `docs/api/_template.md` (design-first, OpenAPI 3.1 shapes, acceptance criteria with IDs). If the contract is missing, unclear or has open questions, ask. Do not guess.
2. **Commit 1: tests only.** Write one test per acceptance-criterion ID, with the ID in the test name. Add only compile stubs (empty DTOs, an endpoint returning 501). The tests must fail. Message: `test(<resource>): ...`
3. **Commit 2: implementation only.** Make those tests pass **without touching any test file**. This commit must not add, change or delete anything under `backend/tests/` or `docs/api/`. Message: `feat(<resource>): ...`
   Before committing, check that `git diff --cached --name-only -- backend/tests docs/api` prints nothing and that `dotnet test` is green.
4. **If a test seems wrong, stop and explain why.** Never weaken, skip or delete a test to make the code pass. Fixes go contract → tests in a new `test(...)` commit, then you continue the implementation.

Never combine the two steps into one commit, and never amend the test commit during implementation.

Work that is not an endpoint (project scaffolding, config, migrations with no API change, frontend UI) uses normal single commits.

## Backend rules

- Layers: `Api` → `Infrastructure` → `Core`. Core references nothing. Business logic lives in Core services, and controllers stay thin.
- Never return EF entities. Return DTOs only.
- Use `async` all the way through with a `CancellationToken`. No `.Result` or `.Wait()`. Use `AsNoTracking()` for reads. Paginate every list (max 100).
- Money is `decimal` (Postgres `numeric(18,2)`), and timestamps are UTC. **The server computes all prices and totals.** Never trust a price from the client.
- Check stock and decrement it in the same transaction as order creation (`xmin` concurrency token on `Product`).
- Return errors as `ProblemDetails` from one global exception handler. Services throw domain exceptions, and controllers don't use try/catch.
- Auth is ASP.NET Core Identity + JWT. Admin endpoints use `[Authorize(Roles = "Admin")]`. Someone else's order returns 404.
- Keep secrets out of `appsettings.json`. Locally they live in `backend/.env` (gitignored, copy from `.env.example`). In prod, use real environment variables ([ADR-004](docs/decisions.md#adr-004)).
- Every schema change needs a new migration. Never edit an applied migration.
- Tests use the real local Postgres test DB (`shoplaptop_test`), never the EF in-memory provider and never the dev DB.

## Frontend rules

- Function components and hooks, TypeScript `strict`, no `any`.
- All HTTP goes through `src/api/` (one `client.ts` + one module per resource). Components never call `fetch` directly.
- `src/types/` mirrors the backend DTOs exactly. When a contract changes, update the types and API module in the same change.
- Use TanStack Query for server state and React Router for routing. No Redux unless asked. Styling: Tailwind CSS v4; design tokens live in `src/index.css` (`@theme`) ([ADR-005](docs/decisions.md#adr-005)).
- Keep the access token in memory only and the refresh token in an httpOnly cookie. `localStorage` may hold the cart, never tokens.
- Every page that fetches must handle loading, error and empty states. Use semantic HTML, `alt` text, labelled inputs and keyboard access.

**Reuse before you create.** Before writing any UI, look in `src/components/`. If a component already does the job (a button, card, input, modal, price tag, product card...), use it. If it is close but not quite right, add a prop or variant to the existing component. Do not copy it or create a look-alike. Create a new shared component only when nothing similar exists.

**Consistent UI**
- Colours, spacing, font sizes, radius and shadows come from the shared theme/tokens. No hard-coded hex values or magic pixel numbers in components.
- The same thing looks and behaves the same everywhere: one button style per action type, one way to show prices, errors, loading and empty states.
- There are two page frames: `components/Layout.tsx` (storefront) and `pages/admin/AdminLayout.tsx` (admin area). Pages do not rebuild them.

**Split files**
- One component per file, named like the component (`ProductCard.tsx`).
- Keep files small. If a component grows past ~150 lines, or does more than one job, split out the sub-components or move logic into a custom hook (`useXxx.ts`).
- Pages (`src/pages/`) only compose components and hooks. Reusable pieces go to `src/components/`. Pieces used by one page live next to that page.
- No business logic or data fetching inside presentational components. They take props and render.

## Working agreements

- Keep changes small and focused. Do not refactor or add packages unless the task needs it.
- If you change a domain rule or make a big stack decision, update `docs/domain-model.md` or add an entry to `docs/decisions.md`.
- Ask before deleting data, dropping tables, or changing auth/security behaviour.
- Never commit `bin/`, `obj/`, `node_modules/`, `.env*`, or secrets.
- Personal, uncommitted notes go in `CLAUDE.local.md` (gitignored).
