import { ConditionGrade, InventoryAge, Language, ThemeId, UnitMode, UnitType } from '../utils/pricingAndRules';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = rawApiUrl ? `${rawApiUrl}/api` : '/api';

const TOKEN_KEY = 'resellx_jwt_token_v1';
const SESSION_KEY = 'resellx_ranchi_session_v1';
const PREFS_KEY = 'resellx_ranchi_prefs_v1';

export type UserRole = 'buyer' | 'seller' | 'admin';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';
export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Pickup'
  | 'Completed'
  | 'Cancelled';

export interface AppPreferences {
  lang: Language;
  darkMode: boolean;
  theme: ThemeId;
}

export interface UserSession {
  id: number;
  user_code: string;
  role: UserRole;
  identifier: string;
  name: string;
  full_name: string;
  email: string;
  phone: string;
  locality: string;
  pickupAddress: string;
  is_active: boolean;
  sellerId?: string;
  ownerName?: string;
  shopName?: string;
  primaryCategory?: string;
  licenseNumber?: string;
  businessDescription?: string;
  verificationStatus?: VerificationStatus;
  loggedInAt: number;
}

export interface BackendProduct {
  id: string;
  dbId: number;
  titleEn: string;
  titleHi: string;
  description: string;
  category: string;
  locality: string;
  sellingPrice: number;
  mrp: number;
  purchaseCost: number;
  minFloor: number;
  maxCeiling: number;
  discountPercent: number;
  imageUrl: string;
  backupImageUrl: string;
  unitMode: UnitMode;
  unitType: UnitType;
  unitQuantity: number;
  stockCount: number;
  soldCount: number;
  inventoryAge: InventoryAge;
  conditionGrade: ConditionGrade;
  productAgeNote?: string | null;
  isFood: boolean;
  expiryDate?: string | null;
  bestBeforeDate?: string | null;
  storageRequirements?: string | null;
  fulfillmentTypes: ('Self-Pickup' | 'Local Delivery')[];
  sellerId: string;
  sellerBusinessId?: number | null;
  sellerName: string;
  sellerLocalityAddress: string;
  sellerPhone: string;
  sellerVerified: boolean;
  status: string;
  approved: boolean;
  moderationReason?: string | null;
  listedAt: number;
  isIndividualSeller?: boolean;
  publishedAt?: string | null;
  expiresAt?: string | null;
}

export interface BackendSellerProfile {
  id: string;
  dbId: number;
  name: string;
  shopName: string;
  businessType: string;
  locality: string;
  pickupAddress: string;
  phone: string;
  whatsapp: string;
  licenseNumber: string;
  description: string;
  verificationStatus: VerificationStatus;
  averageRating: number;
  reviewCount: number;
}

export interface CartItemView {
  id: number;
  productId: string;
  quantity: number;
  product: BackendProduct;
}

export interface CartState {
  items: CartItemView[];
  subtotal: number;
  totalItems: number;
}

export interface OrderItemView {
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

export interface BackendOrder {
  id: string;
  dbId: number;
  sellerId: string;
  sellerName: string;
  items: OrderItemView[];
  fulfillmentMode: 'Self-Pickup' | 'Local Delivery';
  paymentMethod: string;
  paymentStatus: string;
  paymentNote: string;
  deliveryFee: number;
  subtotal: number;
  totalAmount: number;
  buyerName: string;
  buyerPhone: string;
  deliveryLocality: string;
  deliveryAddress: string;
  status: OrderStatus;
  placedAt: number;
  completedAt?: number | null;
  cancelledAt?: number | null;
  cancelReason?: string | null;
  cancelReview?: string | null;
  invoiceNumber?: string | null;
  invoiceDate?: string | null;
  discount?: number;
  tax?: number;
}

export interface NewProductPayload {
  titleEn: string;
  titleHi?: string;
  description?: string;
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
  productAgeNote?: string;
  expiryDate?: string | null;
  bestBeforeDate?: string | null;
  storageRequirements?: string;
  fulfillmentTypes?: ('Self-Pickup' | 'Local Delivery')[];
  isIndividualSeller?: boolean;
  sellerName?: string;
  sellerPhone?: string;
  sellerLocalityAddress?: string;
  publish?: boolean;
}

export interface AIPriceResponse {
  suggested_price: number;
  recommended_discount_percent: number;
  original_price: number;
  min_price: number;
  max_ceiling: number;
  profit_amount: number;
  profit_margin_percent: number;
  explanation_en: string;
  explanation_hi: string;
  factors: Record<string, unknown>;
  engine_type: string;
}

export interface BuyerMatchItem {
  buyer_profile_label: string;
  buyer_type: string;
  buyer_locality: string;
  buyer_user_id?: number | null;
  category_score: number;
  location_score: number;
  quantity_score: number;
  price_score: number;
  total_score: number;
  reasons: string[];
  is_demo_profile: boolean;
}

export interface ProductMatchesResponse {
  product_id: string;
  product_title: string;
  formula: string;
  matches: BuyerMatchItem[];
}

export interface SellerDashboardMetrics {
  totalListings: number;
  activeListings: number;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  availableInventory: number;
  soldInventory: number;
  verificationStatus: VerificationStatus;
}

export interface AdminDashboardMetrics {
  totalUsers: number;
  verifiedSellers: number;
  pendingSellers: number;
  totalProducts: number;
  activeListings: number;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  totalTransactionValue: number;
}

export interface AdminUserRecord {
  id: number;
  userCode: string;
  role: UserRole;
  fullName: string;
  email: string;
  mobile: string | null;
  locality: string;
  isActive: boolean;
  shopName: string | null;
  verificationStatus: VerificationStatus | null;
  createdAt: string;
}

export interface AdminAnalyticsData {
  categoryDistribution: { category: string; count: number }[];
  localityDistribution: { locality: string; count: number }[];
  inventoryRecovery: {
    totalUnitsListed: number;
    totalUnitsRecovered: number;
    recoveryRatePercent: number;
    estimatedBuyerSavingsInr: number;
  };
}

export interface ReviewItem {
  id: number;
  sellerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as UserSession) : null;
  } catch {
    return null;
  }
}

export function saveAuthStorage(token: string, session: UserSession) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export function clearAuthStorage() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getStoredPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { lang: 'en', darkMode: false, theme: 'mint' };
    const prefs = JSON.parse(raw) as AppPreferences;
    return { ...prefs, theme: 'mint' };
  } catch {
    return { lang: 'en', darkMode: false, theme: 'mango' };
  }
}

export function saveStoredPreferences(prefs: Partial<AppPreferences>): AppPreferences {
  const updated = { ...getStoredPreferences(), ...prefs };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    if (token) {
      clearAuthStorage();
      if (unauthorizedHandler) unauthorizedHandler();
    }
  }

  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      if (contentType.includes('application/json')) {
        const errData = await res.json();
        if (typeof errData?.detail === 'string') {
          message = errData.detail;
        } else if (Array.isArray(errData?.detail) && errData.detail[0]?.msg) {
          message = errData.detail[0].msg;
        }
      }
    } catch {
      // keep fallback message
    }
    if ((res.status === 404 || res.status === 405) && message === `Request failed (${res.status})`) {
      message =
        'Backend API not found (404). On Vercel, set Root Directory to "." (repository root) or configure VITE_API_URL to your live backend.';
    }
    throw new Error(message);
  }

  if (!contentType.includes('application/json')) {
    throw new Error(
      'Unexpected non-JSON response from API. Ensure Vercel Root Directory is "." or VITE_API_URL points to your live backend.'
    );
  }

  return (await res.json()) as T;
}

export const backendApi = {
  // Auth
  async registerBuyer(params: {
    fullName: string;
    mobile: string;
    email: string;
    locality: string;
    password: string;
  }) {
    const res = await request<{ ok: boolean; access_token: string; session: UserSession }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          role: 'buyer',
          full_name: params.fullName,
          mobile: params.mobile,
          email: params.email,
          locality: params.locality,
          password: params.password,
        }),
      }
    );
    saveAuthStorage(res.access_token, res.session);
    return res.session;
  },

  async registerSeller(params: {
    ownerName: string;
    shopName: string;
    primaryCategory: string;
    locality: string;
    pickupAddress: string;
    licenseNumber?: string;
    businessDescription?: string;
    mobile: string;
    email: string;
    password: string;
  }) {
    const res = await request<{ ok: boolean; access_token: string; session: UserSession }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          role: 'seller',
          full_name: params.ownerName,
          shop_name: params.shopName,
          business_type: params.primaryCategory,
          locality: params.locality,
          pickup_address: params.pickupAddress,
          license_number: params.licenseNumber || 'Not Provided',
          business_description: params.businessDescription || '',
          mobile: params.mobile,
          email: params.email,
          password: params.password,
        }),
      }
    );
    saveAuthStorage(res.access_token, res.session);
    return res.session;
  },

  async login(params: { identifier: string; password: string; role?: UserRole }) {
    const res = await request<{ ok: boolean; access_token: string; session: UserSession }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(params),
      }
    );
    saveAuthStorage(res.access_token, res.session);
    return res.session;
  },

  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    clearAuthStorage();
  },

  async getMe() {
    const session = await request<UserSession>('/auth/me');
    const token = getStoredToken();
    if (token) saveAuthStorage(token, session);
    return session;
  },

  async updateProfile(updates: Record<string, string | undefined>) {
    const session = await request<UserSession>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    const token = getStoredToken();
    if (token) saveAuthStorage(token, session);
    return session;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return request<{ ok: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    });
  },

  async forgotPassword(identifier: string) {
    return request<{
      ok: boolean;
      mode: string;
      message: string;
      dev_reset_token?: string;
    }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  async resetPassword(token: string, newPassword: string) {
    return request<{ ok: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password: newPassword }),
    });
  },

  // Products & Sellers
  async listProducts(params?: {
    q?: string;
    category?: string;
    locality?: string;
    seller?: string;
    min_price?: number;
    max_price?: number;
    min_discount?: number;
    condition?: string;
    fulfillment?: string;
    sort_by?: string;
    include_unavailable?: boolean;
  }) {
    const search = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          search.set(k, String(v));
        }
      });
    }
    const qs = search.toString();
    return request<BackendProduct[]>(`/products${qs ? `?${qs}` : ''}`);
  },

  async getProduct(productId: string) {
    return request<BackendProduct>(`/products/${encodeURIComponent(productId)}`);
  },

  async createProduct(payload: NewProductPayload) {
    return request<BackendProduct>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateProduct(productId: string, payload: Partial<NewProductPayload>) {
    return request<BackendProduct>(`/products/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async updateProductStatus(productId: string, status: 'active' | 'paused') {
    return request<BackendProduct>(`/products/${encodeURIComponent(productId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async deleteProduct(productId: string) {
    return request<{ ok: boolean; deleted: string }>(
      `/products/${encodeURIComponent(productId)}`,
      { method: 'DELETE' }
    );
  },

  async listSellers() {
    return request<BackendSellerProfile[]>('/sellers');
  },

  // Upload
  async uploadImage(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ ok: boolean; filename: string; url: string; relativeUrl: string }>(
      '/uploads/image',
      {
        method: 'POST',
        body: fd,
      }
    );
  },

  // Cart & Wishlist
  async getCart() {
    return request<CartState>('/cart');
  },

  async addToCart(productId: string, quantity = 1) {
    return request<CartState>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
  },

  async updateCartQuantity(productIdOrItemId: string | number, quantity: number) {
    return request<CartState>(`/cart/items/${encodeURIComponent(String(productIdOrItemId))}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
  },

  async clearCart() {
    return request<CartState>('/cart', { method: 'DELETE' });
  },

  async getWishlist() {
    return request<string[]>('/wishlist');
  },

  async toggleWishlist(productId: string) {
    return request<string[]>(`/wishlist/${encodeURIComponent(productId)}`, {
      method: 'POST',
    });
  },

  // Orders
  async placeOrder(payload: {
    fulfillmentMode: 'Self-Pickup' | 'Local Delivery';
    paymentMethod?: 'Cash on Pickup' | 'Simulated Checkout';
    buyerName: string;
    buyerPhone: string;
    deliveryLocality: string;
    deliveryAddress: string;
  }) {
    return request<BackendOrder[]>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMyOrders() {
    return request<BackendOrder[]>('/orders/my');
  },

  async cancelOrder(orderId: string, reason: string, reviewText: string) {
    return request<BackendOrder>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason, reviewText }),
    });
  },

  // Seller
  async getSellerDashboard() {
    return request<SellerDashboardMetrics>('/seller/dashboard');
  },

  async getSellerProducts() {
    return request<BackendProduct[]>('/seller/products');
  },

  async getSellerOrders() {
    return request<BackendOrder[]>('/seller/orders');
  },

  async updateSellerOrderStatus(orderId: string, status: OrderStatus) {
    return request<BackendOrder>(`/seller/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  // AI
  async calculateSmartPrice(payload: {
    original_price: number;
    min_price: number;
    max_ceiling?: number;
    purchase_cost?: number;
    category: string;
    stock_age: string;
    condition: string;
    demand_level?: string;
    expiry_date?: string | null;
  }) {
    return request<AIPriceResponse>('/ai/price', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getProductMatches(productId: string) {
    return request<ProductMatchesResponse>(`/ai/matches/${encodeURIComponent(productId)}`);
  },

  async getBuyerRecommendations(locality: string, category: string) {
    const qs = new URLSearchParams({ locality, category }).toString();
    return request<{
      formula: string;
      buyerLocality: string;
      recommendations: { product: BackendProduct; matchScore: number; reason: string }[];
    }>(`/ai/recommendations?${qs}`);
  },

  // Admin
  async getAdminDashboard() {
    return request<AdminDashboardMetrics>('/admin/dashboard');
  },

  async getAdminUsers(q?: string, role?: string) {
    const search = new URLSearchParams();
    if (q) search.set('q', q);
    if (role) search.set('role', role);
    const qs = search.toString();
    return request<AdminUserRecord[]>(`/admin/users${qs ? `?${qs}` : ''}`);
  },

  async updateAdminUserStatus(userId: number, isActive: boolean) {
    return request<{ ok: boolean; userId: number; isActive: boolean }>(
      `/admin/users/${userId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ is_active: isActive }),
      }
    );
  },

  async getAdminSellers() {
    return request<BackendSellerProfile[]>('/admin/sellers');
  },

  async verifySeller(sellerId: string, verificationStatus: VerificationStatus, notes?: string) {
    return request<BackendSellerProfile>(
      `/admin/sellers/${encodeURIComponent(sellerId)}/verification`,
      {
        method: 'PATCH',
        body: JSON.stringify({ verification_status: verificationStatus, notes }),
      }
    );
  },

  async getAdminProducts() {
    return request<BackendProduct[]>('/admin/products');
  },

  async moderateProduct(
    productId: string,
    action: 'approve' | 'pause' | 'reject' | 'remove',
    reason?: string
  ) {
    return request<BackendProduct>(
      `/admin/products/${encodeURIComponent(productId)}/moderation`,
      {
        method: 'PATCH',
        body: JSON.stringify({ action, reason }),
      }
    );
  },

  async getAdminOrders(q?: string, status?: string) {
    const search = new URLSearchParams();
    if (q) search.set('q', q);
    if (status) search.set('status', status);
    const qs = search.toString();
    return request<BackendOrder[]>(`/admin/orders${qs ? `?${qs}` : ''}`);
  },

  async updateAdminOrderStatus(orderId: string, status: OrderStatus) {
    return request<BackendOrder>(
      `/admin/orders/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`,
      { method: 'PATCH' }
    );
  },

  async getAdminAnalytics() {
    return request<AdminAnalyticsData>('/admin/analytics');
  },

  // Reviews & Tools
  async getSellerReviews(sellerId: string) {
    return request<ReviewItem[]>(`/reviews/${encodeURIComponent(sellerId)}`);
  },

  async createReview(payload: {
    seller_id: string;
    order_id?: string;
    rating: number;
    comment: string;
  }) {
    return request<ReviewItem>('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async applyFreshnessWatchdog() {
    return request<BackendProduct[]>('/tools/freshness-watchdog', { method: 'POST' });
  },

  async chat(message: string, sessionId?: string) {
    return request<{ reply: string; mode: 'rule_based' | 'ai'; products: Array<{
      id: string;
      title: string;
      category: string;
      locality: string;
      sellingPrice: number;
      stockCount: number;
      discountPercent: number;
    }>; intent: string; session_id?: string; action?: string }>('/ai/chat/message', {
      method: 'POST',
      body: JSON.stringify({ message, session_id: sessionId }),
    });
  },

  async relistProduct(productId: string) {
    return request<BackendProduct>(`/seller/products/${encodeURIComponent(productId)}/relist`, {
      method: 'POST',
    });
  },

  async downloadInvoice(orderId: string) {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/invoice.pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Unable to download invoice.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ReSellX-Invoice-${orderId}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  },
};

