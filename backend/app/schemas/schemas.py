from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field, EmailStr


UserRole = Literal["buyer", "seller", "admin"]
OrderStatus = Literal[
    "Pending",
    "Confirmed",
    "Processing",
    "Ready for Pickup",
    "Completed",
    "Cancelled",
]
VerificationStatus = Literal["pending", "verified", "rejected"]
ModerationAction = Literal["approve", "pause", "reject", "remove"]


# ---------------------------------------------------------------------------
# Auth & User Schemas
# ---------------------------------------------------------------------------
class RegisterRequest(BaseModel):
    role: Literal["buyer", "seller"] = "buyer"
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    mobile: str = Field(..., min_length=10, max_length=20)
    password: str = Field(..., min_length=6, max_length=128)
    locality: str = Field(default="Kanke Road", max_length=100)
    address: str = Field(default="", max_length=500)
    # Seller-specific onboarding fields
    shop_name: Optional[str] = Field(default=None, max_length=200)
    business_type: Optional[str] = Field(default=None, max_length=120)
    pickup_address: Optional[str] = Field(default=None, max_length=500)
    license_number: Optional[str] = Field(default="Not Provided", max_length=120)
    business_description: Optional[str] = Field(default="", max_length=1000)


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)
    role: Optional[UserRole] = None


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    mobile: Optional[str] = Field(default=None, min_length=10, max_length=20)
    locality: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=500)
    shop_name: Optional[str] = Field(default=None, max_length=200)
    business_type: Optional[str] = Field(default=None, max_length=120)
    pickup_address: Optional[str] = Field(default=None, max_length=500)
    license_number: Optional[str] = Field(default=None, max_length=120)
    business_description: Optional[str] = Field(default=None, max_length=1000)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=128)


class ForgotPasswordRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=255)


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=6, max_length=128)


class UserSessionOut(BaseModel):
    id: int
    user_code: str
    role: UserRole
    identifier: str
    name: str
    full_name: str
    email: str
    phone: str
    locality: str
    pickupAddress: str = ""
    is_active: bool = True
    sellerId: Optional[str] = None
    ownerName: Optional[str] = None
    shopName: Optional[str] = None
    primaryCategory: Optional[str] = None
    licenseNumber: Optional[str] = None
    businessDescription: Optional[str] = None
    verificationStatus: Optional[VerificationStatus] = None
    loggedInAt: int


class AuthResponseOut(BaseModel):
    ok: bool = True
    access_token: str
    token_type: str = "bearer"
    session: UserSessionOut


# ---------------------------------------------------------------------------
# Product & Inventory Schemas
# ---------------------------------------------------------------------------
class ProductCreateRequest(BaseModel):
    titleEn: str = Field(..., min_length=2, max_length=255)
    titleHi: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default="", max_length=2000)
    category: str = Field(..., min_length=2, max_length=120)
    locality: str = Field(..., min_length=2, max_length=100)
    sellingPrice: float = Field(..., gt=0)
    mrp: float = Field(..., gt=0)
    purchaseCost: Optional[float] = Field(default=None, ge=0)
    minFloor: Optional[float] = Field(default=None, ge=0)
    maxCeiling: Optional[float] = Field(default=None, ge=0)
    imageUrl: Optional[str] = ""
    unitMode: str = Field(default="lot_pieces")
    unitType: str = Field(default="Pieces")
    unitQuantity: int = Field(default=1, ge=1)
    stockCount: int = Field(default=1, ge=0)
    inventoryAge: str = Field(default="0-6h")
    conditionGrade: str = Field(default="A+")
    productAgeNote: Optional[str] = Field(default=None, max_length=120)
    expiryDate: Optional[date] = None
    bestBeforeDate: Optional[date] = None
    storageRequirements: Optional[str] = Field(default=None, max_length=255)
    fulfillmentTypes: List[str] = Field(default_factory=lambda: ["Self-Pickup", "Local Delivery"])
    isIndividualSeller: bool = False
    sellerName: Optional[str] = None
    sellerPhone: Optional[str] = None
    sellerLocalityAddress: Optional[str] = None
    publish: bool = True


class ProductUpdateRequest(BaseModel):
    titleEn: Optional[str] = Field(default=None, min_length=2, max_length=255)
    titleHi: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, max_length=120)
    locality: Optional[str] = Field(default=None, max_length=100)
    sellingPrice: Optional[float] = Field(default=None, gt=0)
    mrp: Optional[float] = Field(default=None, gt=0)
    purchaseCost: Optional[float] = Field(default=None, ge=0)
    minFloor: Optional[float] = Field(default=None, ge=0)
    maxCeiling: Optional[float] = Field(default=None, ge=0)
    imageUrl: Optional[str] = None
    unitMode: Optional[str] = None
    unitType: Optional[str] = None
    unitQuantity: Optional[int] = Field(default=None, ge=1)
    stockCount: Optional[int] = Field(default=None, ge=0)
    inventoryAge: Optional[str] = None
    conditionGrade: Optional[str] = None
    productAgeNote: Optional[str] = Field(default=None, max_length=120)
    expiryDate: Optional[date] = None
    bestBeforeDate: Optional[date] = None
    storageRequirements: Optional[str] = Field(default=None, max_length=255)
    fulfillmentTypes: Optional[List[str]] = None


class ProductStatusPatch(BaseModel):
    status: Literal["active", "paused"]


class ProductOut(BaseModel):
    id: str
    dbId: int
    titleEn: str
    titleHi: str
    description: str
    category: str
    locality: str
    sellingPrice: float
    mrp: float
    purchaseCost: float
    minFloor: float
    maxCeiling: float
    discountPercent: int
    imageUrl: str
    backupImageUrl: str
    unitMode: str
    unitType: str
    unitQuantity: int
    stockCount: int
    soldCount: int = 0
    inventoryAge: str
    conditionGrade: str
    productAgeNote: Optional[str] = None
    isFood: bool = False
    expiryDate: Optional[date] = None
    bestBeforeDate: Optional[date] = None
    storageRequirements: Optional[str] = None
    fulfillmentTypes: List[str]
    sellerId: str
    sellerBusinessId: Optional[int] = None
    sellerName: str
    sellerLocalityAddress: str
    sellerPhone: str
    sellerVerified: bool = True
    status: str
    approved: bool
    moderationReason: Optional[str] = None
    listedAt: int
    isIndividualSeller: bool = False
    publishedAt: Optional[datetime] = None
    expiresAt: Optional[datetime] = None


class SellerProfileOut(BaseModel):
    id: str
    dbId: int
    name: str
    shopName: str
    businessType: str
    locality: str
    pickupAddress: str
    phone: str
    whatsapp: str
    licenseNumber: str
    description: str
    verificationStatus: VerificationStatus
    averageRating: float = 0.0
    reviewCount: int = 0


# ---------------------------------------------------------------------------
# AI Pricing & Matching Schemas
# ---------------------------------------------------------------------------
class AIPriceRequest(BaseModel):
    original_price: float = Field(..., gt=0)
    min_price: float = Field(..., ge=0)
    max_ceiling: Optional[float] = Field(default=None, ge=0)
    purchase_cost: float = Field(default=0.0, ge=0)
    category: str = Field(default="Fresh Vegetables & Fruits")
    stock_age: str = Field(default="0-6h")
    condition: str = Field(default="A+")
    demand_level: str = Field(default="medium")
    expiry_date: Optional[date] = None


class AIPriceResponse(BaseModel):
    suggested_price: int
    recommended_discount_percent: int
    original_price: float
    min_price: float
    max_ceiling: float
    profit_amount: int
    profit_margin_percent: int
    explanation_en: str
    explanation_hi: str
    factors: Dict[str, Any]
    engine_type: str = "rule_based"


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    session_id: Optional[str] = Field(default=None, max_length=100)


class ChatProductOut(BaseModel):
    id: str
    title: str
    category: str
    locality: str
    sellingPrice: float
    stockCount: int
    discountPercent: int


class ChatResponseOut(BaseModel):
    reply: str
    intent: str = "general"
    mode: Literal["rule_based", "ai"] = "rule_based"
    products: List[ChatProductOut] = Field(default_factory=list)
    session_id: Optional[str] = None
    action: Optional[Literal["cart_added", "cart_not_added", "none"]] = "none"


class MatchResultOut(BaseModel):
    buyer_profile_label: str
    buyer_type: str
    buyer_locality: str
    buyer_user_id: Optional[int] = None
    category_score: float
    location_score: float
    quantity_score: float
    price_score: float
    total_score: float
    reasons: List[str]
    is_demo_profile: bool


class ProductMatchesResponse(BaseModel):
    product_id: str
    product_title: str
    formula: str = "M = 0.40C + 0.30L + 0.20Q + 0.10P"
    matches: List[MatchResultOut]


# ---------------------------------------------------------------------------
# Cart & Order Schemas
# ---------------------------------------------------------------------------
class CartAddItemRequest(BaseModel):
    productId: str
    quantity: int = Field(default=1, ge=1)


class CartUpdateItemRequest(BaseModel):
    quantity: int = Field(..., ge=0)


class CartItemOut(BaseModel):
    id: int
    productId: str
    quantity: int
    product: ProductOut


class CartOut(BaseModel):
    items: List[CartItemOut]
    subtotal: float
    totalItems: int


class OrderCreateRequest(BaseModel):
    fulfillmentMode: Literal["Self-Pickup", "Local Delivery"] = "Self-Pickup"
    paymentMethod: Literal["Cash on Pickup", "Simulated Checkout"] = "Cash on Pickup"
    buyerName: str = Field(..., min_length=2, max_length=150)
    buyerPhone: str = Field(..., min_length=8, max_length=30)
    deliveryLocality: str = Field(default="Lalpur", max_length=100)
    deliveryAddress: str = Field(default="", max_length=500)


class OrderCancelRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=300)
    reviewText: str = Field(..., min_length=15, max_length=1000)


class OrderStatusUpdateRequest(BaseModel):
    status: OrderStatus


class OrderItemOut(BaseModel):
    productId: str
    titleEn: str
    titleHi: str
    imageUrl: str
    locality: str
    unitPrice: float
    mrp: float
    quantity: int
    unitType: str
    unitQuantity: int
    sellerId: str
    sellerName: str
    sellerLocalityAddress: str
    sellerPhone: str


class OrderOut(BaseModel):
    id: str
    dbId: int
    sellerId: str
    sellerName: str
    items: List[OrderItemOut]
    fulfillmentMode: str
    paymentMethod: str
    paymentStatus: str = "Pending"
    invoiceNumber: Optional[str] = None
    invoiceDate: Optional[datetime] = None
    discount: float = 0.0
    tax: float = 0.0
    paymentNote: str = "MVP simulated/cash-on-pickup order (no real payment processed)"
    deliveryFee: float
    subtotal: float
    totalAmount: float
    buyerName: str
    buyerPhone: str
    deliveryLocality: str
    deliveryAddress: str
    status: OrderStatus
    placedAt: int
    completedAt: Optional[int] = None
    cancelledAt: Optional[int] = None
    cancelReason: Optional[str] = None
    cancelReview: Optional[str] = None


# ---------------------------------------------------------------------------
# Reviews, Seller & Admin Schemas
# ---------------------------------------------------------------------------
class ReviewCreateRequest(BaseModel):
    seller_id: str
    order_id: Optional[str] = None
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(default="", max_length=1000)


class ReviewOut(BaseModel):
    id: int
    sellerId: str
    buyerName: str
    rating: int
    comment: str
    createdAt: datetime


class AdminUserStatusPatch(BaseModel):
    is_active: bool


class AdminSellerVerificationPatch(BaseModel):
    verification_status: VerificationStatus
    notes: Optional[str] = Field(default=None, max_length=500)


class AdminProductModerationPatch(BaseModel):
    action: ModerationAction
    reason: Optional[str] = Field(default=None, max_length=500)

