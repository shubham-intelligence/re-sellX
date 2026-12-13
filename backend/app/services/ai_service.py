import sys
from pathlib import Path
from typing import List

from sqlalchemy.orm import Session

# Ensure repository root is importable so ai_engine package resolves cleanly
REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai_engine.buyer_matching import (  # noqa: E402
    CandidateBuyerProfile,
    match_buyers_for_product,
)
from ai_engine.sample_data import DEMO_BUYER_PROFILES  # noqa: E402
from ai_engine.smart_pricing import SmartPriceInput, calculate_smart_price  # noqa: E402
from app.models.models import Match, Order, Product, User  # noqa: E402
from app.schemas.schemas import AIPriceRequest, AIPriceResponse, MatchResultOut  # noqa: E402


def compute_ai_price(req: AIPriceRequest) -> AIPriceResponse:
    result = calculate_smart_price(
        SmartPriceInput(
            original_price=req.original_price,
            min_price=req.min_price,
            max_ceiling=req.max_ceiling,
            purchase_cost=req.purchase_cost,
            category=req.category,
            stock_age=req.stock_age,
            condition=req.condition,
            demand_level=req.demand_level,
            expiry_date=req.expiry_date,
        )
    )
    return AIPriceResponse(**result.to_dict())


def _build_candidate_profiles(db: Session) -> List[CandidateBuyerProfile]:
    candidates: List[CandidateBuyerProfile] = []

    # Include real registered buyers with inferred category affinities from their order history
    buyers = db.query(User).filter(User.role == "buyer", User.is_active == True).all()  # noqa: E712
    for buyer in buyers:
        past_orders = db.query(Order).filter(Order.buyer_user_id == buyer.id).all()
        if past_orders:
            preferred_cats = set()
            qtys = []
            prices = []
            for o in past_orders:
                for item in o.items:
                    qtys.append(item.quantity)
                    prices.append(item.unit_price)
                    prod = db.query(Product).filter(Product.id == item.product_id).first()
                    if prod:
                        preferred_cats.add(prod.category)
            if preferred_cats:
                avg_price = sum(prices) / max(1, len(prices))
                candidates.append(
                    CandidateBuyerProfile(
                        label=f"{buyer.full_name} (Verified Buyer)",
                        buyer_type="B2C",
                        locality=buyer.locality or "Kanke Road",
                        preferred_categories=list(preferred_cats),
                        desired_min_qty=max(1, min(qtys) if qtys else 1),
                        desired_max_qty=max(3, max(qtys) if qtys else 3),
                        max_unit_budget=round(max(500.0, avg_price * 1.4), 2),
                        buyer_user_id=buyer.id,
                        is_demo_profile=False,
                    )
                )

    # Supplement with clearly labelled Ranchi synthetic demo profiles when real preference data is limited
    candidates.extend(DEMO_BUYER_PROFILES)
    return candidates


def compute_and_store_matches_for_product(db: Session, product: Product, limit: int = 6) -> List[MatchResultOut]:
    candidates = _build_candidate_profiles(db)
    available_qty = product.inventory.available_quantity if product.inventory else 0
    selling_price = product.pricing.selling_price if product.pricing else 100.0
    discount_percent = product.pricing.discount_percent if product.pricing else 0

    results = match_buyers_for_product(
        product_category=product.category,
        product_locality=product.locality,
        available_quantity=available_qty,
        selling_price=selling_price,
        discount_percent=discount_percent,
        candidates=candidates,
        limit=limit,
    )

    # Refresh persisted matches in DB for this product
    db.query(Match).filter(Match.product_id == product.id).delete()
    for r in results:
        db.add(
            Match(
                product_id=product.id,
                buyer_user_id=r.buyer_user_id,
                buyer_profile_label=r.buyer_profile_label,
                buyer_type=r.buyer_type,
                buyer_locality=r.buyer_locality,
                category_score=r.category_score,
                location_score=r.location_score,
                quantity_score=r.quantity_score,
                price_score=r.price_score,
                total_score=r.total_score,
                reasons=r.reasons,
                is_demo_profile=r.is_demo_profile,
            )
        )
    db.commit()

    return [MatchResultOut(**r.to_dict()) for r in results]

