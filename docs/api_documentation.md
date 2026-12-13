# ReSellX REST API Documentation

Base URL: `http://localhost:8000/api`  
Interactive Swagger UI: `http://localhost:8000/docs`  
ReDoc: `http://localhost:8000/redoc`

All protected endpoints expect `Authorization: Bearer <JWT_ACCESS_TOKEN>`.

---

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a `buyer` or `seller` account (`admin` self-registration is blocked).
- `POST /api/auth/login` — Authenticate with email or 10-digit mobile + password; returns JWT & user session.
- `POST /api/auth/logout` — Session logout confirmation.
- `GET /api/auth/me` — Validate current JWT and return active user session.
- `PUT /api/auth/profile` — Update user and seller business profile fields.
- `POST /api/auth/change-password` — Change password with current password verification.
- `POST /api/auth/forgot-password` — Generate password-reset token (returns `dev_reset_token` in development mode).
- `POST /api/auth/reset-password` — Complete password reset using token.

## Products & Marketplace (`/api/products`, `/api/sellers`)
- `GET /api/products` — Query active marketplace listings with `q`, `category`, `locality`, `seller`, `min_price`, `max_price`, `min_discount`, `condition`, `fulfillment`, and `sort_by` (`featured`, `price_asc`, `price_desc`, `discount_desc`, `newest`).
- `GET /api/products/{id}` — Retrieve full product detail.
- `POST /api/products` — Create a surplus listing (enforces seller verification, food expiry safety, prohibited keyword checks, and non-negative pricing/stock).
- `PUT /api/products/{id}` — Edit existing product details, price, or stock.
- `PATCH /api/products/{id}/status` — Pause (`paused`) or resume (`active`) a listing.
- `DELETE /api/products/{id}` — Delete a listing (owner or admin).
- `GET /api/sellers` — List verified Ranchi sellers with average ratings.

## Seller Dashboard (`/api/seller`)
- `GET /api/seller/dashboard` — Live DB metrics (`totalListings`, `activeListings`, `totalOrders`, `completedOrders`, `pendingOrders`, `totalRevenue`, `availableInventory`, `soldInventory`, `verificationStatus`).
- `GET /api/seller/products` — List products belonging to the authenticated seller.
- `GET /api/seller/orders` — List incoming orders belonging to the authenticated seller.
- `PATCH /api/seller/orders/{id}/status` — Transition order status (`Confirmed`, `Processing`, `Ready for Pickup`, `Completed`, `Cancelled`).

## AI Engines (`/api/ai`)
- `POST /api/ai/price` — Compute rule-based smart selling price (`Suggested Selling Price = Original Price × (1 - Recommended Discount Rate)` clamped above seller minimum price).
- `GET /api/ai/matches/{product_id}` — Compute & store weighted buyer matches (`M = 0.40C + 0.30L + 0.20Q + 0.10P`).
- `GET /api/ai/recommendations` — Ranked recommendations for buyer storefront locality.

## Cart, Wishlist & Orders (`/api/cart`, `/api/wishlist`, `/api/orders`)
- `GET /api/cart` — Fetch authenticated user's cart & subtotal.
- `POST /api/cart/items` — Add item to cart with stock limit validation.
- `PUT /api/cart/items/{id}` — Update item quantity (`0` removes item).
- `DELETE /api/cart/items/{id}` — Remove item from cart.
- `DELETE /api/cart` — Empty cart.
- `GET /api/wishlist` — Fetch saved product codes.
- `POST /api/wishlist/{product_id}` — Toggle product in wishlist.
- `POST /api/orders` — Create seller-isolated orders inside a DB transaction with row-level inventory locking (`Cash on Pickup` / `Simulated Checkout` — no real payment processed).
- `GET /api/orders/my` — Buyer order history.
- `GET /api/orders/{id}` — Single order details.
- `PATCH /api/orders/{id}/cancel` — Cancel eligible order within 4-hour window and restore inventory.

## Admin Dashboard (`/api/admin`)
- `GET /api/admin/dashboard` — Global marketplace KPIs.
- `GET /api/admin/users` — Search and filter registered users by role.
- `PATCH /api/admin/users/{id}/status` — Activate or deactivate a user account.
- `GET /api/admin/sellers` — View all seller applications & verified merchants.
- `PATCH /api/admin/sellers/{id}/verification` — Approve or reject seller verification.
- `GET /api/admin/products` — View all listings across statuses.
- `PATCH /api/admin/products/{id}/moderation` — `approve`, `pause`, `reject`, or `remove` a listing.
- `GET /api/admin/orders` — Search and filter all platform orders.
- `PATCH /api/admin/orders/{id}/status` — Admin order status update.
- `GET /api/admin/analytics` — Category distribution, locality breakdown, and inventory recovery metrics.

## Reviews, Uploads & Tools
- `POST /api/reviews` — Submit buyer review (1–5 stars) for a seller.
- `GET /api/reviews/{seller_id}` — Fetch seller reviews.
- `POST /api/uploads/image` — Secure local image upload returning `/uploads/<filename>`.
- `POST /api/tools/freshness-watchdog` — Apply margin-safe 10% markdown on aging `12-20h` fresh produce.

