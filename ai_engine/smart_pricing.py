"""
ReSellX Rule-Based Smart Pricing Engine.

Transparent, deterministic rule-based pricing engine (NOT a trained machine learning model).
Formula:
    Suggested Selling Price = Original Price * (1 - Recommended Discount Rate)
Strictly clamped so the recommendation never falls below the seller's configured minimum price.
"""

from dataclasses import dataclass, asdict
from datetime import date
from typing import Dict, Optional


FOOD_CATEGORIES = {
    "Fresh Vegetables & Fruits",
    "Bakery, Sweets & Dairy",
    "Grocery, Grains & Staples",
}

AGE_DISCOUNT_RATES: Dict[str, float] = {
    "0-6h": 0.14,
    "12-20h": 0.24,
    "7d": 0.28,
    "1m": 0.35,
    "3m+": 0.42,
}

CATEGORY_BASE_ADJUSTMENT: Dict[str, float] = {
    "Fresh Vegetables & Fruits": 0.08,
    "Bakery, Sweets & Dairy": 0.07,
    "Grocery, Grains & Staples": 0.01,
    "Fashion, Apparel & Garments": 0.03,
    "Furniture & Hostel Essentials": 0.02,
    "Electronics, Appliances & Lighting": 0.02,
    "Home Decor & Kitchenware": 0.02,
    "Books, Stationery & Office": 0.03,
    "Packaging & Wholesale Supplies": 0.01,
    "Wedding & Event Surplus": 0.05,
}

CONDITION_ADJUSTMENT: Dict[str, float] = {
    "A+": -0.04,
    "A": 0.02,
    "B": 0.10,
}

DEMAND_ADJUSTMENT: Dict[str, float] = {
    "high": -0.05,
    "medium": 0.0,
    "low": 0.06,
}


@dataclass
class SmartPriceInput:
    original_price: float
    min_price: float
    max_ceiling: Optional[float] = None
    purchase_cost: float = 0.0
    category: str = "Fresh Vegetables & Fruits"
    stock_age: str = "0-6h"
    condition: str = "A+"
    demand_level: str = "medium"
    expiry_date: Optional[date] = None
    reference_date: Optional[date] = None


@dataclass
class SmartPriceOutput:
    suggested_price: int
    recommended_discount_percent: int
    original_price: float
    min_price: float
    max_ceiling: float
    profit_amount: int
    profit_margin_percent: int
    explanation_en: str
    explanation_hi: str
    factors: Dict[str, object]
    engine_type: str = "rule_based"

    def to_dict(self) -> Dict[str, object]:
        return asdict(self)


def calculate_smart_price(inp: SmartPriceInput) -> SmartPriceOutput:
    original_price = max(1.0, float(inp.original_price))
    min_floor = max(1.0, min(float(inp.min_price or 1.0), original_price))
    raw_ceiling = float(inp.max_ceiling) if inp.max_ceiling and inp.max_ceiling > 0 else original_price
    ceiling = min(original_price, max(min_floor, raw_ceiling))
    purchase_cost = max(0.0, float(inp.purchase_cost or 0.0))

    age_rate = AGE_DISCOUNT_RATES.get(inp.stock_age, 0.20)
    cat_adj = CATEGORY_BASE_ADJUSTMENT.get(inp.category, 0.02)
    cond_adj = CONDITION_ADJUSTMENT.get(inp.condition, 0.0)
    demand_adj = DEMAND_ADJUSTMENT.get((inp.demand_level or "medium").lower(), 0.0)

    expiry_adj = 0.0
    days_to_expiry: Optional[int] = None
    if inp.expiry_date is not None:
        today = inp.reference_date or date.today()
        days_to_expiry = (inp.expiry_date - today).days
        if days_to_expiry <= 1:
            expiry_adj = 0.14
        elif days_to_expiry <= 3:
            expiry_adj = 0.09
        elif days_to_expiry <= 7:
            expiry_adj = 0.05

    raw_discount_rate = age_rate + cat_adj + cond_adj + demand_adj + expiry_adj
    # Keep discount rate bounded sensibly between 5% and 70%
    discount_rate = max(0.05, min(0.70, raw_discount_rate))

    # Core formula: Suggested Selling Price = Original Price * (1 - Recommended Discount Rate)
    formula_price = round(original_price * (1.0 - discount_rate))

    # Strictly enforce seller minimum acceptable floor (and purchase cost floor if floor >= cost)
    effective_floor = min_floor
    if purchase_cost > min_floor and purchase_cost <= ceiling:
        effective_floor = purchase_cost

    suggested_price = int(max(effective_floor, min(ceiling, formula_price)))
    actual_discount_percent = (
        round(((original_price - suggested_price) / original_price) * 100)
        if original_price > 0 and suggested_price < original_price
        else 0
    )

    profit_amount = int(round(suggested_price - purchase_cost))
    profit_margin_percent = (
        int(round((profit_amount / purchase_cost) * 100)) if purchase_cost > 0 else 100
    )

    expiry_note_en = (
        f", {days_to_expiry}d to expiry" if days_to_expiry is not None else ""
    )
    expiry_note_hi = (
        f", समाप्ति में {days_to_expiry} दिन" if days_to_expiry is not None else ""
    )

    explanation_en = (
        f"Rule-based suggestion: ₹{suggested_price} ({actual_discount_percent}% off MRP ₹{int(round(original_price))}) "
        f"for Grade {inp.condition}, {inp.stock_age} age, {inp.demand_level} demand{expiry_note_en}; "
        f"protected at or above your ₹{int(round(effective_floor))} minimum floor."
    )
    explanation_hi = (
        f"नियम-आधारित सुझाव: ग्रेड {inp.condition}, {inp.stock_age} अवधि, {inp.demand_level} मांग{expiry_note_hi} के लिए "
        f"₹{suggested_price} (MRP पर {actual_discount_percent}% छूट); न्यूनतम सीमा ₹{int(round(effective_floor))} से सुरक्षित।"
    )

    return SmartPriceOutput(
        suggested_price=suggested_price,
        recommended_discount_percent=actual_discount_percent,
        original_price=original_price,
        min_price=effective_floor,
        max_ceiling=ceiling,
        profit_amount=profit_amount,
        profit_margin_percent=profit_margin_percent,
        explanation_en=explanation_en,
        explanation_hi=explanation_hi,
        factors={
            "age_base_discount_pct": round(age_rate * 100, 1),
            "category_adjustment_pct": round(cat_adj * 100, 1),
            "condition_adjustment_pct": round(cond_adj * 100, 1),
            "demand_adjustment_pct": round(demand_adj * 100, 1),
            "expiry_urgency_pct": round(expiry_adj * 100, 1),
            "target_discount_rate_pct": round(discount_rate * 100, 1),
            "clamped_by_min_floor": suggested_price == int(round(effective_floor)),
            "days_to_expiry": days_to_expiry,
        },
        engine_type="rule_based",
    )

