# Project overview

ShopLaptop is an online shop that sells laptops. Customers browse and filter laptops, add them to a cart, and place orders. Admins manage the catalogue, stock and orders.

## Users and roles

| Role | Can do |
|------|--------|
| Guest | Browse, search and filter products, view product details, use a cart kept in the browser |
| Customer (`Customer`) | Everything a guest can, plus register/login, place orders, view own order history, cancel own `Pending` orders |
| Admin (`Admin`) | Manage products, brands, categories and stock. View all orders and change order status |

## MVP scope

In scope:
- Product catalogue: list, search, filter (brand, price range, CPU, GPU, RAM, storage), sort, paginate
- Product detail page with specs and images
- Cart: client-side for guests, sent to the server only at checkout
- Checkout: shipping info, payment is **cash on delivery** only
- Order history for customers
- Sale prices: an Admin turns a product's sale on or off, with an optional start and end time
- Reviews: 1–5 stars and a comment, only from users with a `Delivered` order containing that product. One per user and product, editable and deletable by its author, labelled "Verified purchase" and "Edited". Admins can hide a review with a reason and restore it, but never edit its content; authors can ask for a recheck
- Favorites: a logged-in user's private list of saved products, up to 100
- Shopping assistant: a chat box, open to guests, that suggests laptops from the catalogue. Read-only, no history saved on the server, limited messages per day
- Admin: CRUD for products, brands, categories; update stock; update order status; a dashboard with what needs attention and recent sales
- Promotion codes: a percentage or an amount off the order, entered at checkout. One per order, once per customer. Managed by Admins
- Auth: register, login, logout, refresh token

Out of scope for now (do not build without asking):
- Online payment gateways
- Multiple currencies or languages
- Email notifications

## Glossary

| Term | Meaning |
|------|---------|
| SKU | Unique stock code of one product variant. In this project, one product = one SKU |
| Stock | Units available to sell. Never negative |
| Order status | `Pending` → `Confirmed` → `Shipping` → `Delivered`, or `Cancelled` from `Pending`/`Confirmed` |
| Contract | The written spec of an API endpoint in `docs/api/`. Tests are written from it |
