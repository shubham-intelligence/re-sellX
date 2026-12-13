import time
from typing import Optional

from sqlalchemy.orm import Session

from app.models.models import Business, Order, Product, User
from app.schemas.schemas import (
    OrderItemOut,
    OrderOut,
    ProductOut,
    SellerProfileOut,
    UserSessionOut,
)
from app.services.validation import get_category_fallback_image


def build_user_session(user: User) -> UserSessionOut:
    biz: Optional[Business] = user.business
    phone_display = (
        biz.contact_phone
        if biz and biz.contact_phone
        else (f"+91 {user.mobile}" if user.mobile else "+91 94311 00100")
    )
    return UserSessionOut(
        id=user.id,
        user_code=user.user_code,
        role=user.role,  # type: ignore[arg-type]
        identifier=user.email,
        name=biz.shop_name if (user.role == "seller" and biz) else user.full_name,
        full_name=user.full_name,
        email=user.email,
        phone=phone_display,
        locality=biz.locality if biz else user.locality,
        pickupAddress=biz.pickup_address if biz else user.address,
        is_active=user.is_active,
        sellerId=biz.seller_code if biz else (user.user_code if user.role == "seller" else None),
        ownerName=biz.owner_name if biz else None,
        shopName=biz.shop_name if biz else None,
        primaryCategory=biz.business_type if biz else None,
        licenseNumber=biz.license_number if biz else None,
        businessDescription=biz.description if biz else None,
        verificationStatus=biz.verification_status if biz else None,  # type: ignore[arg-type]
        loggedInAt=int(time.time() * 1000),
    )


def serialize_product(p: Product) -> ProductOut:
    inv = p.inventory
    prc = p.pricing
    biz = p.business
    fallback = p.backup_image_url or get_category_fallback_image(p.category, p.title_en)
    return ProductOut(
        id=p.product_code,
        dbId=p.id,
        titleEn=p.title_en,
        titleHi=p.title_hi or p.title_en,
        description=p.description or "",
        category=p.category,
        locality=p.locality,
        sellingPrice=prc.selling_price if prc else 0.0,
        mrp=prc.mrp if prc else 0.0,
        purchaseCost=prc.purchase_cost if prc else 0.0,
        minFloor=prc.min_floor_price if prc else 0.0,
        maxCeiling=prc.max_ceiling_price if prc else 0.0,
        discountPercent=prc.discount_percent if prc else 0,
        imageUrl=p.image_url or fallback,
        backupImageUrl=fallback,
        unitMode=p.unit_mode,
        unitType=p.unit_type,
        unitQuantity=p.unit_quantity,
        stockCount=inv.available_quantity if inv else 0,
        soldCount=inv.sold_quantity if inv else 0,
        inventoryAge=p.inventory_age,
        conditionGrade=p.condition_grade,
        productAgeNote=p.product_age_note,
        isFood=p.is_food,
        expiryDate=p.expiry_date,
        bestBeforeDate=p.best_before_date,
        storageRequirements=p.storage_requirements,
        fulfillmentTypes=p.fulfillment_types or ["Self-Pickup", "Local Delivery"],
        sellerId=biz.seller_code if biz else (p.seller_user.user_code if p.seller_user else ""),
        sellerBusinessId=p.business_id,
        sellerName=biz.shop_name if biz else p.seller_name_snapshot,
        sellerLocalityAddress=biz.pickup_address if biz else p.seller_address_snapshot,
        sellerPhone=biz.contact_phone if biz else p.seller_phone_snapshot,
        sellerVerified=(biz.verification_status == "verified") if biz else True,
        status=p.status,
        approved=p.approved,
        moderationReason=p.moderation_reason,
        listedAt=p.listed_at,
        isIndividualSeller=p.is_individual_seller,
        publishedAt=p.published_at,
        expiresAt=p.expires_at,
    )


def serialize_seller(biz: Business, db: Session) -> SellerProfileOut:
    reviews = biz.reviews or []
    avg_rating = round(sum(r.rating for r in reviews) / len(reviews), 1) if reviews else 0.0
    return SellerProfileOut(
        id=biz.seller_code,
        dbId=biz.id,
        name=biz.owner_name,
        shopName=biz.shop_name,
        businessType=biz.business_type,
        locality=biz.locality,
        pickupAddress=biz.pickup_address,
        phone=biz.contact_phone,
        whatsapp=biz.whatsapp or biz.contact_phone,
        licenseNumber=biz.license_number,
        description=biz.description,
        verificationStatus=biz.verification_status,  # type: ignore[arg-type]
        averageRating=avg_rating,
        reviewCount=len(reviews),
    )


def serialize_order(o: Order) -> OrderOut:
    invoice = o.invoice
    return OrderOut(
        id=o.order_code,
        dbId=o.id,
        sellerId=o.seller_code,
        sellerName=o.seller_name,
        items=[
            OrderItemOut(
                productId=item.product_code,
                titleEn=item.title_en,
                titleHi=item.title_hi,
                imageUrl=item.image_url,
                locality=item.locality,
                unitPrice=item.unit_price,
                mrp=item.mrp,
                quantity=item.quantity,
                unitType=item.unit_type,
                unitQuantity=item.unit_quantity,
                sellerId=item.seller_code,
                sellerName=item.seller_name,
                sellerLocalityAddress=item.seller_locality_address,
                sellerPhone=item.seller_phone,
            )
            for item in o.items
        ],
        fulfillmentMode=o.fulfillment_mode,
        paymentMethod=o.payment_method,
        paymentStatus=o.payment_status,
        invoiceNumber=getattr(invoice, "invoice_number", None),
        invoiceDate=getattr(invoice, "invoice_date", None),
        discount=getattr(invoice, "discount", 0.0),
        tax=getattr(invoice, "tax", 0.0),
        deliveryFee=o.delivery_fee,
        subtotal=o.subtotal,
        totalAmount=o.total_amount,
        buyerName=o.buyer_name,
        buyerPhone=o.buyer_phone,
        deliveryLocality=o.delivery_locality,
        deliveryAddress=o.delivery_address,
        status=o.status,  # type: ignore[arg-type]
        placedAt=o.placed_at,
        completedAt=o.completed_at,
        cancelledAt=o.cancelled_at,
        cancelReason=o.cancel_reason,
        cancelReview=o.cancel_review,
    )

