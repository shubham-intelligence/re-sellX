from datetime import date
import re
from typing import Optional

from fastapi import HTTPException, status


FOOD_CATEGORIES = {
    "Fresh Vegetables & Fruits",
    "Bakery, Sweets & Dairy",
    "Grocery, Grains & Staples",
}

PROHIBITED_KEYWORDS = {
    "prescription drug",
    "prescription medicine",
    "narcotic",
    "contraband",
    "explosive",
    "firearm",
    "ammunition",
    "recalled",
    "expired",
    "tobacco",
    "cigarette",
    "liquor",
    "alcohol",
    "counterfeit",
}

CATEGORY_FALLBACK_IMAGES = {
    "Fresh Vegetables & Fruits": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
    "Grocery, Grains & Staples": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80",
    "Fashion, Apparel & Garments": "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    "Bakery, Sweets & Dairy": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80",
    "Furniture & Hostel Essentials": "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80",
    "Electronics, Appliances & Lighting": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
    "Home Decor & Kitchenware": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80",
    "Books, Stationery & Office": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80",
    "Packaging & Wholesale Supplies": "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
    "Wedding & Event Surplus": "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=900&q=80",
}


def normalize_phone(phone: Optional[str]) -> str:
    digits = re.sub(r"\D", "", phone or "")
    return digits[-10:] if len(digits) >= 10 else digits


def normalize_email(email: Optional[str]) -> str:
    return (email or "").strip().lower()


def derive_stable_seller_code(mobile: Optional[str], email: Optional[str]) -> str:
    clean_phone = normalize_phone(mobile)
    if len(clean_phone) == 10:
        return f"seller_{clean_phone}"
    clean_mail = re.sub(r"[^a-z0-9]", "_", normalize_email(email))
    return f"seller_{clean_mail or 'ranchi_merchant'}"


def get_category_fallback_image(category: str, title: str = "") -> str:
    lower_title = (title or "").lower()
    lower_cat = (category or "").lower()
    if any(k in lower_title for k in ("jean", "denim", "trouser", "pant")):
        return CATEGORY_FALLBACK_IMAGES["Fashion, Apparel & Garments"]
    if any(k in lower_title for k in ("shirt", "kurta", "kurti", "dress", "saree", "jacket")) or any(
        k in lower_cat for k in ("fashion", "apparel", "garment")
    ):
        return CATEGORY_FALLBACK_IMAGES["Fashion, Apparel & Garments"]
    if any(k in lower_title for k in ("laptop", "phone", "led", "lamp", "kettle")) or "electronic" in lower_cat:
        return CATEGORY_FALLBACK_IMAGES["Electronics, Appliances & Lighting"]
    if any(k in lower_title for k in ("chair", "table", "desk", "bed", "sofa")) or "furniture" in lower_cat:
        return CATEGORY_FALLBACK_IMAGES["Furniture & Hostel Essentials"]
    if any(k in lower_title for k in ("book", "notebook", "paper")) or "book" in lower_cat or "stationery" in lower_cat:
        return CATEGORY_FALLBACK_IMAGES["Books, Stationery & Office"]
    if any(k in lower_title for k in ("cake", "bread", "paneer", "bakery")) or "bakery" in lower_cat or "dairy" in lower_cat:
        return CATEGORY_FALLBACK_IMAGES["Bakery, Sweets & Dairy"]
    if any(k in lower_title for k in ("rice", "atta", "dal", "oil")) or "grocery" in lower_cat or "grain" in lower_cat:
        return CATEGORY_FALLBACK_IMAGES["Grocery, Grains & Staples"]
    return CATEGORY_FALLBACK_IMAGES.get(
        category, CATEGORY_FALLBACK_IMAGES["Fashion, Apparel & Garments"]
    )


def calculate_discount_percent(selling_price: float, mrp: float) -> int:
    if mrp <= 0 or selling_price >= mrp:
        return 0
    return round(((mrp - selling_price) / mrp) * 100)


def validate_product_safety_and_pricing(
    *,
    title_en: str,
    description: str,
    category: str,
    selling_price: float,
    mrp: float,
    purchase_cost: float,
    min_floor: float,
    max_ceiling: float,
    stock_count: int,
    expiry_date: Optional[date],
    best_before_date: Optional[date],
) -> bool:
    if selling_price <= 0 or mrp <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selling price and original MRP must be positive values.",
        )
    if purchase_cost < 0 or min_floor < 0 or max_ceiling < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Prices and costs cannot be negative.",
        )
    if selling_price > mrp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selling price cannot exceed original MRP.",
        )
    if stock_count < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inventory quantity cannot be negative.",
        )

    combined_text = f"{title_en} {description}".lower()
    for kw in PROHIBITED_KEYWORDS:
        if re.search(rf"\b{re.escape(kw)}\b", combined_text):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Prohibited, unsafe, or recalled listing detected ('{kw}'). Listing rejected.",
            )

    is_food = category in FOOD_CATEGORIES
    today = date.today()
    if expiry_date is not None:
        if expiry_date < today:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Expired food products cannot be listed on ReSellX.",
            )
    if best_before_date is not None:
        if best_before_date < today:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Products past their best-before date cannot be listed.",
            )
    if expiry_date is not None and best_before_date is not None and best_before_date > expiry_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Best-before date cannot be later than expiry date.",
        )
    return is_food

