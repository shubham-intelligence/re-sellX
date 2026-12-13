from datetime import date, datetime, timedelta, timezone
import time
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user, get_current_user_optional
from app.database.session import get_db
from app.models.models import Business, Inventory, Pricing, Product, User
from app.schemas.schemas import (
    AIPriceRequest,
    ProductCreateRequest,
    ProductOut,
    ProductStatusPatch,
    ProductUpdateRequest,
    SellerProfileOut,
)
from app.services.ai_service import compute_ai_price, compute_and_store_matches_for_product
from app.services.serializers import serialize_product, serialize_seller
from app.services.validation import (
    calculate_discount_percent,
    get_category_fallback_image,
    validate_product_safety_and_pricing,
)

router = APIRouter(tags=["Products & Marketplace"])


def _clean_product_name(name: str) -> str:
    cleaned = name.strip()
    # Do not store a locality inside the product name. Seed/locality suffixes
    # are removed while preserving the actual product name.
    for separator in (" – ", " - ", " | "):
        if separator in cleaned:
            cleaned = cleaned.split(separator, 1)[0].strip()
    locality_terms = (
        "Kanke", "Bariatu", "Doranda", "Kokar", "Piska More", "Upper Bazar",
        "Ratu Road", "Sujata Chowk", "Church Road", "Harmu", "Hinoo",
        "Lalpur", "Morabadi", "Ashok Nagar", "Kantatoli", "Argora",
        "Kadru", "Tharpakhna", "Main Road",
    )
    for locality in locality_terms:
        prefix = f"{locality} "
        if cleaned.startswith(prefix):
            cleaned = cleaned[len(prefix):].strip()
            break
    return cleaned


def _find_product(db: Session, product_id_or_code: str) -> Product:
    q = db.query(Product).options(
        joinedload(Product.inventory),
        joinedload(Product.pricing),
        joinedload(Product.business),
        joinedload(Product.seller_user),
    )
    product = q.filter(Product.product_code == product_id_or_code).first()
    if not product and product_id_or_code.isdigit():
        product = q.filter(Product.id == int(product_id_or_code)).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return product


@router.get("/products", response_model=List[ProductOut])
def list_products(
    q: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    locality: Optional[str] = Query(default=None),
    seller: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    min_discount: Optional[int] = Query(default=None, ge=0),
    condition: Optional[str] = Query(default=None),
    fulfillment: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="featured"),
    include_unavailable: bool = Query(default=False),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    query = db.query(Product).options(
        joinedload(Product.inventory),
        joinedload(Product.pricing),
        joinedload(Product.business),
        joinedload(Product.seller_user),
    )

    # Admin can request all products; public marketplace only sees active, approved, non-expired, in-stock products
    is_admin = bool(current_user and current_user.role == "admin")
    if not (include_unavailable and is_admin):
        today = date.today()
        now = datetime.now(timezone.utc)
        query = query.filter(
            Product.approved == True,  # noqa: E712
            Product.status == "active",
            or_(Product.expires_at.is_(None), Product.expires_at > now),
            or_(Product.expiry_date.is_(None), Product.expiry_date >= today),
            or_(Product.best_before_date.is_(None), Product.best_before_date >= today),
        )

    if category and category != "All Local Deals":
        query = query.filter(Product.category == category)
    if locality and locality != "All Ranchi":
        query = query.filter(Product.locality == locality)
    if condition:
        query = query.filter(Product.condition_grade == condition)
    if seller:
        s_term = f"%{seller.strip()}%"
        query = query.filter(
            or_(
                Product.seller_name_snapshot.ilike(s_term),
                Product.business.has(Business.seller_code == seller),
            )
        )
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Product.title_en.ilike(term),
                Product.title_hi.ilike(term),
                Product.description.ilike(term),
                Product.category.ilike(term),
                Product.locality.ilike(term),
                Product.seller_name_snapshot.ilike(term),
            )
        )

    rows = query.all()
    out: List[ProductOut] = []
    for p in rows:
        item = serialize_product(p)
        if not (include_unavailable and is_admin) and item.stockCount <= 0:
            continue
        if min_price is not None and item.sellingPrice < min_price:
            continue
        if max_price is not None and item.sellingPrice > max_price:
            continue
        if min_discount is not None and item.discountPercent < min_discount:
            continue
        if fulfillment and fulfillment != "All" and fulfillment not in item.fulfillmentTypes:
            continue
        out.append(item)

    if sort_by == "price_asc":
        out.sort(key=lambda x: x.sellingPrice)
    elif sort_by == "price_desc":
        out.sort(key=lambda x: x.sellingPrice, reverse=True)
    elif sort_by == "discount_desc":
        out.sort(key=lambda x: x.discountPercent, reverse=True)
    elif sort_by == "newest":
        out.sort(key=lambda x: x.listedAt, reverse=True)
    else:
        out.sort(key=lambda x: x.listedAt, reverse=True)

    return out


@router.get("/sellers", response_model=List[SellerProfileOut])
def list_sellers(db: Session = Depends(get_db)):
    businesses = (
        db.query(Business)
        .options(joinedload(Business.reviews))
        .filter(Business.verification_status == "verified")
        .all()
    )
    return [serialize_seller(b, db) for b in businesses]


@router.get("/products/{product_id}", response_model=ProductOut)
def get_product(product_id: str, db: Session = Depends(get_db)):
    prod = _find_product(db, product_id)
    now = datetime.now(timezone.utc)
    expires = prod.expires_at
    if expires is not None and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if prod.status == "expired" or (expires is not None and expires <= now):
        raise HTTPException(status_code=404, detail="This listing has expired.")
    return serialize_product(prod)


@router.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role not in ("seller", "admin"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized role.")

    biz: Optional[Business] = current_user.business
    # Enforce Seller Verification requirement before publishing products as a Seller business
    if current_user.role == "seller":
        if not biz or biz.verification_status != "verified":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your seller account requires Admin verification before publishing products.",
            )

    purchase_cost = (
        payload.purchaseCost
        if payload.purchaseCost is not None
        else round(payload.sellingPrice * 0.75, 2)
    )
    min_floor = (
        payload.minFloor
        if payload.minFloor is not None
        else min(payload.sellingPrice, purchase_cost)
    )
    max_ceiling = payload.maxCeiling if payload.maxCeiling is not None else payload.mrp

    is_food = validate_product_safety_and_pricing(
        title_en=payload.titleEn,
        description=payload.description or "",
        category=payload.category,
        selling_price=payload.sellingPrice,
        mrp=payload.mrp,
        purchase_cost=purchase_cost,
        min_floor=min_floor,
        max_ceiling=max_ceiling,
        stock_count=payload.stockCount,
        expiry_date=payload.expiryDate,
        best_before_date=payload.bestBeforeDate,
    )

    fallback_img = get_category_fallback_image(payload.category, payload.titleEn)
    raw_img = (payload.imageUrl or "").strip()
    valid_img = (
        raw_img
        if raw_img.startswith(("http://", "https://", "data:image/", "/uploads/", "/api/uploads/"))
        else fallback_img
    )

    seller_name = (
        biz.shop_name
        if biz
        else (payload.sellerName or current_user.full_name or "Ranchi Local Seller")
    )
    seller_addr = (
        biz.pickup_address
        if biz
        else (payload.sellerLocalityAddress or f"{payload.locality}, Ranchi, Jharkhand")
    )
    seller_phone = (
        biz.contact_phone
        if biz
        else (payload.sellerPhone or (f"+91 {current_user.mobile}" if current_user.mobile else "+91 94311 24501"))
    )

    is_individual = payload.isIndividualSeller
    listing_status = "active" if payload.publish else "paused"
    now_utc = datetime.now(timezone.utc)
    category_lower = payload.category.lower()
    is_perishable = "fruit" in category_lower or "vegetable" in category_lower
    published_at = now_utc if listing_status == "active" else None
    expires_at = now_utc + timedelta(hours=24) if is_perishable and listing_status == "active" else None

    product = Product(
        product_code=f"prod-{uuid.uuid4().hex[:10]}",
        business_id=biz.id if biz else None,
        seller_user_id=current_user.id,
        title_en=_clean_product_name(payload.titleEn),
        title_hi=(payload.titleHi or payload.titleEn).strip(),
        description=(payload.description or "").strip(),
        category=payload.category.strip(),
        locality=payload.locality.strip(),
        image_url=valid_img,
        backup_image_url=fallback_img,
        unit_mode=payload.unitMode,
        unit_type=payload.unitType,
        unit_quantity=payload.unitQuantity,
        condition_grade=payload.conditionGrade,
        inventory_age=payload.inventoryAge,
        product_age_note=payload.productAgeNote,
        is_food=is_food,
        expiry_date=payload.expiryDate,
        best_before_date=payload.bestBeforeDate,
        storage_requirements=payload.storageRequirements,
        fulfillment_types=payload.fulfillmentTypes or ["Self-Pickup", "Local Delivery"],
        status=listing_status,
        approved=listing_status == "active",
        is_individual_seller=is_individual,
        seller_name_snapshot=seller_name,
        seller_address_snapshot=seller_addr,
        seller_phone_snapshot=seller_phone,
        listed_at=int(time.time() * 1000),
        published_at=published_at,
        expires_at=expires_at,
    )
    db.add(product)
    db.flush()

    db.add(
        Inventory(
            product_id=product.id,
            available_quantity=payload.stockCount,
            reserved_quantity=0,
            sold_quantity=0,
        )
    )

    ai_rec = compute_ai_price(
        AIPriceRequest(
            original_price=payload.mrp,
            min_price=min_floor,
            max_ceiling=max_ceiling,
            purchase_cost=purchase_cost,
            category=payload.category,
            stock_age=payload.inventoryAge,
            condition=payload.conditionGrade,
            expiry_date=payload.expiryDate,
        )
    )

    db.add(
        Pricing(
            product_id=product.id,
            mrp=payload.mrp,
            purchase_cost=purchase_cost,
            selling_price=payload.sellingPrice,
            min_floor_price=min_floor,
            max_ceiling_price=max_ceiling,
            discount_percent=calculate_discount_percent(payload.sellingPrice, payload.mrp),
            ai_recommended_price=ai_rec.suggested_price,
            ai_recommended_discount=ai_rec.recommended_discount_percent,
            ai_explanation=ai_rec.explanation_en,
        )
    )

    db.commit()
    db.refresh(product)
    compute_and_store_matches_for_product(db, product, limit=5)
    return serialize_product(_find_product(db, product.product_code))


@router.put("/products/{product_id}", response_model=ProductOut)
def update_product(
    product_id: str,
    payload: ProductUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = _find_product(db, product_id)
    if current_user.role != "admin" and product.seller_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to edit this product.")

    next_title = _clean_product_name(payload.titleEn) if payload.titleEn is not None else product.title_en
    next_desc = payload.description.strip() if payload.description is not None else product.description
    next_cat = payload.category.strip() if payload.category is not None else product.category
    next_sell = payload.sellingPrice if payload.sellingPrice is not None else product.pricing.selling_price
    next_mrp = payload.mrp if payload.mrp is not None else product.pricing.mrp
    next_cost = payload.purchaseCost if payload.purchaseCost is not None else product.pricing.purchase_cost
    next_floor = payload.minFloor if payload.minFloor is not None else product.pricing.min_floor_price
    next_ceil = payload.maxCeiling if payload.maxCeiling is not None else product.pricing.max_ceiling_price
    next_stock = payload.stockCount if payload.stockCount is not None else product.inventory.available_quantity
    next_exp = payload.expiryDate if payload.expiryDate is not None else product.expiry_date
    next_bb = payload.bestBeforeDate if payload.bestBeforeDate is not None else product.best_before_date

    is_food = validate_product_safety_and_pricing(
        title_en=next_title,
        description=next_desc,
        category=next_cat,
        selling_price=next_sell,
        mrp=next_mrp,
        purchase_cost=next_cost,
        min_floor=next_floor,
        max_ceiling=next_ceil,
        stock_count=next_stock,
        expiry_date=next_exp,
        best_before_date=next_bb,
    )

    product.title_en = next_title
    if payload.titleHi is not None:
        product.title_hi = payload.titleHi.strip()
    product.description = next_desc
    product.category = next_cat
    product.is_food = is_food
    if payload.locality is not None:
        product.locality = payload.locality.strip()
    if payload.imageUrl is not None and payload.imageUrl.strip():
        product.image_url = payload.imageUrl.strip()
    if payload.unitMode is not None:
        product.unit_mode = payload.unitMode
    if payload.unitType is not None:
        product.unit_type = payload.unitType
    if payload.unitQuantity is not None:
        product.unit_quantity = payload.unitQuantity
    if payload.inventoryAge is not None:
        product.inventory_age = payload.inventoryAge
    if payload.conditionGrade is not None:
        product.condition_grade = payload.conditionGrade
    if payload.productAgeNote is not None:
        product.product_age_note = payload.productAgeNote
    if payload.storageRequirements is not None:
        product.storage_requirements = payload.storageRequirements
    if payload.fulfillmentTypes is not None:
        product.fulfillment_types = payload.fulfillmentTypes
    product.expiry_date = next_exp
    product.best_before_date = next_bb

    product.inventory.available_quantity = next_stock
    product.pricing.selling_price = next_sell
    product.pricing.mrp = next_mrp
    product.pricing.purchase_cost = next_cost
    product.pricing.min_floor_price = next_floor
    product.pricing.max_ceiling_price = next_ceil
    product.pricing.discount_percent = calculate_discount_percent(next_sell, next_mrp)

    db.commit()
    return serialize_product(_find_product(db, product.product_code))


@router.patch("/products/{product_id}/status", response_model=ProductOut)
def update_product_status(
    product_id: str,
    payload: ProductStatusPatch,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = _find_product(db, product_id)
    if current_user.role != "admin" and product.seller_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    if payload.status == "active" and current_user.role == "seller":
        if not current_user.business or current_user.business.verification_status != "verified":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin verification is required before activating listings.",
            )
    if product.status in ("rejected", "removed") and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This listing was moderated by an admin and cannot be reactivated directly.",
        )
    if product.status == "expired" and payload.status == "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Expired listings must use the relist endpoint to start a new 24-hour period.",
        )

    product.status = payload.status
    product.approved = payload.status == "active"
    db.commit()
    return serialize_product(_find_product(db, product.product_code))


@router.delete("/products/{product_id}")
def delete_product(
    product_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = _find_product(db, product_id)
    if current_user.role != "admin" and product.seller_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this listing.")
    db.delete(product)
    db.commit()
    return {"ok": True, "deleted": product_id}

