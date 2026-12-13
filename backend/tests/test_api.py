from datetime import date, timedelta
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Point tests at an isolated SQLite test database before importing app
BACKEND_DIR = Path(__file__).resolve().parent.parent
TEST_DB = BACKEND_DIR / "test_resellx.db"
if TEST_DB.exists():
    TEST_DB.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-for-resellx-pytest-suite-2026"
os.environ["PASSWORD_RESET_MODE"] = "development"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    if TEST_DB.exists():
        try:
            TEST_DB.unlink()
        except PermissionError:
            pass


def _auth_headers(token: str):
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_products(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    prods = client.get("/api/products")
    assert prods.status_code == 200
    data = prods.json()
    assert len(data) >= 26
    assert any(p["locality"] == "Kanke Road" for p in data)
    assert all("Kanke" not in p["titleEn"] for p in data)


def test_buyer_registration_login_profile_and_password_reset(client: TestClient):
    reg = client.post(
        "/api/auth/register",
        json={
            "role": "buyer",
            "full_name": "Vikram Munda",
            "email": "vikram.munda@ranchi.in",
            "mobile": "9835112233",
            "password": "BuyerPassword123",
            "locality": "Lalpur",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert reg.json()["session"]["role"] == "buyer"

    # Cannot self-register as admin
    admin_reg = client.post(
        "/api/auth/register",
        json={
            "role": "admin",
            "full_name": "Fake Admin",
            "email": "fake@ranchi.in",
            "mobile": "9835112299",
            "password": "Password123",
        },
    )
    assert admin_reg.status_code == 422

    # Me & Profile update
    me = client.get("/api/auth/me", headers=_auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == "vikram.munda@ranchi.in"

    upd = client.put(
        "/api/auth/profile",
        headers=_auth_headers(token),
        json={"locality": "Bariatu", "address": "Bariatu Housing Colony, Ranchi"},
    )
    assert upd.status_code == 200
    assert upd.json()["locality"] == "Bariatu"

    # Change password
    ch = client.post(
        "/api/auth/change-password",
        headers=_auth_headers(token),
        json={"current_password": "BuyerPassword123", "new_password": "NewBuyerPass456"},
    )
    assert ch.status_code == 200

    # Forgot & Reset password flow
    forgot = client.post("/api/auth/forgot-password", json={"identifier": "vikram.munda@ranchi.in"})
    assert forgot.status_code == 200
    reset_tok = forgot.json()["dev_reset_token"]
    reset = client.post(
        "/api/auth/reset-password",
        json={"token": reset_tok, "new_password": "ResetBuyerPass789"},
    )
    assert reset.status_code == 200

    login = client.post(
        "/api/auth/login",
        json={"identifier": "9835112233", "password": "ResetBuyerPass789", "role": "buyer"},
    )
    assert login.status_code == 200


def test_seller_onboarding_verification_and_product_lifecycle(client: TestClient):
    # Register new seller -> starts pending verification
    s_reg = client.post(
        "/api/auth/register",
        json={
            "role": "seller",
            "full_name": "Prachi Kumari",
            "shop_name": "Prachi Textiles Ranchi",
            "business_type": "Fashion, Apparel & Garments",
            "locality": "Upper Bazar",
            "pickup_address": "Shop 8, Cloth Market, Upper Bazar, Ranchi",
            "license_number": "GST-20PRACHI",
            "mobile": "9123456780",
            "email": "prachi.textiles@ranchi.in",
            "password": "SellerPass#1",
        },
    )
    assert s_reg.status_code == 201
    seller_token = s_reg.json()["access_token"]
    seller_id = s_reg.json()["session"]["sellerId"]
    assert s_reg.json()["session"]["verificationStatus"] == "pending"

    # Unverified seller cannot publish products
    blocked = client.post(
        "/api/products",
        headers=_auth_headers(seller_token),
        json={
            "titleEn": "Unverified Denim Pack",
            "category": "Fashion, Apparel & Garments",
            "locality": "Upper Bazar",
            "sellingPrice": 499,
            "mrp": 999,
            "stockCount": 5,
        },
    )
    assert blocked.status_code == 403

    # Admin logs in and verifies the seller
    admin_login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@resellx.in", "password": "Admin@ReSellX2026", "role": "admin"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]

    verify_res = client.patch(
        f"/api/admin/sellers/{seller_id}/verification",
        headers=_auth_headers(admin_token),
        json={"verification_status": "verified", "notes": "KYC checked"},
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["verificationStatus"] == "verified"

    # Food safety check: expired food item rejected
    expired_food = client.post(
        "/api/products",
        headers=_auth_headers(seller_token),
        json={
            "titleEn": "Expired Paneer",
            "category": "Bakery, Sweets & Dairy",
            "locality": "Upper Bazar",
            "sellingPrice": 100,
            "mrp": 150,
            "stockCount": 2,
            "expiryDate": str(date.today() - timedelta(days=1)),
        },
    )
    assert expired_food.status_code == 400

    # Prohibited listing rejected
    prohibited = client.post(
        "/api/products",
        headers=_auth_headers(seller_token),
        json={
            "titleEn": "Recalled Counterfeit Device",
            "category": "Electronics, Appliances & Lighting",
            "locality": "Upper Bazar",
            "sellingPrice": 400,
            "mrp": 800,
            "stockCount": 2,
        },
    )
    assert prohibited.status_code == 400

    # Verified seller creates valid product
    created = client.post(
        "/api/products",
        headers=_auth_headers(seller_token),
        json={
            "titleEn": "Classic Fit Indigo Denim Jeans",
            "category": "Fashion, Apparel & Garments",
            "locality": "Upper Bazar",
            "sellingPrice": 499,
            "mrp": 999,
            "purchaseCost": 350,
            "minFloor": 420,
            "maxCeiling": 750,
            "unitMode": "lot_pieces",
            "unitType": "Pieces",
            "unitQuantity": 1,
            "stockCount": 10,
            "inventoryAge": "1m",
            "conditionGrade": "A+",
        },
    )
    assert created.status_code == 201
    prod_code = created.json()["id"]

    # Pause & Resume product
    paused = client.patch(
        f"/api/products/{prod_code}/status",
        headers=_auth_headers(seller_token),
        json={"status": "paused"},
    )
    assert paused.status_code == 200
    assert paused.json()["approved"] is False

    resumed = client.patch(
        f"/api/products/{prod_code}/status",
        headers=_auth_headers(seller_token),
        json={"status": "active"},
    )
    assert resumed.status_code == 200
    assert resumed.json()["approved"] is True

    # Edit product
    edited = client.put(
        f"/api/products/{prod_code}",
        headers=_auth_headers(seller_token),
        json={"sellingPrice": 520, "stockCount": 8},
    )
    assert edited.status_code == 200
    assert edited.json()["sellingPrice"] == 520
    assert edited.json()["stockCount"] == 8

    # Seller Dashboard KPIs
    sd = client.get("/api/seller/dashboard", headers=_auth_headers(seller_token))
    assert sd.status_code == 200
    assert sd.json()["totalListings"] == 1
    assert sd.json()["availableInventory"] == 8

    # AI Smart Pricing & Buyer Matching
    ai_price = client.post(
        "/api/ai/price",
        json={
            "original_price": 999,
            "min_price": 450,
            "max_ceiling": 850,
            "purchase_cost": 350,
            "category": "Fashion, Apparel & Garments",
            "stock_age": "1m",
            "condition": "A+",
            "demand_level": "medium",
        },
    )
    assert ai_price.status_code == 200
    assert ai_price.json()["suggested_price"] >= 450
    assert ai_price.json()["engine_type"] == "rule_based"

    matches = client.get(f"/api/ai/matches/{prod_code}")
    assert matches.status_code == 200
    assert len(matches.json()["matches"]) > 0
    first_m = matches.json()["matches"][0]
    expected_m = round(
        0.40 * first_m["category_score"]
        + 0.30 * first_m["location_score"]
        + 0.20 * first_m["quantity_score"]
        + 0.10 * first_m["price_score"],
        2,
    )
    assert abs(first_m["total_score"] - expected_m) < 0.05


def test_cart_order_stock_locking_cancellation_and_admin_analytics(client: TestClient):
    buyer_login = client.post(
        "/api/auth/login",
        json={"identifier": "buyer.demo@resellx.in", "password": "Buyer@ReSellX2026", "role": "buyer"},
    )
    assert buyer_login.status_code == 200
    buyer_token = buyer_login.json()["access_token"]

    # Check stock on prod-1
    p1 = client.get("/api/products/prod-1").json()
    initial_stock = p1["stockCount"]

    # Prevent adding more than stock
    too_many = client.post(
        "/api/cart/items",
        headers=_auth_headers(buyer_token),
        json={"productId": "prod-1", "quantity": initial_stock + 5},
    )
    assert too_many.status_code == 400

    # Add 2 units
    added = client.post(
        "/api/cart/items",
        headers=_auth_headers(buyer_token),
        json={"productId": "prod-1", "quantity": 2},
    )
    assert added.status_code == 200
    assert added.json()["totalItems"] == 2

    # Place order
    placed = client.post(
        "/api/orders",
        headers=_auth_headers(buyer_token),
        json={
            "fulfillmentMode": "Self-Pickup",
            "paymentMethod": "Cash on Pickup",
            "buyerName": "Aarav Sharma",
            "buyerPhone": "+91 9835100001",
            "deliveryLocality": "Lalpur",
            "deliveryAddress": "",
        },
    )
    assert placed.status_code == 201
    order_code = placed.json()[0]["id"]
    assert placed.json()[0]["paymentStatus"] == "Pending"
    assert placed.json()[0]["invoiceNumber"].startswith("RSX-INV-")
    invoice_pdf = client.get(
        f"/api/orders/{order_code}/invoice.pdf",
        headers=_auth_headers(buyer_token),
    )
    assert invoice_pdf.status_code == 200
    assert invoice_pdf.headers["content-type"].startswith("application/pdf")

    # Stock deducted
    p1_after = client.get("/api/products/prod-1").json()
    assert p1_after["stockCount"] == initial_stock - 2

    # Cancel order restores stock
    cancelled = client.patch(
        f"/api/orders/{order_code}/cancel",
        headers=_auth_headers(buyer_token),
        json={
            "reason": "Ordered wrong quantity",
            "reviewText": "Switching to a larger vegetable crate for hostel mess.",
        },
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "Cancelled"
    p1_restored = client.get("/api/products/prod-1").json()
    assert p1_restored["stockCount"] == initial_stock

    # Admin dashboard & analytics
    admin_login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@resellx.in", "password": "Admin@ReSellX2026", "role": "admin"},
    )
    admin_token = admin_login.json()["access_token"]

    dash = client.get("/api/admin/dashboard", headers=_auth_headers(admin_token))
    assert dash.status_code == 200
    assert dash.json()["totalProducts"] >= 26

    analytics = client.get("/api/admin/analytics", headers=_auth_headers(admin_token))
    assert analytics.status_code == 200
    assert len(analytics.json()["categoryDistribution"]) > 0


def test_search_filters_seller_order_transitions_reviews_upload_and_moderation(client: TestClient):
    # Search, filter, and sort
    filtered = client.get(
        "/api/products",
        params={"q": "Rice", "locality": "Kokar", "min_price": 100, "max_price": 1000, "sort_by": "price_asc"},
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) >= 1
    assert "Kokar" in filtered.json()[0]["locality"]

    # Buyer login for cart -> order -> seller status progression -> review -> upload
    buyer_token = client.post(
        "/api/auth/login",
        json={"identifier": "buyer.demo@resellx.in", "password": "Buyer@ReSellX2026", "role": "buyer"},
    ).json()["access_token"]

    # Image upload (valid PNG bytes)
    png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
    up_res = client.post(
        "/api/uploads/image",
        headers=_auth_headers(buyer_token),
        files={"file": ("test.png", png_bytes, "image/png")},
    )
    assert up_res.status_code == 200
    assert up_res.json()["ok"] is True
    uploaded_file = BACKEND_DIR / "uploads" / up_res.json()["filename"]
    if uploaded_file.exists():
        uploaded_file.unlink()

    # Add prod-1 to cart and place order
    client.post(
        "/api/cart/items",
        headers=_auth_headers(buyer_token),
        json={"productId": "prod-1", "quantity": 1},
    )
    order_res = client.post(
        "/api/orders",
        headers=_auth_headers(buyer_token),
        json={
            "fulfillmentMode": "Self-Pickup",
            "paymentMethod": "Cash on Pickup",
            "buyerName": "Aarav Sharma",
            "buyerPhone": "+91 9835100001",
            "deliveryLocality": "Lalpur",
            "deliveryAddress": "",
        },
    )
    assert order_res.status_code == 201
    order_code = order_res.json()[0]["id"]

    # Seller logs in and progresses order Pending -> Confirmed -> Ready for Pickup -> Completed
    seller_token = client.post(
        "/api/auth/login",
        json={"identifier": "kanke.mandi@resellx.in", "password": "Seller@ReSellX2026", "role": "seller"},
    ).json()["access_token"]

    for next_st in ("Confirmed", "Ready for Pickup", "Completed"):
        st_res = client.patch(
            f"/api/seller/orders/{order_code}/status",
            headers=_auth_headers(seller_token),
            json={"status": next_st},
        )
        assert st_res.status_code == 200
        assert st_res.json()["status"] == next_st

    # Buyer posts review for seller-kanke-1
    rev_res = client.post(
        "/api/reviews",
        headers=_auth_headers(buyer_token),
        json={"seller_id": "seller-kanke-1", "order_id": order_code, "rating": 5, "comment": "Great quality!"},
    )
    assert rev_res.status_code == 201
    revs = client.get("/api/reviews/seller-kanke-1")
    assert revs.status_code == 200
    assert len(revs.json()) >= 1

    # Admin user status toggle & product moderation
    admin_token = client.post(
        "/api/auth/login",
        json={"identifier": "admin@resellx.in", "password": "Admin@ReSellX2026", "role": "admin"},
    ).json()["access_token"]

    users = client.get("/api/admin/users", headers=_auth_headers(admin_token), params={"role": "buyer"}).json()
    buyer_id = users[0]["id"]
    deact = client.patch(
        f"/api/admin/users/{buyer_id}/status",
        headers=_auth_headers(admin_token),
        json={"is_active": False},
    )
    assert deact.status_code == 200 and deact.json()["isActive"] is False
    react = client.patch(
        f"/api/admin/users/{buyer_id}/status",
        headers=_auth_headers(admin_token),
        json={"is_active": True},
    )
    assert react.status_code == 200 and react.json()["isActive"] is True

    mod = client.patch(
        "/api/admin/products/prod-2/moderation",
        headers=_auth_headers(admin_token),
        json={"action": "pause", "reason": "Temp audit"},
    )
    assert mod.status_code == 200 and mod.json()["approved"] is False
    mod_back = client.patch(
        "/api/admin/products/prod-2/moderation",
        headers=_auth_headers(admin_token),
        json={"action": "approve"},
    )
    assert mod_back.status_code == 200 and mod_back.json()["approved"] is True


def test_buyer_listing_denied_and_chat_fallback_uses_database(client: TestClient):
    buyer_login = client.post(
        "/api/auth/login",
        json={"identifier": "buyer.demo@resellx.in", "password": "Buyer@ReSellX2026", "role": "buyer"},
    )
    assert buyer_login.status_code == 200
    buyer_token = buyer_login.json()["access_token"]

    denied = client.post(
        "/api/products",
        headers=_auth_headers(buyer_token),
        json={
            "titleEn": "Buyer Listed Product",
            "category": "Fruits",
            "locality": "Lalpur",
            "sellingPrice": 100,
            "mrp": 150,
            "stockCount": 2,
        },
    )
    assert denied.status_code == 403

    chat = client.post(
        "/api/ai/chat",
        json={"message": "Find tomatoes in Bariatu"},
    )
    assert chat.status_code == 200
    assert chat.json()["mode"] == "rule_based"
    assert isinstance(chat.json()["products"], list)


def test_intelligent_chat_intents_and_context(client: TestClient):
    greetings = ["Hi", "Hello", "Good morning", "How are you?", "Thank you", "Bye"]
    for message in greetings:
        response = client.post("/api/ai/chat/message", json={"message": message})
        assert response.status_code == 200
        assert response.json()["products"] == []
        assert response.json()["intent"] in {
            "greeting", "thanks", "goodbye", "general_conversation"
        }

    first = client.post(
        "/api/ai/chat/message",
        json={"message": "Find tomatoes", "session_id": "pytest-chat-tomatoes"},
    )
    assert first.status_code == 200
    assert first.json()["intent"] == "product_search"

    cheapest = client.post(
        "/api/ai/chat/message",
        json={"message": "Show me the cheapest tomato", "session_id": "pytest-chat-tomatoes"},
    )
    assert cheapest.status_code == 200
    assert cheapest.json()["intent"] == "product_search"

    location = client.post(
        "/api/ai/chat/message",
        json={"message": "Where is this product available?", "session_id": "pytest-chat-tomatoes"},
    )
    assert location.status_code == 200
    assert "Ranchi" in location.json()["reply"] or "available" in location.json()["reply"].lower()

    stock = client.post(
        "/api/ai/chat/message",
        json={"message": "How much stock is left?", "session_id": "pytest-chat-tomatoes"},
    )
    assert stock.status_code == 200
    assert "available" in stock.json()["reply"].lower()

    order_help = client.post("/api/ai/chat/message", json={"message": "How do I place an order?"})
    assert order_help.status_code == 200
    assert "cart" in order_help.json()["reply"].lower()
    assert order_help.json()["products"] == []

    invoice = client.post("/api/ai/chat/message", json={"message": "How can I download my invoice?"})
    assert invoice.status_code == 200
    assert "invoice" in invoice.json()["reply"].lower()


