# Decisions (ADR log)

Short records of choices that shape the project. Add new ones at the bottom. Do not rewrite old ones. If a decision changes, add a new entry that supersedes it.

Format: **context → decision → consequences**.

## ADR-001: PostgreSQL as the database
- **Context:** The project needs a free, production-grade relational DB. The developer already runs PostgreSQL locally, and there is no Docker.
- **Decision:** PostgreSQL 16+ with `Npgsql.EntityFrameworkCore.PostgreSQL`.
- **Consequences:** Tests run against a separate `shoplaptop_test` database on the local Postgres, which is reset by the test fixture. See [architecture.md](architecture.md#tests). Tests do not use the EF in-memory provider, because it ignores constraints and transactions. Tests run sequentially because they share one DB.

## ADR-002: ASP.NET Core Identity + JWT bearer
- **Context:** Customers and admins need register, login and roles. A React SPA calls the API.
- **Decision:** Identity manages users, password hashing, lockout and roles. Our `/api/auth` endpoints issue a short-lived JWT access token plus a rotating refresh token in an httpOnly cookie.
- **Why not JWT alone:** we would have to write password hashing, lockout, role storage and reset tokens ourselves. That is security code that Identity already gets right.
- **Why not `MapIdentityApi`:** its bearer tokens are opaque and not standard JWTs, and it gives less control over claims and refresh-token handling.
- **Consequences:** `AppDbContext` inherits `IdentityDbContext<AppUser>`. Identity tables live in the same Postgres DB.

## ADR-003: Contract-first, test-first APIs with two commits
- **Context:** Agents implement most endpoints. We want the spec, not the implementer, to decide what "done" means.
- **Decision:** Every endpoint has a contract in `docs/api/`. The tests are written from that contract and committed first. The implementation is committed second and must not touch test files. See [api/README.md](api/README.md#workflow).
- **Consequences:** The test commit is red on purpose. Spec mistakes are fixed by changing the contract and tests first, never by bending the tests to fit the code.
