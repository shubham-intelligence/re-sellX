from datetime import datetime, timezone
import re
import time
import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.security import get_current_user_optional
from app.database.session import get_db
from app.models.models import Cart, CartItem, Inventory, Product, User
from app.schemas.schemas import (
    AIPriceRequest,
    AIPriceResponse,
    ChatRequest,
    ChatResponseOut,
    ChatProductOut,
    ProductMatchesResponse,
)
from app.services.ai_service import (
    compute_ai_price,
    compute_and_store_matches_for_product,
)
from app.services.serializers import serialize_product

router = APIRouter(prefix="/ai", tags=["AI Smart Pricing & Buyer Matching"])
chat_router = APIRouter(tags=["Conversational AI"])


_CHAT_SESSIONS: Dict[str, Dict[str, Any]] = {}
_CHAT_RATE: Dict[str, List[float]] = {}


def _session_id(payload_session_id: str | None) -> str:
    return payload_session_id or f"chat-{uuid.uuid4().hex}"


def _rate_limited(session_id: str) -> bool:
    now = time.time()
    window = [stamp for stamp in _CHAT_RATE.get(session_id, []) if now - stamp < 60]
    if len(window) >= 30:
        _CHAT_RATE[session_id] = window
        return True
    window.append(now)
    _CHAT_RATE[session_id] = window
    return False


def _is_perishable_available(product: Product, now: datetime) -> bool:
    if not product.approved or product.status != "active":
        return False
    if not product.inventory or product.inventory.available_quantity <= 0:
        return False
    expires = product.expires_at
    if expires is not None:
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires <= now:
            return False
    return True


def _detect_intent(message: str) -> str:
    lower = message.lower().strip()
    if re.search(r"\b(hi|hello|hey|good morning|good evening|good afternoon|namaste)\b", lower):
        return "greeting"
    if re.search(r"\b(thank|thanks|bye|goodbye|see you)\b", lower):
        if "thank" in lower:
            return "thanks"
        return "goodbye"
    if re.search(r"\b(how are you|how're you|kya haal|kaise ho)\b", lower):
        return "general_conversation"
    if re.search(r"\b(add|put).*\b(cart|basket)\b", lower):
        return "cart_action"
    if re.search(r"\b(cart|basket)\b", lower):
        return "cart"
    if re.search(r"\b(invoice|bill|pdf|print)\b", lower):
        return "invoice"
    if re.search(r"\b(track|tracking|order status|my order|orders)\b", lower):
        return "order_tracking"
    if re.search(r"\b(seller|list.*product|sell.*item|verification|verified)\b", lower):
        return "seller"
    if re.search(r"\b(smart pricing|buyer matching|ai pricing|discount)\b", lower):
        return "marketplace_faq"
    if re.search(r"\b(how.*order|place.*order|checkout|buy|purchase)\b", lower):
        return "order_help"
    if re.search(r"\b(what is resellx|how.*resellx|features|categories|location|locat)\b", lower):
        return "marketplace_faq"
    if re.search(r"\b(help|assist|can you)\b", lower):
        return "help"
    if re.search(r"\b(cheapest|lowest|minimum price|under ₹?|below ₹?|less than)\b", lower):
        return "product_search"
    if re.search(r"\b(find|show|search|looking for|want|need|have|available|get|buy)\b", lower):
        return "product_search"
    if re.search(r"\b(stock|inventory|left|available|location|where|price|cost|discount)\b", lower):
        return "product_followup"
    if re.search(r"\b(vegetables?|fruits?|rice|tomato(?:es)?|mango(?:es)?|milk|paneer|bread|jeans|cotton|oil|dal)\b", lower):
        return "product_search"
    return "unclear"


def _chat_product(product: Product) -> ChatProductOut:
    return ChatProductOut(
        id=product.product_code,
        title=product.title_en,
        category=product.category,
        locality=product.locality,
        sellingPrice=product.pricing.selling_price if product.pricing else 0.0,
        stockCount=product.inventory.available_quantity if product.inventory else 0,
        discountPercent=product.pricing.discount_percent if product.pricing else 0,
    )


@router.post("/chat/message", response_model=ChatResponseOut)
@router.post("/chat", response_model=ChatResponseOut, include_in_schema=False)
@chat_router.post("/message", response_model=ChatResponseOut)
def chat_assistant(
    payload: ChatRequest,
    current_user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    session_id = _session_id(payload.session_id)
    if _rate_limited(session_id):
        return ChatResponseOut(
            intent="rate_limited",
            reply="You are sending messages too quickly. Please wait a minute and try again.",
            products=[],
            session_id=session_id,
        )

    memory = _CHAT_SESSIONS.setdefault(
        session_id,
        {"messages": [], "search_results": [], "selected_product_id": None, "current_query": None},
    )
    memory["messages"].append({"role": "user", "text": payload.message.strip(), "at": time.time()})
    query = payload.message.strip()
    lower = query.lower()
    intent = _detect_intent(query)

    if intent == "greeting":
        reply = "Hello! 👋 Welcome to ReSellX. I'm here to help you find great deals on surplus products. What are you looking for today?"
    elif intent == "thanks":
        reply = "You're welcome! Let me know if you need help finding a product or understanding an order."
    elif intent == "goodbye":
        reply = "Goodbye! Thank you for visiting ReSellX. Have a great day!"
    elif intent == "general_conversation":
        reply = "I'm doing great, thank you for asking! 😊 I can help you search surplus products, compare prices, check stock, manage cart questions, track orders, or download invoices."
    elif intent == "help":
        reply = "I can help you find products by name, category or location, check real prices and stock, explain ReSellX features, and help with cart, orders, and invoices."
    elif intent == "cart":
        reply = "Open the Cart button to review quantities and remove or update items. To place an order, confirm the cart and choose Self-Pickup or Local Delivery."
    elif intent == "order_tracking":
        reply = "Open “Your Orders” to track your order status: Pending, Confirmed, Processing, Ready for Pickup, Completed, or Cancelled."
    elif intent == "invoice":
        reply = "Open an order under “Your Orders,” then use Download Invoice for a PDF or Print Invoice for a printable copy."
    elif intent == "order_help":
        reply = "Open a product, add it to the cart, open the cart, enter checkout details, choose delivery or pickup, and confirm the order."
    elif intent == "seller":
        reply = "Only verified seller accounts can publish listings. Seller verification is completed by ReSellX administrators, and verified sellers can create listings from the Seller Dashboard."
    elif intent == "marketplace_faq":
        if "smart pricing" in lower or "ai pricing" in lower:
            reply = "ReSellX AI Smart Pricing uses product price, purchase cost, demand-related factors, inventory age, condition, and category rules to recommend a suitable price range."
        elif "buyer matching" in lower:
            reply = "Buyer matching ranks listings using category relevance, locality proximity, available quantity, and price/discount factors."
        elif "discount" in lower:
            reply = "Discount information is calculated from the seller's original MRP and the current selling price. I only show the actual discount returned by the database."
        elif "categor" in lower:
            reply = "ReSellX offers categories including Fresh Vegetables & Fruits, Grocery, Fashion, Furniture, Electronics, Dairy, and other surplus inventory categories."
        else:
            reply = "ReSellX is a B2B and B2C surplus inventory marketplace. Buyers can discover verified listings, compare discounted prices, add products to a cart, place orders, track them, and download invoices."
    elif intent == "cart_action":
        selected_id = memory.get("selected_product_id")
        product = None
        if selected_id:
            product = db.query(Product).options(joinedload(Product.inventory), joinedload(Product.pricing)).filter(Product.product_code == selected_id).first()
        if not product or not _is_perishable_available(product, datetime.now(timezone.utc)):
            reply = "Please search for an available product and then select a result before asking me to add it to the cart."
            memory["messages"].append({"role": "assistant", "text": reply, "at": time.time()})
            return ChatResponseOut(intent=intent, reply=reply, products=[], session_id=session_id, action="cart_not_added")
        if not current_user:
            reply = "Please sign in as a buyer before adding a product to your cart."
            action = "cart_not_added"
        elif current_user.role != "buyer":
            reply = "Only buyer accounts can add products to a shopping cart."
            action = "cart_not_added"
        else:
            cart = db.query(Cart).filter(Cart.user_id == current_user.id).first()
            if not cart:
                cart = Cart(user_id=current_user.id)
                db.add(cart)
                db.flush()
            existing = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.product_id == product.id).first()
            quantity = 1
            avail = product.inventory.available_quantity
            if existing:
                quantity = existing.quantity + 1
                if quantity > avail:
                    reply = f"{product.title_en} already reaches the available stock limit of {avail}. Your cart was not changed."
                    action = "cart_not_added"
                else:
                    existing.quantity = quantity
                    db.commit()
                    reply = f"Added another unit of {product.title_en} to your cart. Available stock: {avail}."
                    action = "cart_added"
            else:
                db.add(CartItem(cart_id=cart.id, product_id=product.id, quantity=1))
                db.commit()
                reply = f"Added {product.title_en} to your cart. Available stock: {avail}."
                action = "cart_added"
    elif intent in ("product_search", "product_followup") or re.search(r"\b(product|products|item|items)\b", lower):
        now = datetime.now(timezone.utc)
        products = db.query(Product).options(
            joinedload(Product.inventory),
            joinedload(Product.pricing),
            joinedload(Product.business),
        ).filter(Product.approved == True, Product.status == "active").all()
        available = [p for p in products if _is_perishable_available(p, now)]

        if intent == "product_followup" and memory.get("search_results"):
            candidates = [
                db.query(Product).options(joinedload(Product.inventory), joinedload(Product.pricing))
                .filter(Product.product_code == pid).first()
                for pid in memory["search_results"]
            ]
            candidates = [p for p in candidates if p and _is_perishable_available(p, now)]
        else:
            candidates = available

        if intent == "product_followup" and candidates:
            selected = candidates[0]
            selected_id = memory.get("selected_product_id")
            if selected_id:
                found = next((p for p in candidates if p.product_code == selected_id), None)
                if found:
                    selected = found
            if re.search(r"\b(location|where|available in|available near)\b", lower):
                reply = f"{selected.title_en} is available at {selected.locality}, Ranchi, Jharkhand."
                memory["selected_product_id"] = selected.product_code
                memory["messages"].append({"role": "assistant", "text": reply, "at": time.time()})
                return ChatResponseOut(intent="product_details", reply=reply, products=[_chat_product(selected)], session_id=session_id)
            if re.search(r"\b(stock|inventory|left|quantity|how many)\b", lower):
                reply = f"{selected.title_en} has {selected.inventory.available_quantity if selected.inventory else 0} unit(s) currently available."
                memory["selected_product_id"] = selected.product_code
                memory["messages"].append({"role": "assistant", "text": reply, "at": time.time()})
                return ChatResponseOut(intent="product_details", reply=reply, products=[_chat_product(selected)], session_id=session_id)
            if re.search(r"\b(price|cost|discount)\b", lower):
                price = selected.pricing.selling_price if selected.pricing else 0
                discount = selected.pricing.discount_percent if selected.pricing else 0
                reply = f"{selected.title_en} is priced at ₹{price:.2f}, with {discount}% off the MRP."
                memory["selected_product_id"] = selected.product_code
                memory["messages"].append({"role": "assistant", "text": reply, "at": time.time()})
                return ChatResponseOut(intent="product_details", reply=reply, products=[_chat_product(selected)], session_id=session_id)

        # Build a database-backed search. Include category, locality and price constraints.
        stopwords = {
            "find", "show", "search", "for", "me", "please", "i", "want", "need", "get",
            "looking", "can", "you", "do", "have", "available", "product", "products",
            "item", "items", "buy", "wholesale", "fresh", "near", "in", "at", "of",
        }
        terms = [term for term in re.findall(r"[a-zA-Z]+", lower) if len(term) >= 3 and term not in stopwords]

        locality_terms = ["Kanke Road", "Bariatu", "Lalpur", "Kokar", "Doranda", "Harmu", "Hinoo", "Morabadi", "Ratu Road", "Kantatoli", "Argora", "Kadru", "Main Road"]
        matched_locality = next((locality for locality in locality_terms if locality.lower() in lower), None)
        if matched_locality:
            candidates = [p for p in candidates if p.locality.lower() == matched_locality.lower()]

        category_keywords = {
            "vegetable": "Fresh Vegetables & Fruits",
            "fruit": "Fresh Vegetables & Fruits",
            "rice": "Grocery, Grains & Staples",
            "grocery": "Grocery, Grains & Staples",
            "fashion": "Fashion, Apparel & Garments",
            "jeans": "Fashion, Apparel & Garments",
            "dairy": "Bakery, Sweets & Dairy",
            "bread": "Bakery, Sweets & Dairy",
            "furniture": "Furniture, Furnishings & Mattresses",
            "electronics": "Electronics, Appliances & Lighting",
        }
        category_filter = next((category for keyword, category in category_keywords.items() if keyword in lower), None)
        if category_filter:
            candidates = [p for p in candidates if category_filter.lower() in p.category.lower()]

        price_match = re.search(r"(?:under|below|less than)\s*₹?\s*(\d+(?:\.\d+)?)", lower)
        if price_match:
            ceiling = float(price_match.group(1))
            candidates = [p for p in candidates if p.pricing and p.pricing.selling_price <= ceiling]

        if terms:
            def relevance(product: Product) -> int:
                haystack = " ".join([product.title_en, product.title_hi, product.category, product.locality, product.description]).lower()
                return sum(3 if term in haystack else 0 for term in terms)
            candidates = [p for p in candidates if relevance(p) > 0]
            candidates.sort(key=relevance, reverse=True)

        if "cheapest" in lower or "lowest" in lower:
            candidates.sort(key=lambda p: p.pricing.selling_price if p.pricing else float("inf"))

        matches = candidates[:6]
        if matches:
            memory["search_results"] = [p.product_code for p in matches]
            memory["current_query"] = query
            memory["selected_product_id"] = matches[0].product_code
            if "cheapest" in lower or "lowest" in lower:
                selected = matches[0]
                reply = f"The cheapest match is {selected.title_en} at ₹{selected.pricing.selling_price:.2f}, available in {selected.locality}."
            else:
                reply = f"I found {len(matches)} currently available match(es). Select a product below for details."
        else:
            memory["search_results"] = []
            memory["selected_product_id"] = None
            reply = "I couldn’t find a currently available product matching those details. Try a product name, category, or locality."
        memory["messages"].append({"role": "assistant", "text": reply, "at": time.time()})
        return ChatResponseOut(
            intent="product_search",
            reply=reply,
            products=[_chat_product(p) for p in matches],
            session_id=session_id,
        )
    else:
        reply = "I’m not sure I understood that. Could you rephrase it—for example, ask for a product, your cart, an order, or an invoice?"

    memory["messages"].append({"role": "assistant", "text": reply, "at": time.time()})
    return ChatResponseOut(intent=intent, reply=reply, products=[], session_id=session_id)


@router.post("/price", response_model=AIPriceResponse)
def get_smart_price(payload: AIPriceRequest):
    return compute_ai_price(payload)


@router.get("/matches/{product_id}", response_model=ProductMatchesResponse)
def get_product_buyer_matches(
    product_id: str,
    limit: int = Query(default=6, ge=1, le=20),
    db: Session = Depends(get_db),
):
    product = (
        db.query(Product)
        .options(joinedload(Product.inventory), joinedload(Product.pricing))
        .filter(Product.product_code == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    matches = compute_and_store_matches_for_product(db, product, limit=limit)
    return ProductMatchesResponse(
        product_id=product.product_code,
        product_title=product.title_en,
        matches=matches,
    )


@router.get("/recommendations")
def get_buyer_recommendations(
    locality: str = Query(default="Lalpur"),
    category: str = Query(default="All Local Deals"),
    limit: int = Query(default=6, ge=1, le=12),
    current_user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Ranks active marketplace listings for a buyer using M = 0.40C + 0.30L + 0.20Q + 0.10P."""
    from ai_engine.buyer_matching import score_category, score_location, score_price

    buyer_loc = (
        current_user.locality
        if current_user and current_user.locality and current_user.locality != "All Ranchi"
        else locality
    )
    products = (
        db.query(Product)
        .options(
            joinedload(Product.inventory),
            joinedload(Product.pricing),
            joinedload(Product.business),
            joinedload(Product.seller_user),
        )
        .filter(Product.approved == True, Product.status == "active")  # noqa: E712
        .all()
    )

    preferred_cats = (
        [category]
        if category and category != "All Local Deals"
        else ["Fresh Vegetables & Fruits", "Grocery, Grains & Staples", "Bakery, Sweets & Dairy"]
    )

    scored: List[Dict[str, Any]] = []
    for p in products:
        expires = p.expires_at
        if expires is not None and expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if p.status == "expired" or (expires is not None and expires <= datetime.now(timezone.utc)):
            continue
        if not p.inventory or p.inventory.available_quantity <= 0:
            continue
        c = score_category(p.category, preferred_cats)
        l = score_location(p.locality, buyer_loc)
        q = 90.0 if p.inventory.available_quantity >= 2 else 75.0
        pr = score_price(p.pricing.selling_price, 1500.0, p.pricing.discount_percent)
        total = round(0.40 * c + 0.30 * l + 0.20 * q + 0.10 * pr, 2)
        scored.append(
            {
                "product": serialize_product(p).model_dump(),
                "matchScore": total,
                "reason": f"{int(l)}% locality proximity ({p.locality}) • {p.pricing.discount_percent}% off MRP",
            }
        )

    scored.sort(key=lambda x: x["matchScore"], reverse=True)
    return {
        "formula": "M = 0.40C + 0.30L + 0.20Q + 0.10P",
        "buyerLocality": buyer_loc,
        "recommendations": scored[:limit],
    }

