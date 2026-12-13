import { ConditionGrade, InventoryAge, Language, ThemeId, UnitMode, UnitType } from '../utils/pricingAndRules';
import { ProductItem, SellerProfile } from '../utils/ranchiData';

export interface AppPreferences {
  lang: Language;
  darkMode: boolean;
  theme: ThemeId;
}

export type UserRole = 'buyer' | 'seller' | 'admin';

export interface UserSession {
  id?: string;
  role: UserRole;
  identifier: string;
  name: string;
  locality: string;
  phone: string;
  email?: string;
  sellerId?: string;
  ownerName?: string;
  shopName?: string;
  primaryCategory?: string;
  pickupAddress?: string;
  licenseNumber?: string;
  loggedInAt: number;
}

export interface AuthResponse {
  ok: boolean;
  session?: UserSession;
  errorEn?: string;
  errorHi?: string;
}

export interface AdminCredentialsConfig {
  adminId: string;
  password: string;
  name: string;
}

export interface BuyerAccountRecord {
  id: string;
  role: 'buyer';
  fullName: string;
  mobile: string;
  email: string;
  locality: string;
  password: string;
  createdAt: number;
}

export interface SellerAccountRecord {
  id: string;
  role: 'seller';
  ownerName: string;
  shopName: string;
  primaryCategory: string;
  locality: string;
  pickupAddress: string;
  licenseNumber: string;
  mobile: string;
  email: string;
  password: string;
  createdAt: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  titleEn: string;
  titleHi: string;
  imageUrl: string;
  locality: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
  unitType: UnitType;
  unitQuantity: number;
  sellerId: string;
  sellerName: string;
  sellerLocalityAddress: string;
  sellerPhone: string;
}

export interface OrderRecord {
  id: string;
  sellerId: string;
  sellerName: string;
  items: OrderItem[];
  fulfillmentMode: 'Self-Pickup' | 'Local Delivery';
  deliveryFee: number;
  subtotal: number;
  totalAmount: number;
  buyerName: string;
  buyerPhone: string;
  deliveryLocality: string;
  deliveryAddress: string;
  status: 'Placed' | 'Sold' | 'Cancelled';
  placedAt: number;
  completedAt?: number;
  cancelledAt?: number;
  cancelReason?: string;
  cancelReview?: string;
}

export interface NewProductInput {
  titleEn: string;
  titleHi?: string;
  category: string;
  locality: string;
  sellingPrice: number;
  mrp: number;
  purchaseCost?: number;
  minFloor?: number;
  maxCeiling?: number;
  imageUrl?: string;
  unitMode: UnitMode;
  unitType: UnitType;
  unitQuantity: number;
  stockCount: number;
  inventoryAge?: InventoryAge;
  conditionGrade?: ConditionGrade;
  fulfillmentTypes?: ('Self-Pickup' | 'Local Delivery')[];
  sellerId?: string;
  sellerName?: string;
  sellerLocalityAddress?: string;
  sellerPhone?: string;
  isIndividualSeller?: boolean;
}

export declare const DEFAULT_ADMIN_CREDENTIALS: AdminCredentialsConfig;
export declare function deriveStableSellerId(mobile?: string, email?: string): string;

export interface AuthApiContract {
  getBuyerAccounts(): BuyerAccountRecord[];
  registerBuyer(params: {
    fullName: string;
    mobile: string;
    email: string;
    locality: string;
    password: string;
  }): AuthResponse;
  loginBuyer(params: { identifier: string; password: string }): AuthResponse;
  getSellerAccounts(): SellerAccountRecord[];
  registerSeller(params: {
    ownerName: string;
    shopName: string;
    primaryCategory: string;
    locality: string;
    pickupAddress: string;
    licenseNumber?: string;
    mobile: string;
    email: string;
    password: string;
  }): AuthResponse;
  loginSeller(params: { identifier: string; password: string }): AuthResponse;
  getAdminConfig(): AdminCredentialsConfig;
  setAdminCredentials(params: Partial<AdminCredentialsConfig>): AdminCredentialsConfig;
  loginAdmin(params: { adminId: string; password: string }): AuthResponse;
}

export declare const authApi: AuthApiContract;

export declare const api: AuthApiContract & {
  getPreferences(): AppPreferences;
  savePreferences(prefs: Partial<AppPreferences>): AppPreferences;
  getSession(): UserSession | null;
  updateSessionProfile(updates: Partial<UserSession>): UserSession | null;
  login(params: {
    role: UserRole;
    identifier: string;
    name?: string;
    locality?: string;
    phone?: string;
    sellerId?: string;
  }): UserSession;
  logout(): void;
  getProducts(): ProductItem[];
  getProductsBySeller(sellerId?: string): ProductItem[];
  saveProducts(products: ProductItem[]): ProductItem[];
  addProduct(input: NewProductInput): ProductItem;
  toggleProductApproval(productId: string): ProductItem[];
  deleteProduct(productId: string): ProductItem[];
  getSellers(): SellerProfile[];
  getCart(): CartItem[];
  addToCart(productId: string, qty?: number): CartItem[];
  updateCartQuantity(productId: string, quantity: number): CartItem[];
  clearCart(): CartItem[];
  getWishlist(): string[];
  toggleWishlist(productId: string): string[];
  getOrders(): OrderRecord[];
  getOrdersBySeller(sellerId?: string): OrderRecord[];
  placeOrder(params: {
    items: CartItem[];
    fulfillmentMode: 'Self-Pickup' | 'Local Delivery';
    buyerName: string;
    buyerPhone: string;
    deliveryLocality: string;
    deliveryAddress: string;
  }): OrderRecord | null;
  markOrderSold(orderId: string): OrderRecord[];
  cancelOrder(orderId: string, reason: string, reviewText: string): OrderRecord[];
  applyFreshnessWatchdogDiscount(): ProductItem[];
  resetCatalogToDefaults(): ProductItem[];
};
