import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeNumericInput,
  calculateDiscountPercent,
  calculateAIRecommendedPrice,
  isWithinCancellationWindow,
  validateCancellationInput,
  FOUR_HOURS_MS,
} from './pricingAndRules';
import {
  RANCHI_LOCALITIES,
  INITIAL_PRODUCTS,
  PRODUCT_CATEGORIES,
  getCategoryFallbackImage,
  CATEGORY_FALLBACK_IMAGES,
} from './ranchiData';
import { api, authApi, DEFAULT_ADMIN_CREDENTIALS, deriveStableSellerId } from '../services/api';

// Minimal in-memory localStorage mock for Node unit test environment
const memoryStore = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (key: string) => memoryStore.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStore.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStore.delete(key);
  },
  clear: () => {
    memoryStore.clear();
  },
  key: (index: number) => Array.from(memoryStore.keys())[index] ?? null,
  get length() {
    return memoryStore.size;
  },
};

test('sanitizeNumericInput strips leading zeros and non-numeric characters', () => {
  assert.equal(sanitizeNumericInput('0600'), '600');
  assert.equal(sanitizeNumericInput('00045'), '45');
  assert.equal(sanitizeNumericInput('0'), '0');
  assert.equal(sanitizeNumericInput('abc'), '');
});

test('calculateDiscountPercent computes accurate percentage off MRP', () => {
  assert.equal(calculateDiscountPercent(235, 320), 27);
  assert.equal(calculateDiscountPercent(155, 220), 30);
  assert.equal(calculateDiscountPercent(500, 500), 0);
});

test('calculateAIRecommendedPrice returns margin-safe price strictly between Floor and Ceiling', () => {
  const result = calculateAIRecommendedPrice({
    purchaseCost: 600,
    mrp: 1200,
    minFloor: 700,
    maxCeiling: 1000,
    age: '12-20h',
    grade: 'A+',
  });
  assert.equal(result.recommendedPrice >= 700, true);
  assert.equal(result.recommendedPrice <= 1000, true);
  assert.equal(result.profitAmount, result.recommendedPrice - 600);
});

test('isWithinCancellationWindow enforces strict 4-hour window', () => {
  const now = 1733800000000;
  assert.equal(isWithinCancellationWindow(now - 1000 * 60 * 60, now), true); // 1 hr ago
  assert.equal(isWithinCancellationWindow(now - FOUR_HOURS_MS, now), true); // exact 4 hrs
  assert.equal(isWithinCancellationWindow(now - FOUR_HOURS_MS - 1000, now), false); // > 4 hrs
});

test('validateCancellationInput requires reason and 15-1000 character review', () => {
  assert.equal(validateCancellationInput('', 'Valid long review text here').valid, false);
  assert.equal(validateCancellationInput('Ordered by mistake', 'Too short').valid, false);
  assert.equal(
    validateCancellationInput('Ordered by mistake', 'I ordered the wrong quantity for our Bariatu home.').valid,
    true
  );
  assert.equal(
    validateCancellationInput('Ordered by mistake', 'a'.repeat(1001)).valid,
    false
  );
});

test('Ranchi data includes all 47 Ranchi localities, 10+1 categories, and 24+ products', () => {
  assert.equal(RANCHI_LOCALITIES.length, 47);
  assert.equal(PRODUCT_CATEGORIES.length, 11);
  assert.equal(INITIAL_PRODUCTS.length >= 24, true);
});

test('getCategoryFallbackImage returns category-matched clothing/denim photo for Fashion & Jeans (never vegetables)', () => {
  const vegUrl = CATEGORY_FALLBACK_IMAGES['Fresh Vegetables & Fruits'];
  const fashionUrl = getCategoryFallbackImage('Fashion, Apparel & Garments', 'Blue Denim Jeans');
  const electronicsUrl = getCategoryFallbackImage('Electronics, Appliances & Lighting', 'LED Lamp');
  const furnitureUrl = getCategoryFallbackImage('Furniture, Hostel & Study Gear', 'Study Desk');

  assert.notEqual(fashionUrl, vegUrl);
  assert.equal(fashionUrl, CATEGORY_FALLBACK_IMAGES['Fashion, Apparel & Garments']);
  assert.notEqual(electronicsUrl, vegUrl);
  assert.notEqual(furnitureUrl, vegUrl);
});

test('authApi validates Buyer Sign Up and Login against localStorage', () => {
  memoryStore.clear();
  const reg = authApi.registerBuyer({
    fullName: 'Aarav Sharma',
    mobile: '9835123456',
    email: 'aarav@ranchi.in',
    locality: 'Bariatu',
    password: 'Secret123',
  });
  assert.equal(reg.ok, true);
  assert.equal(reg.session?.role, 'buyer');

  const badLogin = authApi.loginBuyer({
    identifier: '9835123456',
    password: 'WrongPassword',
  });
  assert.equal(badLogin.ok, false);

  const goodLogin = authApi.loginBuyer({
    identifier: '9835123456',
    password: 'Secret123',
  });
  assert.equal(goodLogin.ok, true);
  assert.equal(goodLogin.session?.name, 'Aarav Sharma');
});

test('deriveStableSellerId assigns deterministic seller_9876543210 ID and persists seller inventory across logout -> buyer login -> seller re-login', () => {
  memoryStore.clear();
  assert.equal(deriveStableSellerId('9123456780', 'prachi@ranchi.in'), 'seller_9123456780');

  // 1. Register Seller "Prachi textiles"
  const reg = api.registerSeller({
    ownerName: 'Prachi Kumari',
    shopName: 'Prachi textiles',
    primaryCategory: 'Fashion, Apparel & Garments',
    locality: 'Upper Bazar',
    pickupAddress: 'Shop 8, Cloth Market, Upper Bazar',
    licenseNumber: 'GST-20PRACHI',
    mobile: '9123456780',
    email: 'prachi.textiles@ranchi.in',
    password: 'PrachiPass#1',
  });
  assert.equal(reg.ok, true);
  assert.equal(reg.session?.id, 'seller_9123456780');
  assert.equal(reg.session?.sellerId, 'seller_9123456780');

  // Starts at 0 products
  assert.equal(api.getProductsBySeller(reg.session?.id).length, 0);

  // 2. Seller adds Jeans without custom photo URL -> gets Fashion/Denim fallback and stable sellerId
  const jeans = api.addProduct({
    titleEn: 'Classic Fit Indigo Denim Jeans',
    category: 'Fashion, Apparel & Garments',
    locality: 'Upper Bazar',
    sellingPrice: 499,
    mrp: 999,
    unitMode: 'lot_pieces',
    unitType: 'Pieces',
    unitQuantity: 1,
    stockCount: 10,
    sellerId: reg.session?.id || 'seller_9123456780',
    sellerName: reg.session?.shopName || 'Prachi textiles',
  });
  assert.equal(jeans.sellerId, 'seller_9123456780');
  assert.equal(jeans.imageUrl, CATEGORY_FALLBACK_IMAGES['Fashion, Apparel & Garments']);
  assert.equal(api.getProductsBySeller('seller_9123456780').length, 1);

  // 3. Logout from Seller, log in as Buyer, verify Jeans is on public storefront
  api.logout();
  api.registerBuyer({
    fullName: 'Vikram Munda',
    mobile: '9835001122',
    email: 'vikram@ranchi.in',
    locality: 'Lalpur',
    password: 'BuyerPass#1',
  });
  assert.equal(
    api.getProducts().some((p) => p.titleEn === 'Classic Fit Indigo Denim Jeans'),
    true
  );

  // 4. Logout from Buyer, log back into Seller ("Prachi textiles") -> Seller ID and Jeans inventory persist!
  api.logout();
  const relogin = api.loginSeller({
    identifier: '9123456780',
    password: 'PrachiPass#1',
  });
  assert.equal(relogin.ok, true);
  assert.equal(relogin.session?.id, 'seller_9123456780');
  assert.equal(relogin.session?.sellerId, 'seller_9123456780');

  const sellerInventoryAfterRelogin = api.getProducts().filter(
    (p) => p.sellerId === relogin.session?.id
  );
  assert.equal(sellerInventoryAfterRelogin.length, 1);
  assert.equal(sellerInventoryAfterRelogin[0].titleEn, 'Classic Fit Indigo Denim Jeans');
});

test('authApi.loginAdmin validates against configurable Admin credentials and updates immediately when config changes', () => {
  memoryStore.clear();
  const defaultLogin = authApi.loginAdmin({
    adminId: DEFAULT_ADMIN_CREDENTIALS.adminId,
    password: DEFAULT_ADMIN_CREDENTIALS.password,
  });
  assert.equal(defaultLogin.ok, true);
  assert.equal(defaultLogin.session?.role, 'admin');

  authApi.setAdminCredentials({
    adminId: 'chief.admin@resellx.in',
    password: 'NewAdminKey#2026',
  });

  const oldLogin = authApi.loginAdmin({
    adminId: DEFAULT_ADMIN_CREDENTIALS.adminId,
    password: DEFAULT_ADMIN_CREDENTIALS.password,
  });
  assert.equal(oldLogin.ok, false);

  const updatedLogin = authApi.loginAdmin({
    adminId: 'chief.admin@resellx.in',
    password: 'NewAdminKey#2026',
  });
  assert.equal(updatedLogin.ok, true);
});
