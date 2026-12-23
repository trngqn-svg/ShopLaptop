# Architecture

## Big picture

```
Browser ──> React SPA (Vite, :5173) ──/api/*──> ASP.NET Core Web API (:7001) ──> PostgreSQL (:5432)
              dev: Vite proxy forwards /api      Controllers → Services → EF Core
```

- The frontend and backend are separate apps. They share nothing except the HTTP contract in [api/](api/).
- In production the built SPA (`frontend/dist`) is served by any static host or reverse proxy. `/api/*` is routed to the API on the same origin, so CORS is only needed in dev.

## Backend layers

| Project | Holds | May reference |
|---------|-------|---------------|
| `ShopLaptop.Core` | Entities, DTOs, service interfaces + implementations, business rules, domain exceptions | nothing |
| `ShopLaptop.Infrastructure` | `AppDbContext`, `AppUser` (Identity types stay out of Core), EF configurations, migrations, seeding, repository implementations, token service | Core |
| `ShopLaptop.Api` | Controllers, `Program.cs`, DI registration, auth setup, global exception handler | Core, Infrastructure |
| `ShopLaptop.Tests` | Contract/integration tests (`WebApplicationFactory`) and unit tests for Core | all |

Request flow: `Controller` (validates request DTO, reads user id from claims) → `IService` in Core (business rules) → `AppDbContext` / repository → returns DTO → controller maps to HTTP status.

Errors: services throw domain exceptions (`NotFoundException`, `ConflictException`, `ValidationException`). One global handler maps them to `ProblemDetails` (404/409/400). Unknown exceptions become 500 without leaking stack traces.

## Data

- PostgreSQL 16+ via `Npgsql.EntityFrameworkCore.PostgreSQL`, code-first migrations in Infrastructure.
- Money: C# `decimal` → Postgres `numeric(18,2)`.
- Timestamps: `DateTime` in UTC → `timestamp with time zone`. Never store local time.
- Concurrency on stock: map Postgres's built-in `xmin` column as the row version on `Product`: `[Timestamp] public uint Version { get; set; }`. Two checkouts then cannot oversell. A conflict throws `DbUpdateConcurrencyException`, which returns 409.
- Connection string key: `ConnectionStrings:Default`.

## Configuration

- Backend: `backend/.env` (gitignored; template in `backend/.env.example`). `DotEnv.Load()` at the top of `Program.cs` copies it into environment variables, so `Key__Sub=value` becomes config `Key:Sub`. Real environment variables win, so prod just sets them and has no `.env`.
- Frontend: `frontend/.env`, read by Vite. `API_PROXY_TARGET` sets the dev proxy target. Any `VITE_*` variable ends up in the browser bundle, so never put secrets there.

## Auth

ASP.NET Core Identity (user store, password hashing, lockout, roles) + JWT bearer tokens issued by our own `/api/auth/*` endpoints. See [decisions.md](decisions.md#adr-002).

- Access token: JWT, 15 min, sent as `Authorization: Bearer <token>`. Frontend keeps it in memory only.
- Refresh token: random string, 7 days, stored hashed in the DB, sent as an `httpOnly; Secure; SameSite=Strict` cookie on `/api/auth`. Rotated on every refresh.
- Roles in the JWT `role` claim: `Customer`, `Admin`. Admin endpoints use `[Authorize(Roles = "Admin")]`.
- Register always creates a `Customer`. On startup the app seeds both roles, plus one admin account from config (`Seed:AdminEmail`, `Seed:AdminPassword`), only if no admin exists. No endpoint can grant `Admin`.
- Config keys: `Jwt:Key` (≥32 chars), `Jwt:Issuer`, `Jwt:Audience`.

## Frontend

- `src/api/client.ts`: the single fetch wrapper. It adds the bearer token, refreshes once on 401, and turns `ProblemDetails` into thrown errors.
- `src/api/<resource>.ts`: typed functions per contract (`getProducts`, `createOrder`...).
- `src/types/`: TS types that mirror backend DTOs exactly (same names, camelCase fields).
- Tailwind CSS v4, tokens in `src/index.css` ([ADR-005](decisions.md#adr-005)). Product list filters live in the URL query string.
- TanStack Query for server state. React Router for routes. The cart lives in context + `localStorage` (cart data only, never tokens).

## Local setup

```bash
# 1. Database: local PostgreSQL 16+ must be running on localhost:5432
#    The app DB is created by `dotnet ef database update`. The test DB is created by the tests.

# 2. Backend (one-time: dotnet tool install --global dotnet-ef)
cd backend
cp .env.example .env   # then fill in the Postgres password, Jwt__Key and Seed__AdminPassword
dotnet ef database update -p src/ShopLaptop.Infrastructure -s src/ShopLaptop.Api
dotnet run --project src/ShopLaptop.Api

# 3. Frontend
cd frontend && cp .env.example .env && npm install && npm run dev
```

## Tests

Backend tests use a **separate database, `shoplaptop_test`, on the same local Postgres**. They never touch the dev database.

- Connection string: `ConnectionStrings__Test`, from `backend/.env` or the real env var (CI). The fixture is in `tests/ShopLaptop.Tests/Support/`; API test classes inherit `ApiTestBase`.
- A shared xUnit fixture starts `WebApplicationFactory<Program>` and points `ConnectionStrings:Default` at the test DB. Once per run, it drops and recreates the DB and applies migrations.
- Before each test, the fixture truncates all tables (`TRUNCATE ... RESTART IDENTITY CASCADE`) except `__EFMigrationsHistory`, then re-seeds the roles. Every test starts from an empty DB and arranges its own data.
- **Safety guard:** the fixture refuses to run unless the database name ends with `_test`.
- Tests share one DB, so they run sequentially: put all API test classes in one xUnit `[Collection]`.
- Never use the EF in-memory provider. It ignores constraints, transactions and Postgres behaviour.
- CI ([ci.yml](../.github/workflows/ci.yml)) runs the backend tests and the frontend lint and build on every PR and every push to `main`.
