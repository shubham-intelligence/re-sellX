from pathlib import Path
from typing import List
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import Business, Order, Product, Review, User
from app.schemas.schemas import ProductOut, ReviewCreateRequest, ReviewOut
from app.services.serializers import serialize_product
from app.services.validation import calculate_discount_percent

router = APIRouter(tags=["Reviews, Uploads & Tools"])

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_IMAGE_MIME = {"image/jpeg", "image/png", "image/webp", "image/gif"}


@router.post("/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review(
    payload: ReviewCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    biz = (
        db.query(Business)
        .filter(
            or_(
                Business.seller_code == payload.seller_id,
                Business.id == int(payload.seller_id) if payload.seller_id.isdigit() else False,
            )
        )
        .first()
    )
    if not biz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seller not found.")

    order_id_num = None
    if payload.order_id:
        ord_rec = db.query(Order).filter(Order.order_code == payload.order_id).first()
        if ord_rec:
            order_id_num = ord_rec.id

    review = Review(
        business_id=biz.id,
        buyer_user_id=current_user.id,
        order_id=order_id_num,
        rating=payload.rating,
        comment=payload.comment.strip(),
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    return ReviewOut(
        id=review.id,
        sellerId=biz.seller_code,
        buyerName=current_user.full_name,
        rating=review.rating,
        comment=review.comment,
        createdAt=review.created_at,
    )


@router.get("/reviews/{seller_id}", response_model=List[ReviewOut])
def get_seller_reviews(seller_id: str, db: Session = Depends(get_db)):
    biz = (
        db.query(Business)
        .filter(
            or_(
                Business.seller_code == seller_id,
                Business.id == int(seller_id) if seller_id.isdigit() else False,
            )
        )
        .first()
    )
    if not biz:
        return []

    reviews = (
        db.query(Review)
        .options(joinedload(Review.buyer_user))
        .filter(Review.business_id == biz.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [
        ReviewOut(
            id=r.id,
            sellerId=biz.seller_code,
            buyerName=r.buyer_user.full_name if r.buyer_user else "Ranchi Buyer",
            rating=r.rating,
            comment=r.comment,
            createdAt=r.created_at,
        )
        for r in reviews
    ]


@router.post("/uploads/image")
async def upload_product_image(
    request: Request,
    file: UploadFile = File(...),
    _: User = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_IMAGE_MIME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG, PNG, WEBP, or GIF images are allowed.",
        )

    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        ext = ".jpg"

    contents = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    safe_filename = f"{uuid.uuid4().hex}{ext}"
    dest = settings.upload_path / safe_filename
    dest.write_bytes(contents)

    base = str(request.base_url).rstrip("/")
    return {
        "ok": True,
        "filename": safe_filename,
        "url": f"{base}/uploads/{safe_filename}",
        "relativeUrl": f"/uploads/{safe_filename}",
    }


@router.post("/tools/freshness-watchdog", response_model=List[ProductOut])
def apply_freshness_watchdog(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Applies a margin-safe 10% evening markdown on 12-20h Fresh Vegetables & Fruits lots."""
    products = (
        db.query(Product)
        .options(
            joinedload(Product.inventory),
            joinedload(Product.pricing),
            joinedload(Product.business),
            joinedload(Product.seller_user),
        )
        .filter(
            Product.category == "Fresh Vegetables & Fruits",
            Product.inventory_age == "12-20h",
            Product.approved == True,  # noqa: E712
        )
        .all()
    )
    for p in products:
        if p.pricing:
            next_price = max(p.pricing.min_floor_price, round(p.pricing.selling_price * 0.9))
            p.pricing.selling_price = next_price
            p.pricing.discount_percent = calculate_discount_percent(next_price, p.pricing.mrp)
    db.commit()

    all_products = (
        db.query(Product)
        .options(
            joinedload(Product.inventory),
            joinedload(Product.pricing),
            joinedload(Product.business),
            joinedload(Product.seller_user),
        )
        .filter(Product.approved == True, Product.status == "active")  # noqa: E712
        .order_by(Product.listed_at.desc())
        .all()
    )
    return [serialize_product(p) for p in all_products]

