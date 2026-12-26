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

## ADR-004: `.env` files for local configuration
- **Context:** The developer wants one obvious place for local settings in both apps, instead of `dotnet user-secrets` on the backend.
- **Decision:** `backend/.env` and `frontend/.env`, both gitignored, each with a committed `.env.example`. The backend loads its file with a small built-in loader (`ShopLaptop.Api/DotEnv.cs`, no package), using `__` for nested keys. Real environment variables take precedence. Vite reads the frontend file natively.
- **Consequences:** Secrets sit in plain text on the dev machine, the same as user-secrets. Prod uses real environment variables only. Supersedes the user-secrets setup that architecture.md used to describe.

## ADR-005: Tailwind CSS for frontend styling
- **Context:** CLAUDE.md left styling open (Tailwind / CSS Modules / MUI). The UI must use shared tokens and look the same everywhere.
- **Decision:** Tailwind CSS v4 through `@tailwindcss/vite`. Colours, radius and shadows are defined once as tokens in `frontend/src/index.css` (`@theme`) and used by name (`bg-surface`, `text-ink-muted`, `rounded-card`, `shadow-card`). Spacing and type use Tailwind's scale. Shared looks live in components (`Button`, `PriceTag`, `ProductCard`...), not in copied class strings.
- **Why not MUI:** a heavy runtime and its own look to fight. **Why not CSS Modules:** tokens and consistency would need more hand-written CSS.
- **Consequences:** no hex values or arbitrary pixel values in components; a new colour or radius is added to `@theme` first.

## ADR-006: Prices are in VND
- **Context:** The shop sells in Vietnam. Prices were first shown in USD, as in the API examples.
- **Decision:** One currency, VND, in whole đồng. The API rejects prices with decimals. Columns stay `numeric(18,2)`, so no migration is needed. The frontend formats money only in `lib/format.ts`.
- **Consequences:** Amounts stored before this change are USD numbers and must be converted once. Small numbers in contract examples and tests (`1499.00`) are still valid whole amounts.

## ADR-007: The sale price is computed, not stored as the final price
- **Context:** A sale can be switched by hand and can also start and end by itself.
- **Decision:** `Product` stores the sale settings. `finalPrice` is computed in each query from those settings and the current UTC time. `OrderItem.UnitPrice` stores what was actually charged.
- **Consequences:** No background job is needed to start or end a sale. Filtering and sorting by price use an expression, which a plain index on `Price` does not cover; that is fine at this catalogue size.

## ADR-008: The shopping assistant runs in the .NET backend and uses Gemini's free tier
- **Context:** A chat box should suggest laptops. The project is a course demo with no budget for an AI service.
- **Decision:** `POST /api/chat` lives in the existing API. The model finds products only through a read-only search on `IProductService`, behind the `IChatModel` interface. The provider is Google Gemini on the free tier. See [api/chat.md](api/chat.md).
- **Why not a separate Python service:** it would repeat the price and visibility rules, and add a second app to deploy. **Why no vector search:** the catalogue is small and structured, so SQL filters are more exact.
- **Consequences:** Google may use and review the messages, so no user data is sent and the UI says so. The free quota is shared by all visitors; when it runs out a second free model takes over, then a basic product search without AI. The app never switches to a paid quota. Google's terms (18+, no free tier in the EEA, Switzerland and the UK) must be checked again before a real launch.
