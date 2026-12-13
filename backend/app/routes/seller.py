import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.security import require_roles
from app.database.session import get_db
from app.models.models import Order, Product, User
from app.schemas.schemas import OrderOut, OrderStatusUpdateRequest, ProductOut
from app.services.serializers import serialize_order, serialize_product

router = APIRouter(prefix="/seller", tags=["Seller Dashboard"])

ALLOWED_SELLER_TRANSITIONS = {
    "Pending": {"Confirmed", "Processing", "Ready for Pickup", "Completed", "Cancelled"},
    "Confirmed": {"Processing", "Ready for Pickup", "Completed", "Cancelled"},
    "Processing": {"Ready for Pickup", "Completed", "Cancelled"},
    "Ready for Pickup": {"Completed", "Cancelled"},
    "Completed": set(),
    "Cancelled": set(),
}


@router.get("/dashboard")
def get_seller_dashboard(
    current_user: User = Depends(require_roles("seller", "admin")),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    products = (
        db.query(Product)
        .options(joinedload(Product.inventory), joinedload(Product.pricing))
        .filter(Product.seller_user_id == current_user.id)
        .all()
    )
    orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.seller_user_id == current_user.id)
        .all()
    )

    total_listings = len(products)
    active_listings = sum(1 for p in products if p.approved and p.status == "active")
    available_inventory = sum(p.inventory.available_quantity if p.inventory else 0 for p in products)
    sold_inventory = sum(p.inventory.sold_quantity if p.inventory else 0 for p in products)

    total_orders = len(orders)
    completed_orders = [o for o in orders if o.status == "Completed"]
    pending_orders = [
        o for o in orders if o.status in ("Pending", "Confirmed", "Processing", "Ready for Pickup")
    ]
    total_revenue = round(sum(o.total_amount for o in completed_orders), 2)

    return {
        "totalListings": total_listings,
        "activeListings": active_listings,
        "totalOrders": total_orders,
        "completedOrders": len(completed_orders),
        "pendingOrders": len(pending_orders),
        "totalRevenue": total_revenue,
        "availableInventory": available_inventory,
        "soldInventory": sold_inventory,
        "verificationStatus": (
            current_user.business.verification_status if current_user.business else "pending"
        ),
    }


@router.get("/products", response_model=List[ProductOut])
def get_seller_products(
    current_user: User = Depends(require_roles("seller", "admin")),
    db: Session = Depends(get_db),
):
    products = (
        db.query(Product)
        .options(
            joinedload(Product.inventory),
            joinedload(Product.pricing),
            joinedload(Product.business),
            joinedload(Product.seller_user),
        )
        .filter(Product.seller_user_id == current_user.id)
        .order_by(Product.listed_at.desc())
        .all()
    )
    return [serialize_product(p) for p in products]


@router.post("/products/{product_id}/relist", response_model=ProductOut)
def relist_product(
    product_id: str,
    current_user: User = Depends(require_roles("seller", "admin")),
    db: Session = Depends(get_db),
):
    product = (
        db.query(Product)
        .options(joinedload(Product.inventory), joinedload(Product.pricing), joinedload(Product.business), joinedload(Product.seller_user))
        .filter(Product.product_code == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    if current_user.role != "admin" and product.seller_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to relist this product.")
    if not product.approved:
        raise HTTPException(status_code=400, detail="This listing must be approved before relisting.")

    now = datetime.now(timezone.utc)
    category = product.category.lower()
    product.status = "active"
    product.published_at = now
    product.expires_at = now + timedelta(hours=24) if ("fruit" in category or "vegetable" in category) else None
    product.listed_at = int(time.time() * 1000)
    db.commit()
    db.refresh(product)
    return serialize_product(product)


@router.get("/orders", response_model=List[OrderOut])
def get_seller_orders(
    current_user: User = Depends(require_roles("seller", "admin")),
    db: Session = Depends(get_db),
):
    orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.seller_user_id == current_user.id)
        .order_by(Order.placed_at.desc())
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
def update_seller_order_status(
    order_id: str,
    payload: OrderStatusUpdateRequest,
    current_user: User = Depends(require_roles("seller", "admin")),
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

    if current_user.role != "admin" and order.seller_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this order.")

    if payload.status == order.status:
        return serialize_order(order)

    allowed = ALLOWED_SELLER_TRANSITIONS.get(order.status, set())
    if payload.status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot transition order from '{order.status}' to '{payload.status}'.",
        )

    now_ms = int(time.time() * 1000)
    if payload.status == "Completed":
        order.completed_at = now_ms
        for item in order.items:
            if item.product_id:
                prod = db.query(Product).options(joinedload(Product.inventory)).filter(Product.id == item.product_id).first()
                if prod and prod.inventory:
                    prod.inventory.sold_quantity += item.quantity
    elif payload.status == "Cancelled":
        order.cancelled_at = now_ms
        order.cancel_reason = "Rejected / cancelled by seller"
        for item in order.items:
            if item.product_id:
                prod = db.query(Product).options(joinedload(Product.inventory)).filter(Product.id == item.product_id).first()
                if prod and prod.inventory:
                    prod.inventory.available_quantity += item.quantity

    order.status = payload.status
    db.commit()
    db.refresh(order)
    return serialize_order(order)

