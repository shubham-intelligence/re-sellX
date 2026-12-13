from collections import Counter
from datetime import datetime, timezone
import time
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.security import require_roles
from app.database.session import get_db
from app.models.models import Business, Order, Product, User
from app.schemas.schemas import (
    AdminProductModerationPatch,
    AdminSellerVerificationPatch,
    AdminUserStatusPatch,
    OrderOut,
    ProductOut,
    SellerProfileOut,
)
from app.services.serializers import serialize_order, serialize_product, serialize_seller

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/dashboard")
def get_admin_dashboard(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    total_users = db.query(User).count()
    verified_sellers = (
        db.query(Business).filter(Business.verification_status == "verified").count()
    )
    pending_sellers = (
        db.query(Business).filter(Business.verification_status == "pending").count()
    )
    products = db.query(Product).options(joinedload(Product.inventory)).all()
    total_products = len(products)
    active_listings = sum(1 for p in products if p.approved and p.status == "active")

    orders = db.query(Order).all()
    completed_orders = [o for o in orders if o.status == "Completed"]
    pending_orders = [
        o for o in orders if o.status in ("Pending", "Confirmed", "Processing", "Ready for Pickup")
    ]
    cancelled_orders = [o for o in orders if o.status == "Cancelled"]
    total_gmv = round(sum(o.total_amount for o in completed_orders), 2)

    return {
        "totalUsers": total_users,
        "verifiedSellers": verified_sellers,
        "pendingSellers": pending_sellers,
        "totalProducts": total_products,
        "activeListings": active_listings,
        "totalOrders": len(orders),
        "completedOrders": len(completed_orders),
        "pendingOrders": len(pending_orders),
        "cancelledOrders": len(cancelled_orders),
        "totalTransactionValue": total_gmv,
    }


@router.get("/users")
def list_users(
    q: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> List[Dict[str, Any]]:
    query = db.query(User).options(joinedload(User.business))
    if role and role != "all":
        query = query.filter(User.role == role)
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(term),
                User.email.ilike(term),
                User.mobile.ilike(term),
                User.locality.ilike(term),
            )
        )
    users = query.order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "userCode": u.user_code,
            "role": u.role,
            "fullName": u.full_name,
            "email": u.email,
            "mobile": u.mobile,
            "locality": u.locality,
            "isActive": u.is_active,
            "shopName": u.business.shop_name if u.business else None,
            "verificationStatus": u.business.verification_status if u.business else None,
            "createdAt": u.created_at,
        }
        for u in users
    ]


@router.patch("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    payload: AdminUserStatusPatch,
    admin_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user.id == admin_user.id and not payload.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin cannot deactivate their own active account.",
        )
    user.is_active = payload.is_active
    db.commit()
    return {"ok": True, "userId": user.id, "isActive": user.is_active}


@router.get("/sellers", response_model=List[SellerProfileOut])
def list_all_sellers(
    verification_status: Optional[str] = Query(default=None),
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Business).options(joinedload(Business.reviews))
    if verification_status and verification_status != "all":
        query = query.filter(Business.verification_status == verification_status)
    sellers = query.order_by(Business.created_at.desc()).all()
    return [serialize_seller(s, db) for s in sellers]


@router.patch("/sellers/{seller_id}/verification", response_model=SellerProfileOut)
def verify_seller(
    seller_id: str,
    payload: AdminSellerVerificationPatch,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    biz = db.query(Business).options(joinedload(Business.reviews)).filter(
        or_(
            Business.seller_code == seller_id,
            Business.id == int(seller_id) if seller_id.isdigit() else False,
        )
    ).first()
    if not biz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seller business not found.")

    biz.verification_status = payload.verification_status
    if payload.notes is not None:
        biz.verification_notes = payload.notes
    if payload.verification_status == "verified":
        biz.verified_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(biz)
    return serialize_seller(biz, db)


@router.get("/products", response_model=List[ProductOut])
def admin_list_products(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Product).options(
        joinedload(Product.inventory),
        joinedload(Product.pricing),
        joinedload(Product.business),
        joinedload(Product.seller_user),
    )
    if status_filter and status_filter != "all":
        query = query.filter(Product.status == status_filter)
    products = query.order_by(Product.listed_at.desc()).all()
    return [serialize_product(p) for p in products]


@router.patch("/products/{product_id}/moderation", response_model=ProductOut)
def moderate_product(
    product_id: str,
    payload: AdminProductModerationPatch,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    prod = (
        db.query(Product)
        .options(
            joinedload(Product.inventory),
            joinedload(Product.pricing),
            joinedload(Product.business),
            joinedload(Product.seller_user),
        )
        .filter(Product.product_code == product_id)
        .first()
    )
    if not prod:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    if payload.action == "approve":
        prod.status = "active"
        prod.approved = True
        prod.moderation_reason = payload.reason
    elif payload.action == "pause":
        prod.status = "paused"
        prod.approved = False
        prod.moderation_reason = payload.reason or "Paused by admin"
    elif payload.action == "reject":
        prod.status = "rejected"
        prod.approved = False
        prod.moderation_reason = payload.reason or "Rejected by admin"
    elif payload.action == "remove":
        prod.status = "removed"
        prod.approved = False
        prod.moderation_reason = payload.reason or "Prohibited listing removed by admin"

    db.commit()
    db.refresh(prod)
    return serialize_product(prod)


@router.get("/orders", response_model=List[OrderOut])
def admin_list_orders(
    q: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Order).options(joinedload(Order.items))
    if status_filter and status_filter != "all":
        query = query.filter(Order.status == status_filter)
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Order.order_code.ilike(term),
                Order.buyer_name.ilike(term),
                Order.seller_name.ilike(term),
                Order.delivery_locality.ilike(term),
            )
        )
    orders = query.order_by(Order.placed_at.desc()).all()
    return [serialize_order(o) for o in orders]


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
def admin_update_order_status(
    order_id: str,
    status_val: str = Query(..., alias="status"),
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.order_code == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    now_ms = int(time.time() * 1000)
    if status_val == "Completed" and order.status != "Completed":
        order.completed_at = now_ms
        for item in order.items:
            if item.product_id:
                p = db.query(Product).options(joinedload(Product.inventory)).filter(Product.id == item.product_id).first()
                if p and p.inventory:
                    p.inventory.sold_quantity += item.quantity
    order.status = status_val
    db.commit()
    db.refresh(order)
    return serialize_order(order)


@router.get("/analytics")
def get_admin_analytics(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    products = (
        db.query(Product)
        .options(joinedload(Product.inventory), joinedload(Product.pricing))
        .all()
    )
    orders = db.query(Order).options(joinedload(Order.items)).all()

    cat_counts = Counter(p.category for p in products)
    loc_counts = Counter(p.locality for p in products)

    total_units_listed = sum(
        (p.inventory.available_quantity + p.inventory.sold_quantity) if p.inventory else 0
        for p in products
    )
    total_units_recovered = sum(
        p.inventory.sold_quantity if p.inventory else 0 for p in products
    )
    completed_orders = [o for o in orders if o.status == "Completed"]
    total_savings_inr = 0.0
    for o in completed_orders:
        for item in o.items:
            total_savings_inr += max(0.0, (item.mrp - item.unit_price) * item.quantity)

    recovery_rate = (
        round((total_units_recovered / total_units_listed) * 100, 1)
        if total_units_listed > 0
        else 0.0
    )

    return {
        "categoryDistribution": [
            {"category": cat, "count": cnt} for cat, cnt in cat_counts.most_common()
        ],
        "localityDistribution": [
            {"locality": loc, "count": cnt} for loc, cnt in loc_counts.most_common()
        ],
        "inventoryRecovery": {
            "totalUnitsListed": total_units_listed,
            "totalUnitsRecovered": total_units_recovered,
            "recoveryRatePercent": recovery_rate,
            "estimatedBuyerSavingsInr": round(total_savings_inr, 2),
        },
    }

