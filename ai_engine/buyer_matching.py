"""
ReSellX Buyer Matching Engine.

Weighted compatibility formula:
    M = 0.40 * C + 0.30 * L + 0.20 * Q + 0.10 * P
Where:
    C = Category Compatibility (0-100)
    L = Location Proximity (0-100)
    Q = Quantity Compatibility (0-100)
    P = Price Compatibility (0-100)
"""

from dataclasses import dataclass, asdict
from typing import Dict, List, Optional


# Ranchi locality proximity clusters for realistic local distance scoring
LOCALITY_ZONES: Dict[str, str] = {
    "Kanke Road": "north",
    "Morabadi": "north",
    "Bariatu": "north_east",
    "Bariatu Housing Colony": "north_east",
    "RIMS Chowk": "north_east",
    "Booty More": "north_east",
    "Dipatoli": "north_east",
    "Khelgaon": "east",
    "Mesra": "east",
    "Kokar": "east",
    "Lalpur": "central",
    "Main Road": "central",
    "Upper Bazar": "central",
    "Church Road": "central",
    "Albert Ekka Chowk": "central",
    "Sujata Chowk": "central",
    "Karbala Chowk": "central",
    "Dangratoli": "central",
    "Kantatoli": "central",
    "Bahu Bazar": "central",
    "Chutia": "central_east",
    "Lowadih": "east",
    "Namkum": "east",
    "Tatisilwai": "east",
    "Harmu": "west",
    "Harmu Housing Colony": "west",
    "Argora": "west",
    "Kadru": "west",
    "Ashok Nagar": "west",
    "Pundag": "west",
    "Ratu Road": "north_west",
    "Piska More": "north_west",
    "Itki Road": "west",
    "Nagri": "west",
    "Doranda": "south",
    "Hinoo": "south",
    "Kusai": "south",
    "Nivaranpur": "south",
    "Siromtoli": "south",
    "Birsa Chowk": "south",
    "Hatia": "south",
    "HEC Colony": "south",
    "Dhurwa": "south",
    "Singh More": "south",
    "Tupudana": "south",
    "Ormanjhi": "north",
}

ADJACENT_ZONES = {
    frozenset({"north", "central"}),
    frozenset({"north", "north_east"}),
    frozenset({"north", "north_west"}),
    frozenset({"central", "north_east"}),
    frozenset({"central", "east"}),
    frozenset({"central", "central_east"}),
    frozenset({"central", "west"}),
    frozenset({"central", "south"}),
    frozenset({"central", "north_west"}),
    frozenset({"west", "south"}),
    frozenset({"west", "north_west"}),
    frozenset({"east", "north_east"}),
    frozenset({"east", "central_east"}),
}


@dataclass
class CandidateBuyerProfile:
    label: str
    buyer_type: str  # "B2B" or "B2C"
    locality: str
    preferred_categories: List[str]
    desired_min_qty: int
    desired_max_qty: int
    max_unit_budget: float
    buyer_user_id: Optional[int] = None
    is_demo_profile: bool = True


@dataclass
class MatchResult:
    buyer_profile_label: str
    buyer_type: str
    buyer_locality: str
    buyer_user_id: Optional[int]
    category_score: float
    location_score: float
    quantity_score: float
    price_score: float
    total_score: float
    reasons: List[str]
    is_demo_profile: bool

    def to_dict(self) -> Dict[str, object]:
        return asdict(self)


def score_category(product_category: str, preferred_categories: List[str]) -> float:
    if product_category in preferred_categories:
        return 100.0
    p_tokens = set(product_category.lower().replace(",", " ").replace("&", " ").split())
    best = 25.0
    for pref in preferred_categories:
        c_tokens = set(pref.lower().replace(",", " ").replace("&", " ").split())
        overlap = len(p_tokens & c_tokens)
        if overlap >= 2:
            best = max(best, 75.0)
        elif overlap == 1:
            best = max(best, 55.0)
    return best


def score_location(product_locality: str, buyer_locality: str) -> float:
    p_loc = (product_locality or "").strip()
    b_loc = (buyer_locality or "").strip()
    if not p_loc or not b_loc or b_loc == "All Ranchi":
        return 75.0
    if p_loc.lower() == b_loc.lower():
        return 100.0
    z1 = LOCALITY_ZONES.get(p_loc)
    z2 = LOCALITY_ZONES.get(b_loc)
    if z1 and z2:
        if z1 == z2:
            return 88.0
        if frozenset({z1, z2}) in ADJACENT_ZONES:
            return 72.0
    return 50.0


def score_quantity(available_qty: int, min_desired: int, max_desired: int) -> float:
    if available_qty <= 0:
        return 0.0
    if min_desired <= available_qty <= max_desired:
        return 100.0
    if available_qty >= min_desired:
        # More stock than buyer needs — still very compatible
        return 85.0
    # Partial fulfillment ratio
    ratio = available_qty / max(1, min_desired)
    return round(max(15.0, min(80.0, ratio * 85.0)), 1)


def score_price(selling_price: float, max_budget: float, discount_percent: int) -> float:
    if selling_price <= 0:
        return 0.0
    if max_budget <= 0:
        return 60.0
    if selling_price <= max_budget:
        headroom = (max_budget - selling_price) / max_budget
        discount_bonus = min(15.0, discount_percent * 0.35)
        return round(min(100.0, 80.0 + headroom * 20.0 + discount_bonus), 1)
    overshoot = (selling_price - max_budget) / max_budget
    return round(max(10.0, 70.0 - overshoot * 80.0), 1)


def match_buyers_for_product(
    product_category: str,
    product_locality: str,
    available_quantity: int,
    selling_price: float,
    discount_percent: int,
    candidates: List[CandidateBuyerProfile],
    limit: int = 6,
) -> List[MatchResult]:
    results: List[MatchResult] = []
    for cand in candidates:
        c = score_category(product_category, cand.preferred_categories)
        l = score_location(product_locality, cand.locality)
        q = score_quantity(available_quantity, cand.desired_min_qty, cand.desired_max_qty)
        p = score_price(selling_price, cand.max_unit_budget, discount_percent)

        # Weighted formula: M = 0.40C + 0.30L + 0.20Q + 0.10P
        total = round(0.40 * c + 0.30 * l + 0.20 * q + 0.10 * p, 2)

        reasons: List[str] = []
        if c >= 90:
            reasons.append(f"Direct category match for {product_category}")
        elif c >= 55:
            reasons.append(f"Related category interest near {product_category}")
        else:
            reasons.append("Cross-category surplus opportunity")

        if l >= 95:
            reasons.append(f"Same Ranchi locality ({cand.locality})")
        elif l >= 72:
            reasons.append(f"Nearby Ranchi zone ({cand.locality} -> {product_locality})")
        else:
            reasons.append(f"Same city pickup/delivery ({cand.locality})")

        if q >= 85:
            reasons.append(
                f"Stock ({available_quantity} lots) fits {cand.buyer_type} volume ({cand.desired_min_qty}-{cand.desired_max_qty})"
            )
        else:
            reasons.append(f"Partial quantity coverage ({available_quantity} available)")

        if p >= 80:
            reasons.append(
                f"Price ₹{int(round(selling_price))} fits ≤₹{int(round(cand.max_unit_budget))} budget ({discount_percent}% off)"
            )
        else:
            reasons.append(
                f"Slightly above target budget ₹{int(round(cand.max_unit_budget))}"
            )

        results.append(
            MatchResult(
                buyer_profile_label=cand.label,
                buyer_type=cand.buyer_type,
                buyer_locality=cand.locality,
                buyer_user_id=cand.buyer_user_id,
                category_score=round(c, 1),
                location_score=round(l, 1),
                quantity_score=round(q, 1),
                price_score=round(p, 1),
                total_score=total,
                reasons=reasons,
                is_demo_profile=cand.is_demo_profile,
            )
        )

    results.sort(key=lambda r: r.total_score, reverse=True)
    return results[:limit]

