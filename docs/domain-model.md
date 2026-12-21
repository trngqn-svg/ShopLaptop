# Domain model

Status: `Draft`. Field lists are the MVP. Add fields through a migration and update this file in the same change.

```
Brand 1──* Product *──1 Category
Product 1──* ProductImage
User 1──* Order 1──* OrderItem *──1 Product
User 1──* RefreshToken
```

## Entities

**Brand**: `Id`, `Name` (unique, ≤100), `Slug` (unique)

**Category**: `Id`, `Name` (unique, ≤100), `Slug` (unique). Examples: Gaming, Office, Ultrabook, Workstation

**Product**
| Field | Type | Rule |
|-------|------|------|
| `Id` | int | PK |
| `Sku` | string ≤50 | unique |
| `Name` | string ≤200 | required |
| `Slug` | string ≤220 | unique, used in URLs |
| `Description` | text | optional |
| `Price` | decimal(18,2) | > 0 |
| `Stock` | int | ≥ 0 |
| `BrandId`, `CategoryId` | int | FK, required |
| `Cpu`, `Gpu` | string ≤100 | required / optional |
| `RamGb` | int | > 0 |
| `StorageGb` | int | > 0 |
| `ScreenInches` | decimal(3,1) | > 0 |
| `IsActive` | bool | inactive products are hidden from customers |
| `CreatedAt`, `UpdatedAt` | UTC timestamp | set by server |

**ProductImage**: `Id`, `ProductId`, `Url`, `SortOrder`. The first image by `SortOrder` is the thumbnail.

**User**: `AppUser : IdentityUser` (in Infrastructure) adds `FullName` (≤200). Core entities refer to a user by `string UserId` only.

**RefreshToken** (table `RefreshTokens`): `Id` (int), `UserId` (FK, cascade delete), `TokenHash` (SHA-256 of the raw token, lowercase hex, unique), `CreatedAt`, `ExpiresAt` (created + 7 days), `RevokedAt` (UTC, null while active), `ReplacedById` (the token it was rotated into, nullable). The raw token is never stored. Active = not revoked and not expired. `Email`, `PhoneNumber` and the password hash come from Identity. Email is the login name and is unique.

**Order**
| Field | Rule |
|-------|------|
| `Id`, `UserId` | FK to user |
| `Status` | `Pending`, `Confirmed`, `Shipping`, `Delivered`, `Cancelled` (stored as string) |
| `ShippingName`, `ShippingPhone`, `ShippingAddress` | required, copied at checkout |
| `Total` | decimal(18,2), computed by the server = Σ items |
| `CreatedAt` | UTC |

**OrderItem**: `Id`, `OrderId`, `ProductId`, `ProductName` and `UnitPrice` (snapshots taken at order time), `Quantity` (≥1). Line total = `UnitPrice × Quantity`.

## Business rules

1. **The server sets prices.** The client sends only `productId` + `quantity`. The server reads current prices from the DB.
2. **Stock is checked atomically.** Creating an order checks every item's stock and decrements it in one transaction. If any item is short, the whole order fails with 409 and nothing changes.
3. **Snapshots.** Order items keep the product name and price from the moment of purchase. Later product edits do not change old orders.
4. **Status transitions** (anything else returns 409):
   - `Pending` → `Confirmed` | `Cancelled`
   - `Confirmed` → `Shipping` | `Cancelled`
   - `Shipping` → `Delivered`
   - Cancelling returns the items' quantities to stock.
5. **Ownership.** A customer can read and cancel only their own orders, and only while `Pending`. Someone else's order returns 404, not 403, so we don't reveal that it exists.
6. **Soft delete for products.** Set `IsActive = false`. Never hard-delete a product that has order items.
