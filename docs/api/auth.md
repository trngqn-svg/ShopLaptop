# Auth API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-21 |
| **Domain rules used** | [architecture.md#auth](../architecture.md#auth), [domain-model.md](../domain-model.md#entities) `User`, `RefreshToken` |

## Summary

Register, log in, refresh and log out. Guests use these endpoints to get an access token (JWT, in memory on the client) and a refresh token (httpOnly cookie). The SPA calls `refresh` on page load to restore the session.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `register` | `POST /api/auth/register` | Public | Create a `Customer` account and log it in |
| `login` | `POST /api/auth/login` | Public | Exchange email + password for tokens |
| `refresh` | `POST /api/auth/refresh` | Public (refresh cookie) | Rotate the refresh token, issue a new access token |
| `logout` | `POST /api/auth/logout` | Public (refresh cookie) | Revoke the refresh token and clear the cookie |

## Shared behaviour

**Access token** (JWT, HMAC-SHA256 signed with `Jwt:Key`)
- Lifetime 15 minutes. `iss` = `Jwt:Issuer`, `aud` = `Jwt:Audience`.
- Claims: `sub` (user id), `email`, `role` (one claim per role), `jti` (unique per token), `exp`.

**Refresh token cookie**, set by `register`, `login` and `refresh`:
```
Set-Cookie: refreshToken=<opaque random value>; Path=/api/auth; Expires=<now + 7 days>; Secure; HttpOnly; SameSite=Strict
```
- The value is at least 32 random bytes, base64url. Only its SHA-256 hash (UTF-8 bytes, lowercase hex) is stored, in table `RefreshTokens`, column `TokenHash`. Tests read that table directly.
- **Clearing** the cookie means `Set-Cookie: refreshToken=; Path=/api/auth; Expires=<a past date>; Secure; HttpOnly; SameSite=Strict`.

**Identity options** (ASP.NET Core Identity defaults unless stated)
- Password: at least 6 characters, with an uppercase letter, a lowercase letter, a digit and a non-alphanumeric character.
- Lockout: after 5 failed logins in a row the account is locked for 5 minutes. This applies to new users too. A successful login resets the counter.
- `User.RequireUniqueEmail = true` (not the Identity default). Email is also the `UserName`. Email comparison is case-insensitive.

## Schemas

```yaml
RegisterRequest:
  type: object
  required: [email, password, fullName]
  description: Unknown fields (e.g. "roles") are ignored.
  properties:
    email:    { type: string, format: email, maxLength: 256, example: "an@example.com" }
    password: { type: string, description: "Must meet the password policy above", example: "Secret#123" }
    fullName: { type: string, minLength: 1, maxLength: 200, description: "Trimmed; blank after trim is invalid", example: "Nguyen Van An" }

LoginRequest:
  type: object
  required: [email, password]
  properties:
    email:    { type: string, example: "an@example.com" }
    password: { type: string, example: "Secret#123" }

AuthResponse:
  type: object
  required: [accessToken, expiresAt, user]
  properties:
    accessToken: { type: string, description: "JWT" }
    expiresAt:   { type: string, format: date-time, description: "UTC expiry of accessToken", example: "2026-12-21T10:15:00Z" }
    user:        { $ref: UserDto }

UserDto:
  type: object
  required: [id, email, fullName, phoneNumber, avatar, roles]
  properties:
    id:       { type: string, example: "3f2b6c1e-8d0a-4b8e-9a51-1c2d3e4f5a6b" }
    email:    { type: string, example: "an@example.com" }
    fullName: { type: string, example: "Nguyen Van An" }
    phoneNumber: { type: [string, "null"], description: "null until set in profile.md", example: "0901234567" }
    avatar:   { type: [string, "null"], description: "JPEG data URL, null until set in profile.md" }
    roles:    { type: array, items: { type: string, enum: [Customer, Admin] }, example: ["Customer"] }
```

---

## Operation: `register` (POST /api/auth/register)

Creates a user with the `Customer` role, then logs them in as `login` does. Writes one `AspNetUsers` row, one user-role row and one `RefreshToken` row.

**Security:** `Public`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: RegisterRequest }
      example: { email: "an@example.com", password: "Secret#123", fullName: "Nguyen Van An" }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 200 | created and logged in (200, not 201: there is no resource URL to point `Location` at) | `AuthResponse` | `Set-Cookie: refreshToken=...` |
| 400 | body fails validation or the password policy | ProblemDetails + `errors` (keys `email`, `password`, `fullName`) | |
| 409 | the email is already registered (any letter case) | ProblemDetails, `title` = "Email already registered." | |

```json
// 200 example
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresAt": "2026-12-21T10:15:00Z",
  "user": { "id": "3f2b6c1e-...", "email": "an@example.com", "fullName": "Nguyen Van An", "phoneNumber": null, "avatar": null, "roles": ["Customer"] }
}
```

**Business rules**
- The new user always gets exactly the `Customer` role. Nothing in the request can grant `Admin`.
- `fullName` is stored trimmed. `email` is stored as sent.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| AUTH-REGISTER-01 | an empty DB | POST a valid body | 200, body matches `AuthResponse`, `user.email`/`fullName` as sent, `user.roles` = `["Customer"]`, `expiresAt` ≈ now + 15 min |
| AUTH-REGISTER-02 | an empty DB | POST a valid body | `accessToken` validates with `Jwt:Key`, `Jwt:Issuer`, `Jwt:Audience`; claims `sub` = `user.id`, `email`, `role` = `Customer`, `jti` present |
| AUTH-REGISTER-03 | an empty DB | POST a valid body | `Set-Cookie` has `refreshToken` with `Path=/api/auth`, `Secure`, `HttpOnly`, `SameSite=Strict`, expiry ≈ now + 7 days; the DB stores its hash, not the raw value |
| AUTH-REGISTER-04 | a user `an@example.com` exists | POST with `AN@Example.com` | 409, `title` = "Email already registered.", still one user |
| AUTH-REGISTER-05 | an empty DB | POST with `email: "not-an-email"` | 400, `errors.email` present, no user created |
| AUTH-REGISTER-06 | an empty DB | POST with `password: "abc"` | 400, `errors.password` present, no user created |
| AUTH-REGISTER-07 | an empty DB | POST with `fullName: "   "` | 400, `errors.fullName` present, no user created |
| AUTH-REGISTER-08 | an empty DB | POST a valid body plus `"roles": ["Admin"]` | 200, `user.roles` = `["Customer"]`, the user is not in the `Admin` role |
| AUTH-REGISTER-09 | an empty DB | POST a valid body | the JSON `user` has `phoneNumber` and `avatar`, both null |

---

## Operation: `login` (POST /api/auth/login)

Checks the credentials and issues an access token plus a new refresh token. Writes one `RefreshToken` row. Updates the failed-login counter.

**Security:** `Public`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: LoginRequest }
      example: { email: "an@example.com", password: "Secret#123" }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 200 | credentials valid and account not locked | `AuthResponse` | `Set-Cookie: refreshToken=...` |
| 400 | `email` or `password` missing or empty | ProblemDetails + `errors` | |
| 401 | unknown email, wrong password, or account locked | ProblemDetails, `title` = "Invalid email or password." | no `Set-Cookie` |

**Business rules**
- Every 401 has the same body, so a caller cannot tell whether an email exists or is locked.
- A wrong password for an existing user counts towards lockout. While locked, even the right password returns 401.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| AUTH-LOGIN-01 | a registered user | POST the right email + password | 200, `AuthResponse` for that user, refresh cookie set as in AUTH-REGISTER-03 |
| AUTH-LOGIN-02 | a registered user | POST with a different email letter case | 200 |
| AUTH-LOGIN-03 | a registered user | POST the wrong password | 401, `title` = "Invalid email or password.", no `Set-Cookie` |
| AUTH-LOGIN-04 | an empty DB | POST an unknown email | 401, same `title` as AUTH-LOGIN-03 |
| AUTH-LOGIN-05 | a registered user with 5 failed logins in a row | POST the right password | 401, same `title` as AUTH-LOGIN-03 |
| AUTH-LOGIN-06 | an admin seeded by `IdentitySeeder` | POST its credentials | 200, `user.roles` = `["Admin"]`, the token has `role` = `Admin` |
| AUTH-LOGIN-07 | an empty DB | POST `{ "email": "", "password": "" }` | 400, `errors.email` and `errors.password` present |

---

## Operation: `refresh` (POST /api/auth/refresh)

Reads the `refreshToken` cookie. If it is valid, it revokes that token, issues a new one (rotation) and returns a new access token. No request body.

**Security:** `Public`. Needs the `refreshToken` cookie.

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 200 | cookie present, token known, not expired, not revoked | `AuthResponse` (roles read fresh from the DB) | `Set-Cookie: refreshToken=<new value>` |
| 401 | cookie missing, unknown, expired or revoked | ProblemDetails, `title` = "Invalid refresh token." | cookie cleared |

**Business rules**
- Rotation: a successful refresh sets `RevokedAt` on the old token and `ReplacedById` to the new one. Each token works once.
- Reuse detection: if a token that was already revoked is presented again, every active refresh token of that user is revoked too. That logs out all their sessions, because the token was probably stolen.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| AUTH-REFRESH-01 | a refresh cookie from login | POST | 200, `AuthResponse`, a new cookie whose value differs from the old one |
| AUTH-REFRESH-02 | a refresh cookie already used once | POST with the old value | 401, `title` = "Invalid refresh token.", cookie cleared, and the token issued by the first refresh is now rejected too |
| AUTH-REFRESH-03 | no cookie | POST | 401, `title` = "Invalid refresh token." |
| AUTH-REFRESH-04 | a refresh token whose `ExpiresAt` is in the past | POST with it | 401 |
| AUTH-REFRESH-05 | a refresh cookie that was logged out | POST with it | 401 |

---

## Operation: `logout` (POST /api/auth/logout)

Revokes the refresh token from the cookie, if there is one, and clears the cookie. Idempotent. The access token stays valid until it expires (at most 15 min), and the client drops it from memory.

**Security:** `Public`. Uses the `refreshToken` cookie if present.

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 204 | always (valid, unknown or missing cookie) | — | cookie cleared |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| AUTH-LOGOUT-01 | a refresh cookie from login | POST | 204, cookie cleared, that token has `RevokedAt` set |
| AUTH-LOGOUT-02 | no cookie | POST | 204 |

---

## Open questions

- None.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-21 | Initial contract, `Approved` | the `test(auth)` commit |
| 2026-12-26 | `UserDto` gains `phoneNumber` and `avatar` ([profile.md](profile.md)) | the `test(profile)` commit |
