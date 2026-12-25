# Profile API contract

| | |
|---|---|
| **Status** | `Approved` |
| **Owner / last change** | Tran Trong Quan, 2026-12-26 |
| **Domain rules used** | [auth.md](auth.md#shared-behaviour) (tokens, password policy, lockout), [domain-model.md](../domain-model.md#entities) `User`, `RefreshToken` |

## Summary

A logged-in user changes their own name, phone number, picture and password. Every operation acts on the user in the access token, so no request contains a user id. Admins can use these endpoints for their own account too.

| operationId | Method & path | Auth | Summary |
|-------------|---------------|------|---------|
| `updateProfile` | `PUT /api/profile` | Customer | Change name and phone number |
| `setAvatar` | `PUT /api/profile/avatar` | Customer | Set or replace the picture |
| `deleteAvatar` | `DELETE /api/profile/avatar` | Customer | Remove the picture |
| `changePassword` | `PUT /api/profile/password` | Customer | Change the password and log out all other devices |

There is no `GET /api/profile`: the SPA already has the user from `register`, `login` and `refresh`.

## Shared behaviour

- **`UserDto` in [auth.md](auth.md#schemas) gets two new required fields**, `phoneNumber` and `avatar`, both null for a new user. `register`, `login` and `refresh` return them too.
- **Email cannot be changed.** It is the login name, and the shop cannot send a confirmation email to a new address. Unknown fields such as `email` or `roles` are ignored.
- **Pictures** are stored in the database, in their own table `UserAvatars` (`UserId` as primary key and FK with cascade delete, `Image` bytea), and travel as a data URL inside JSON. The browser crops and shrinks the chosen file to a 256 × 256 JPEG before sending it, so a picture is usually 10–25 KB. The server checks type and size but does not re-encode the image.
- If the token is valid but the user no longer exists, every operation returns 401.

## Schemas

```yaml
UserDto:                 # full shape after this change
  type: object
  required: [id, email, fullName, phoneNumber, avatar, roles]
  properties:
    id:          { type: string }
    email:       { type: string }
    fullName:    { type: string }
    phoneNumber: { type: [string, "null"], example: "0901234567" }
    avatar:      { type: [string, "null"], description: "data URL", example: "data:image/jpeg;base64,/9j/4AAQ..." }
    roles:       { type: array, items: { type: string, enum: [Customer, Admin] } }

UpdateProfileRequest:
  type: object
  required: [fullName]
  properties:
    fullName:    { type: string, minLength: 1, maxLength: 200, description: "Trimmed; blank after trim is invalid" }
    phoneNumber: { type: [string, "null"], description: "Same rule as shippingPhone in orders.md. null, missing or blank clears it" }

SetAvatarRequest:
  type: object
  required: [image]
  properties:
    image: { type: string, description: "data:image/jpeg;base64,<data>; at most 65536 bytes after decoding" }

ChangePasswordRequest:
  type: object
  required: [currentPassword, newPassword]
  properties:
    currentPassword: { type: string }
    newPassword:     { type: string, description: "Must meet the password policy in auth.md" }
```

---

## Operation: `updateProfile` (PUT /api/profile)

Replaces the caller's name and phone number.

**Security:** `Customer`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: UpdateProfileRequest }
      example: { fullName: "Nguyen Van An", phoneNumber: "090 123 4567" }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | saved | `UserDto` |
| 400 | a field fails its rule | ProblemDetails + `errors` (`fullName`, `phoneNumber`) |
| 401 | no / invalid token | — |

**Business rules**
- `fullName` is stored trimmed. `phoneNumber` is stored in the compact form from [orders.md](orders.md).
- Past orders keep the name and phone they were placed with (domain rule 3). Reviews show the new name.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| PRF-UPDATE-01 | a Customer token | PUT `{ "fullName": "  New Name ", "phoneNumber": "090 123-4567" }` | 200, `UserDto` with `fullName` = `New Name`, `phoneNumber` = `0901234567`; the next `login` returns the same values |
| PRF-UPDATE-02 | a user with a phone number | PUT with `phoneNumber: null`, then with `"  "` | 200, `phoneNumber` = null both times |
| PRF-UPDATE-03 | a Customer token | PUT with `fullName: "   "`, then with 201 characters | 400, `errors.fullName` present, nothing changed |
| PRF-UPDATE-04 | a Customer token | PUT with `phoneNumber: "12345"` | 400, `errors.phoneNumber` present, nothing changed |
| PRF-UPDATE-05 | a Customer token | PUT a valid body plus `"email": "x@example.com", "roles": ["Admin"]` | 200, email and roles unchanged |
| PRF-UPDATE-06 | two users | the first one PUTs a valid body | the second user is unchanged |
| PRF-UPDATE-07 | no token | PUT | 401 |
| PRF-UPDATE-08 | a valid token of a user who was deleted | PUT a valid body | 401 |

---

## Operation: `setAvatar` (PUT /api/profile/avatar)

Stores the picture, replacing the old one.

**Security:** `Customer`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: SetAvatarRequest }
      example: { image: "data:image/jpeg;base64,/9j/4AAQ..." }
```

**Responses**

| Status | When | Body |
|--------|------|------|
| 200 | saved | `UserDto`, `avatar` = the picture sent |
| 400 | not a JPEG data URL, invalid base64, or too large | ProblemDetails + `errors.image` |
| 401 | no / invalid token | — |

**Business rules**
- The decoded bytes must start with the JPEG signature `FF D8 FF`. The label in the data URL alone is not trusted.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| PRF-AVATAR-01 | a Customer token | PUT a small JPEG | 200, `avatar` = the data URL sent; the next `login` returns it too |
| PRF-AVATAR-02 | a user with a picture | PUT another JPEG | 200, `avatar` = the new one, still one row for that user |
| PRF-AVATAR-03 | a Customer token | PUT a PNG data URL, then PNG bytes labelled `image/jpeg`, then invalid base64 | 400, `errors.image` present each time, nothing stored |
| PRF-AVATAR-04 | a Customer token | PUT a JPEG of 65537 bytes | 400, `errors.image` present, nothing stored |
| PRF-AVATAR-05 | no token | PUT | 401 |

---

## Operation: `deleteAvatar` (DELETE /api/profile/avatar)

Removes the picture. Idempotent. No request body.

**Security:** `Customer`

**Responses**

| Status | When | Body |
|--------|------|------|
| 204 | always, with or without a picture | — |
| 401 | no / invalid token | — |

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| PRF-AVATARDEL-01 | a user with a picture | DELETE twice | 204 both times; the next `login` returns `avatar` = null |
| PRF-AVATARDEL-02 | no token | DELETE | 401 |

---

## Operation: `changePassword` (PUT /api/profile/password)

Checks the current password, stores the new one, revokes all of the user's refresh tokens and issues a new session for this device.

**Security:** `Customer`

**Request**

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema: { $ref: ChangePasswordRequest }
      example: { currentPassword: "Secret#123", newPassword: "Better#456" }
```

**Responses**

| Status | When | Body | Headers |
|--------|------|------|---------|
| 200 | changed | `AuthResponse` ([auth.md](auth.md#schemas)) | `Set-Cookie: refreshToken=...`, as in `login` |
| 400 | the new password fails the policy, a field is empty, or the current password is wrong or the account is locked | ProblemDetails + `errors` (`currentPassword`, `newPassword`) | no `Set-Cookie` |
| 401 | no / invalid token | — | |

**Business rules**
- A wrong current password is 400, not 401, because the caller's token is valid. `errors.currentPassword` = `["Current password is incorrect."]`.
- A wrong current password counts towards the lockout in auth.md. While locked, even the right one gets the same 400.
- Other devices cannot refresh any more. Their access tokens still work until they expire (at most 15 minutes), as with `logout`.
- The password change and the token changes happen in one transaction.

**Acceptance criteria**

| ID | Given | When | Then |
|----|-------|------|------|
| PRF-PASSWORD-01 | a logged-in user | PUT the right current password and a valid new one | 200, `AuthResponse`, a new refresh cookie; `login` works with the new password and returns 401 with the old one |
| PRF-PASSWORD-02 | a user logged in on two devices | the first one changes the password | the old refresh tokens of both devices are revoked; the new cookie refreshes with 200 |
| PRF-PASSWORD-03 | a logged-in user | PUT a wrong current password | 400, `errors.currentPassword` present, no `Set-Cookie`, the old password still works, no token revoked |
| PRF-PASSWORD-04 | a logged-in user | PUT with `newPassword: "abc"` | 400, `errors.newPassword` present, the old password still works |
| PRF-PASSWORD-05 | a logged-in user | PUT with both fields empty | 400, `errors.currentPassword` and `errors.newPassword` present |
| PRF-PASSWORD-06 | 5 wrong current passwords in a row | PUT the right one | 400, `errors.currentPassword` present, password unchanged |
| PRF-PASSWORD-07 | no token | PUT | 401 |

---

## Open questions

- None.

## Changelog

| Date | Change | Tests updated in commit |
|------|--------|-------------------------|
| 2026-12-26 | Initial contract, `Approved` | the `test(profile)` commit |
