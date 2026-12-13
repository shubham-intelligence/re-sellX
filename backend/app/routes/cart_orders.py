from collections import defaultdict
from datetime import datetime, timezone
import io
import uuid
import time
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import (
    Cart,
    CartItem,
    Inventory,
    Invoice,
    Order,
    OrderItem,
    Product,
    User,
    WishlistItem,
)
from app.schemas.schemas import (
    CartAddItemRequest,
    CartItemOut,
    CartOut,
    CartUpdateItemRequest,
    OrderCancelRequest,
    OrderCreateRequest,
    OrderOut,
)
from app.services.serializers import serialize_order, serialize_product

router = APIRouter(tags=["Cart, Wishlist & Orders"])


def _get_or_create_cart(db: Session, user: User) -> Cart:
    cart = (
        db.query(Cart)
        .options(
            joinedload(Cart.items)
            .joinedload(CartItem.product)
            .joinedload(Product.inventory),
            joinedload(Cart.items)
            .joinedload(CartItem.product)
            .joinedload(Product.pricing),
            joinedload(Cart.items)
            .joinedload(CartItem.product)
            .joinedload(Product.business),
        )
        .filter(Cart.user_id == user.id)
        .first()
    )
    if not cart:
        cart = Cart(user_id=user.id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def _serialize_cart(cart: Cart) -> CartOut:
    items_out: List[CartItemOut] = []
    subtotal = 0.0
    total_items = 0
    for ci in cart.items:
        if not ci.product:
            continue
        expires = ci.product.expires_at
        if expires is not None and expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if ci.product.status == "expired" or (expires is not None and expires <= datetime.now(timezone.utc)):
            continue
        p_out = serialize_product(ci.product)
        subtotal += p_out.sellingPrice * ci.quantity
        total_items += ci.quantity
        items_out.append(
            CartItemOut(
                id=ci.id,
                productId=p_out.id,
                quantity=ci.quantity,
                product=p_out,
            )
        )
    return CartOut(items=items_out, subtotal=round(subtotal, 2), totalItems=total_items)


@router.get("/cart", response_model=CartOut)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user)
    return _serialize_cart(cart)


@router.post("/cart/items", response_model=CartOut)
def add_to_cart(
    payload: CartAddItemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = (
        db.query(Product)
        .options(joinedload(Product.inventory))
        .filter(Product.product_code == payload.productId)
        .first()
    )
    if not product or not product.approved or product.status != "active":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product is unavailable.",
        )
    expires = product.expires_at
    if expires is not None and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires is not None and expires <= datetime.now(timezone.utc):
        product.status = "expired"
        db.commit()
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="This listing has expired.")

    avail = product.inventory.available_quantity if product.inventory else 0
    if avail <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product is currently out of stock.",
        )

    cart = _get_or_create_cart(db, current_user)
    existing = (
        db.query(CartItem)
        .filter(CartItem.cart_id == cart.id, CartItem.product_id == product.id)
        .first()
    )
    if existing:
        next_qty = existing.quantity + payload.quantity
        if next_qty > avail:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot add more than available stock ({avail}).",
            )
        existing.quantity = next_qty
    else:
        if payload.quantity > avail:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Requested quantity exceeds available stock ({avail}).",
            )
        db.add(CartItem(cart_id=cart.id, product_id=product.id, quantity=payload.quantity))

    db.commit()
    db.expire_all()
    return _serialize_cart(_get_or_create_cart(db, current_user))


@router.put("/cart/items/{item_id}", response_model=CartOut)
def update_cart_item(
    item_id: str,
    payload: CartUpdateItemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Supports either CartItem numeric ID or Product code (e.g. prod-1)."""
    cart = _get_or_create_cart(db, current_user)
    cart_item = None
    if item_id.isdigit():
        cart_item = (
            db.query(CartItem)
            .filter(CartItem.id == int(item_id), CartItem.cart_id == cart.id)
            .first()
        )
    if not cart_item:
        prod = db.query(Product).filter(Product.product_code == item_id).first()
        if prod:
            cart_item = (
                db.query(CartItem)
                .filter(CartItem.product_id == prod.id, CartItem.cart_id == cart.id)
                .first()
            )
    if not cart_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found.")

    if payload.quantity <= 0:
        db.delete(cart_item)
        db.commit()
    else:
        avail = (
            cart_item.product.inventory.available_quantity
            if cart_item.product and cart_item.product.inventory
            else 0
        )
        if payload.quantity > avail:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Only {avail} unit(s) available in stock.",
            )
        cart_item.quantity = payload.quantity
        db.commit()

    db.expire_all()
    return _serialize_cart(_get_or_create_cart(db, current_user))


@router.delete("/cart/items/{item_id}", response_model=CartOut)
def delete_cart_item(
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return update_cart_item(
        item_id=item_id,
        payload=CartUpdateItemRequest(quantity=0),
        current_user=current_user,
        db=db,
    )


@router.delete("/cart", response_model=CartOut)
def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = _get_or_create_cart(db, current_user)
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()
    db.expire_all()
    return _serialize_cart(_get_or_create_cart(db, current_user))


# ---------------------------------------------------------------------------
# Wishlist Endpoints
# ---------------------------------------------------------------------------
@router.get("/wishlist", response_model=List[str])
def get_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(WishlistItem)
        .options(joinedload(WishlistItem.product))
        .filter(WishlistItem.user_id == current_user.id)
        .all()
    )
    return [r.product.product_code for r in rows if r.product]


@router.post("/wishlist/{product_id}", response_model=List[str])
def toggle_wishlist(
    product_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prod = db.query(Product).filter(Product.product_code == product_id).first()
    if not prod:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    existing = (
        db.query(WishlistItem)
        .filter(WishlistItem.user_id == current_user.id, WishlistItem.product_id == prod.id)
        .first()
    )
    if existing:
        db.delete(existing)
    else:
        db.add(WishlistItem(user_id=current_user.id, product_id=prod.id))
    db.commit()
    return get_wishlist(current_user=current_user, db=db)


# ---------------------------------------------------------------------------
# Orders Endpoints (Transactional + Row Locking to Prevent Overselling)
# ---------------------------------------------------------------------------
@router.post("/orders", response_model=List[OrderOut], status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.fulfillmentMode == "Local Delivery" and not payload.deliveryAddress.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Delivery address is required for Local Delivery.",
        )

    cart = _get_or_create_cart(db, current_user)
    if not cart.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your cart is empty. Add items before placing an order.",
        )

    product_ids = [ci.product_id for ci in cart.items]
    is_postgres = not settings.DATABASE_URL.startswith("sqlite")

    inv_query = db.query(Inventory).filter(Inventory.product_id.in_(product_ids))
    if is_postgres:
        inv_query = inv_query.with_for_update()
    inventories = {inv.product_id: inv for inv in inv_query.all()}

    # Validate stock & group by seller
    grouped: Dict[int, List[CartItem]] = defaultdict(list)
    for ci in cart.items:
        prod = ci.product
        inv = inventories.get(ci.product_id)
        if not prod or not prod.approved or prod.status != "active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product '{prod.title_en if prod else ci.product_id}' is no longer available.",
            )
        expires = prod.expires_at
        if expires is not None and expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires is not None and expires <= datetime.now(timezone.utc):
            raise HTTPException(status_code=status.HTTP_410_GONE, detail=f"Product '{prod.title_en}' has expired.")
        if not inv or inv.available_quantity < ci.quantity:
            avail = inv.available_quantity if inv else 0
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Insufficient stock for '{prod.title_en}'. Available: {avail}.",
            )
        grouped[prod.seller_user_id].append(ci)

    # Deduct inventory safely inside transaction
    for ci in cart.items:
        inventories[ci.product_id].available_quantity -= ci.quantity

    existing_count = db.query(Order).count()
    seq = existing_count + 101
    now_ms = int(time.time() * 1000)
    created_orders: List[Order] = []

    for seller_uid, seller_cart_items in grouped.items():
        first_prod = seller_cart_items[0].product
        subtotal = sum(ci.product.pricing.selling_price * ci.quantity for ci in seller_cart_items)
        delivery_fee = 30.0 if payload.fulfillmentMode == "Local Delivery" else 0.0
        total_amount = round(subtotal + delivery_fee, 2)

        seller_code = (
            first_prod.business.seller_code
            if first_prod.business
            else (first_prod.seller_user.user_code if first_prod.seller_user else "")
        )
        seller_name = (
            first_prod.business.shop_name
            if first_prod.business
            else first_prod.seller_name_snapshot
        )
        seller_addr = (
            first_prod.business.pickup_address
            if first_prod.business
            else first_prod.seller_address_snapshot
        )
        seller_phone = (
            first_prod.business.contact_phone
            if first_prod.business
            else first_prod.seller_phone_snapshot
        )

        # Ensure unique order code
        order_code = f"RSX-{seq}"
        while db.query(Order).filter(Order.order_code == order_code).first():
            seq += 1
            order_code = f"RSX-{seq}"
        seq += 1

        delivery_addr = (
            seller_addr
            if payload.fulfillmentMode == "Self-Pickup"
            else f"{payload.deliveryAddress.strip()}, {payload.deliveryLocality}, Ranchi"
        )

        order = Order(
            order_code=order_code,
            buyer_user_id=current_user.id,
            business_id=first_prod.business_id,
            seller_user_id=seller_uid,
            seller_code=seller_code,
            seller_name=seller_name,
            fulfillment_mode=payload.fulfillmentMode,
            payment_method=payload.paymentMethod,
            delivery_fee=delivery_fee,
            subtotal=round(subtotal, 2),
            total_amount=total_amount,
            buyer_name=payload.buyerName.strip(),
            buyer_phone=payload.buyerPhone.strip(),
            delivery_locality=payload.deliveryLocality.strip(),
            delivery_address=delivery_addr,
            status="Pending",
            payment_status="Pending",
            placed_at=now_ms,
        )
        db.add(order)
        db.flush()

        for ci in seller_cart_items:
            p = ci.product
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=p.id,
                    product_code=p.product_code,
                    title_en=p.title_en,
                    title_hi=p.title_hi,
                    image_url=p.image_url,
                    locality=p.locality,
                    unit_price=p.pricing.selling_price,
                    mrp=p.pricing.mrp,
                    quantity=ci.quantity,
                    unit_type=p.unit_type,
                    unit_quantity=p.unit_quantity,
                    seller_code=seller_code,
                    seller_name=seller_name,
                    seller_locality_address=seller_addr,
                    seller_phone=seller_phone,
                )
            )
        discount = round(
            sum((ci.product.pricing.mrp - ci.product.pricing.selling_price) * ci.quantity for ci in seller_cart_items),
            2,
        )
        tax = 0.0
        invoice_number = f"RSX-INV-{datetime.now(timezone.utc):%Y%m%d}-{uuid.uuid4().hex[:8].upper()}"
        db.add(
            Invoice(
                order_id=order.id,
                invoice_number=invoice_number,
                subtotal=round(subtotal, 2),
                discount=discount,
                tax=tax,
                delivery_fee=delivery_fee,
                grand_total=round(subtotal + tax + delivery_fee, 2),
                payment_method=payload.paymentMethod,
                payment_status="Pending",
                order_status="Pending",
            )
        )
        created_orders.append(order)

    # Clear cart within same transaction
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()

    out: List[OrderOut] = []
    for o in created_orders:
        refreshed = (
            db.query(Order).options(joinedload(Order.items)).filter(Order.id == o.id).first()
        )
        if refreshed:
            out.append(serialize_order(refreshed))
    return out


@router.get("/orders/my", response_model=List[OrderOut])
def get_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.buyer_user_id == current_user.id)
        .order_by(Order.placed_at.desc())
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.get("/orders/{order_id}", response_model=OrderOut)
def get_order_detail(
    order_id: str,
    current_user: User = Depends(get_current_user),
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

    if (
        current_user.role != "admin"
        and order.buyer_user_id != current_user.id
        and order.seller_user_id != current_user.id
    ):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this order.")
    return serialize_order(order)


@router.get("/orders/{order_id}/invoice.pdf")
def download_invoice_pdf(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.invoice))
        .filter(Order.order_code == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if current_user.role != "admin" and order.buyer_user_id != current_user.id and order.seller_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this invoice.")

    invoice = order.invoice
    if not invoice:
        # Create the invoice for legacy orders without one.
        subtotal = round(sum(item.unit_price * item.quantity for item in order.items), 2)
        discount = round(sum((item.mrp - item.unit_price) * item.quantity for item in order.items), 2)
        invoice = Invoice(
            order_id=order.id,
            invoice_number=f"RSX-INV-{datetime.now(timezone.utc):%Y%m%d}-{uuid.uuid4().hex[:8].upper()}",
            subtotal=subtotal,
            discount=discount,
            tax=0.0,
            delivery_fee=order.delivery_fee,
            grand_total=round(subtotal + order.delivery_fee, 2),
            payment_method=order.payment_method,
            payment_status=order.payment_status,
            order_status=order.status,
        )
        db.add(invoice)
        db.commit()
        db.refresh(invoice)

    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import mm
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    except ImportError:
        raise HTTPException(status_code=503, detail="PDF generation dependency is not installed.")

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=18 * mm, leftMargin=18 * mm, topMargin=18 * mm, bottomMargin=18 * mm)
    styles = getSampleStyleSheet()
    story = [
        Paragraph("<b>ReSellX</b>", styles["Title"]),
        Paragraph("Surplus & Resale Marketplace", styles["Heading2"]),
        Spacer(1, 5 * mm),
        Paragraph(f"<b>Invoice:</b> {invoice.invoice_number}", styles["Normal"]),
        Paragraph(f"<b>Order ID:</b> {order.order_code}", styles["Normal"]),
        Paragraph(f"<b>Invoice Date:</b> {invoice.invoice_date.strftime('%d %b %Y')}", styles["Normal"]),
        Spacer(1, 4 * mm),
        Paragraph(f"<b>Buyer:</b> {order.buyer_name}<br/><b>Contact:</b> {order.buyer_phone}", styles["Normal"]),
        Paragraph(f"<b>Seller:</b> {order.seller_name}<br/><b>Seller Location:</b> {order.delivery_address}", styles["Normal"]),
        Spacer(1, 5 * mm),
    ]
    table_data = [["Product", "Qty", "Unit Price", "Original", "Discount"]]
    for item in order.items:
        row_discount = max(0.0, item.mrp - item.unit_price) * item.quantity
        table_data.append([
            item.title_en,
            str(item.quantity),
            f"₹{item.unit_price:.2f}",
            f"₹{item.mrp:.2f}",
            f"₹{row_discount:.2f}",
        ])
    table = Table(table_data, repeatRows=1, colWidths=[70 * mm, 18 * mm, 28 * mm, 28 * mm, 28 * mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#059669")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#94a3b8")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
    ]))
    story.extend([table, Spacer(1, 5 * mm)])
    totals = [
        ["Subtotal", f"₹{invoice.subtotal:.2f}"],
        ["Discount", f"-₹{invoice.discount:.2f}"],
        ["Tax", f"₹{invoice.tax:.2f}"],
        ["Delivery/Pickup", f"₹{invoice.delivery_fee:.2f}"],
        ["Grand Total", f"₹{invoice.grand_total:.2f}"],
        ["Payment Method", invoice.payment_method],
        ["Payment Status", invoice.payment_status],
        ["Order Status", invoice.order_status],
    ]
    total_table = Table(totals, colWidths=[55 * mm, 55 * mm])
    total_table.setStyle(TableStyle([
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("LINEBELOW", (0, -5), (-1, -1), 0.5, colors.HexColor("#94a3b8")),
    ]))
    story.append(total_table)
    doc.build(story)
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{invoice.invoice_number}.pdf"'},
    )


@router.patch("/orders/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: str,
    payload: OrderCancelRequest,
    current_user: User = Depends(get_current_user),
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

    if current_user.role != "admin" and order.buyer_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to cancel this order.")

    if order.status not in ("Pending", "Confirmed"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order in '{order.status}' status can no longer be cancelled.",
        )

    now_ms = int(time.time() * 1000)
    window_ms = settings.ORDER_CANCELLATION_WINDOW_HOURS * 60 * 60 * 1000
    if now_ms - order.placed_at > window_ms and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cancellation window ({settings.ORDER_CANCELLATION_WINDOW_HOURS} hours) has expired.",
        )

    # Restore stock safely
    for item in order.items:
        if item.product_id:
            inv = db.query(Inventory).filter(Inventory.product_id == item.product_id).first()
            if inv:
                inv.available_quantity += item.quantity

    order.status = "Cancelled"
    order.cancelled_at = now_ms
    order.cancel_reason = payload.reason.strip()
    order.cancel_review = payload.reviewText.strip()
    db.commit()
    db.refresh(order)
    return serialize_order(order)

