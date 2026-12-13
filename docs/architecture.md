# ReSellX System Architecture

**ReSellX — AI-Powered B2B + B2C Surplus Inventory Marketplace**  
*Tagline: Give Surplus a Second Chance.*

## 1. High-Level Architecture

```
+-------------------------------------------------------------------+
|  React 19 + TypeScript + Vite + Tailwind CSS v4 (Root Frontend)   |
|  - EntryAuthScreen (Buyer / Seller / Admin + Forgot Password)     |
|  - BuyerStorefront + ProductDetailModal + Cart/Orders/Wishlist    |
|  - SellerDashboard (Analytics, AI Pricing, Inventory, Orders)     |
|  - AdminDashboard (Users, Seller KYC, Moderation, Recovery KPIs)  |
+---------------------------------+---------------------------------+
                                  | REST API (JSON + JWT Bearer)
                                  | Vite dev proxy: /api -> :8000
+---------------------------------v---------------------------------+
|  FastAPI Backend (backend/app/)                                   |
|  - Auth & RBAC (Argon2 hashing + PyJWT access tokens)             |
|  - Marketplace, Cart, Transactional Orders (row locking)          |
|  - Food Safety & Prohibited Listing Validation                    |
|  - Local Secure Image Uploads (/uploads)                          |
+----------------+----------------------------------+---------------+
                 |                                  |
     +-----------v------------+         +-----------v------------+
     |  ai_engine/            |         |  PostgreSQL Database   |
     |  - smart_pricing.py    |         |  (SQLAlchemy 2.0 +     |
     |    (Rule-Based Engine) |         |   Alembic Migrations)  |
     |  - buyer_matching.py   |         |  11 Core Tables +      |
     |    (M=0.4C+0.3L+0.2Q   |         |  Wishlist & Reset      |
     |     +0.1P Weighted)    |         +------------------------+
     +------------------------+
```

## 2. Database Schema (11 Core Tables + Support Tables)
Managed via SQLAlchemy 2.0 (`backend/app/models/models.py`) and Alembic (`backend/alembic/`):
1. `users` — Buyers, Sellers, and Admins with Argon2 password hashes and `is_active` flags.
2. `businesses` — Seller shop metadata, Ranchi locality, pickup address, license/FSSAI ID, and `verification_status` (`pending`, `verified`, `rejected`).
3. `products` — Bilingual (`title_en`, `title_hi`) surplus listings, category, condition, inventory age, food safety dates (`expiry_date`, `best_before_date`, `storage_requirements`), and moderation status.
4. `inventory` — `available_quantity`, `reserved_quantity`, `sold_quantity` with non-negative check constraints.
5. `pricing` — `mrp`, `purchase_cost`, `selling_price`, `min_floor_price`, `max_ceiling_price`, `discount_percent`, and cached AI pricing insights.
6. `orders` — Seller-isolated orders with statuses (`Pending`, `Confirmed`, `Processing`, `Ready for Pickup`, `Completed`, `Cancelled`), `payment_method` (`Cash on Pickup` / `Simulated Checkout`), and cancellation details.
7. `order_items` — Line-item price and seller snapshot at order time.
8. `matches` — Persisted weighted buyer compatibility matches per product.
9. `reviews` — Verified buyer ratings (1–5) and comments on seller businesses.
10. `carts` — Persistent shopping cart per user.
11. `cart_items` — Cart line items with unique `(cart_id, product_id)` constraint.
12. `wishlist_items` & `password_reset_tokens` — Supporting user wishlist persistence and hashed password-reset tokens.

## 3. AI Engines (`ai_engine/`)
- **Smart Pricing Engine (`ai_engine/smart_pricing.py`)**: Transparent, deterministic **rule-based** engine (not a trained ML model). Evaluates original MRP, category, stock age, condition grade (`A+`/`A`/`B`), demand level, and food expiry proximity to compute `Suggested Selling Price = Original Price × (1 - Recommended Discount Rate)`, clamped strictly at or above the seller's `min_floor_price`.
- **Buyer Matching Engine (`ai_engine/buyer_matching.py`)**: Ranks Ranchi B2B/B2C buyer profiles using `M = 0.40C + 0.30L + 0.20Q + 0.10P` where `C` = Category Compatibility, `L` = Ranchi Locality Proximity, `Q` = Quantity Compatibility, and `P` = Price Compatibility. Clearly flags synthetic demo profiles (`is_demo_profile = true`) when real buyer preference history is limited.

## 4. Food Safety & Compliance
- Rejects expired food listings (`expiry_date < today` or `best_before_date < today`), invalid date ordering, negative prices/quantities, and prohibited keywords.
- Seller business accounts require `verification_status == "verified"` from an Admin before publishing products.
- **Compliance Note**: Verify applicable FSSAI registration, labeling, and hygiene requirements before commercial launch.

