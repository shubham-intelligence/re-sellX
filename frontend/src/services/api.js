import {
  INITIAL_PRODUCTS,
  INITIAL_SELLERS,
  getCategoryFallbackImage,
} from '../utils/ranchiData';
import { calculateDiscountPercent } from '../utils/pricingAndRules';

const STORAGE_KEYS = {
  PRODUCTS: 'resellx_ranchi_products_v1',
  SELLERS: 'resellx_ranchi_sellers_v1',
  CART: 'resellx_ranchi_cart_v1',
  WISHLIST: 'resellx_ranchi_wishlist_v1',
  ORDERS: 'resellx_ranchi_orders_v1',
  SESSION: 'resellx_ranchi_session_v1',
  PREFS: 'resellx_ranchi_prefs_v1',
  BUYER_ACCOUNTS: 'resellx_ranchi_buyer_accounts_v1',
  SELLER_ACCOUNTS: 'resellx_ranchi_seller_accounts_v1',
  ADMIN_CONFIG: 'resellx_ranchi_admin_config_v1',
};

export const DEFAULT_ADMIN_CREDENTIALS = {
  adminId: 'admin@resellx.in',
  password: 'Admin@ReSellX2026',
  name: 'Ranchi Marketplace Admin',
};

function safeRead(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function deriveStableSellerId(mobile, email) {
  const cleanPhone = normalizePhone(mobile);
  if (cleanPhone.length === 10) {
    return `seller_${cleanPhone}`;
  }
  const cleanMail = normalizeEmail(email).replace(/[^a-z0-9]/g, '_');
  return `seller_${cleanMail || 'ranchi_merchant'}`;
}

function isValidImageUrlOrDataUrl(url) {
  const str = String(url || '').trim();
  return (
    str.startsWith('data:image/') ||
    str.startsWith('https://') ||
    str.startsWith('http://')
  );
}

export const authApi = {
  getBuyerAccounts() {
    return safeRead(STORAGE_KEYS.BUYER_ACCOUNTS, []);
  },

  registerBuyer({ fullName, mobile, email, locality, password }) {
    const cleanName = String(fullName || '').trim();
    const cleanPhone = normalizePhone(mobile);
    const cleanEmail = normalizeEmail(email);
    const cleanLocality = String(locality || 'Kanke Road').trim();
    const cleanPassword = String(password || '');

    if (!cleanName || cleanPhone.length !== 10 || !cleanEmail || !cleanPassword) {
      return {
        ok: false,
        errorEn: 'Please provide your Full Name, valid 10-digit Mobile Number, Email, Ranchi Locality, and Password.',
        errorHi: 'कृपया अपना पूरा नाम, 10-अंकों का मोबाइल नंबर, ईमेल, रांची मोहल्ला और पासवर्ड दर्ज करें।',
      };
    }

    const accounts = this.getBuyerAccounts();
    const exists = accounts.some(
      (acc) =>
        normalizePhone(acc.mobile) === cleanPhone ||
        normalizeEmail(acc.email) === cleanEmail
    );

    if (exists) {
      return {
        ok: false,
        errorEn: 'A Buyer account with this Mobile Number or Email already exists. Please switch to Login.',
        errorHi: 'इस मोबाइल नंबर या ईमेल से खरीदार अकाउंट पहले से मौजूद है। कृपया लॉगिन करें।',
      };
    }

    const buyerId = `buyer_${cleanPhone}`;
    const newBuyer = {
      id: buyerId,
      role: 'buyer',
      fullName: cleanName,
      mobile: cleanPhone,
      email: cleanEmail,
      locality: cleanLocality,
      password: cleanPassword,
      createdAt: Date.now(),
    };

    safeWrite(STORAGE_KEYS.BUYER_ACCOUNTS, [...accounts, newBuyer]);

    const session = {
      id: buyerId,
      role: 'buyer',
      identifier: cleanEmail,
      name: cleanName,
      locality: cleanLocality,
      phone: `+91 ${cleanPhone}`,
      email: cleanEmail,
      loggedInAt: Date.now(),
    };
    safeWrite(STORAGE_KEYS.SESSION, session);
    return { ok: true, session };
  },

  loginBuyer({ identifier, password }) {
    const rawId = String(identifier || '').trim();
    const cleanPassword = String(password || '');

    if (!rawId || !cleanPassword) {
      return {
        ok: false,
        errorEn: 'Please enter your registered Mobile Number or Email and Password.',
        errorHi: 'कृपया अपना पंजीकृत मोबाइल नंबर या ईमेल और पासवर्ड दर्ज करें।',
      };
    }

    const accounts = this.getBuyerAccounts();
    const idPhone = normalizePhone(rawId);
    const idEmail = normalizeEmail(rawId);

    const matched = accounts.find(
      (acc) =>
        (idPhone.length === 10 && normalizePhone(acc.mobile) === idPhone) ||
        normalizeEmail(acc.email) === idEmail
    );

    if (!matched) {
      return {
        ok: false,
        errorEn: 'No Buyer account found for this Mobile/Email. Please Sign Up first.',
        errorHi: 'इस मोबाइल/ईमेल से कोई खरीदार अकाउंट नहीं मिला। कृपया पहले साइन अप करें।',
      };
    }

    if (matched.password !== cleanPassword) {
      return {
        ok: false,
        errorEn: 'Incorrect password for this Buyer account.',
        errorHi: 'इस खरीदार अकाउंट के लिए गलत पासवर्ड।',
      };
    }

    const session = {
      id: matched.id || `buyer_${normalizePhone(matched.mobile)}`,
      role: 'buyer',
      identifier: matched.email,
      name: matched.fullName,
      locality: matched.locality,
      phone: `+91 ${matched.mobile}`,
      email: matched.email,
      pickupAddress: matched.pickupAddress || '',
      loggedInAt: Date.now(),
    };
    safeWrite(STORAGE_KEYS.SESSION, session);
    return { ok: true, session };
  },

  getSellerAccounts() {
    const rawAccounts = safeRead(STORAGE_KEYS.SELLER_ACCOUNTS, []);
    if (!Array.isArray(rawAccounts)) return [];
    return rawAccounts.map((acc) => ({
      ...acc,
      id: deriveStableSellerId(acc.mobile, acc.email),
      legacyId: acc.id,
    }));
  },

  registerSeller({
    ownerName,
    shopName,
    primaryCategory,
    locality,
    pickupAddress,
    licenseNumber,
    mobile,
    email,
    password,
  }) {
    const cleanOwner = String(ownerName || '').trim();
    const cleanShop = String(shopName || '').trim();
    const cleanCat = String(primaryCategory || 'Fresh Vegetables & Fruits').trim();
    const cleanLocality = String(locality || 'Kanke Road').trim();
    const cleanAddress = String(pickupAddress || '').trim();
    const cleanLicense = String(licenseNumber || '').trim();
    const cleanPhone = normalizePhone(mobile);
    const cleanEmail = normalizeEmail(email);
    const cleanPassword = String(password || '');

    if (
      !cleanOwner ||
      !cleanShop ||
      !cleanCat ||
      !cleanLocality ||
      !cleanAddress ||
      cleanPhone.length !== 10 ||
      !cleanEmail ||
      !cleanPassword
    ) {
      return {
        ok: false,
        errorEn:
          'Please complete all required Merchant Onboarding fields (Owner Name, Shop Name, Category, Ranchi Locality, Full Pickup Address, 10-Digit Mobile, Email, and Password).',
        errorHi:
          'कृपया सभी आवश्यक विक्रेता पंजीकरण फ़ील्ड भरें (मालिक का नाम, दुकान का नाम, श्रेणी, रांची मोहल्ला, पूरा पिकअप पता, 10-अंकों का मोबाइल, ईमेल और पासवर्ड)।',
      };
    }

    const accounts = this.getSellerAccounts();
    const exists = accounts.some(
      (acc) =>
        normalizePhone(acc.mobile) === cleanPhone ||
        normalizeEmail(acc.email) === cleanEmail
    );

    if (exists) {
      return {
        ok: false,
        errorEn: 'A Seller business account with this Mobile Number or Email already exists. Please switch to Login.',
        errorHi: 'इस मोबाइल नंबर या ईमेल से विक्रेता अकाउंट पहले से मौजूद है। कृपया लॉगिन करें।',
      };
    }

    const sellerId = deriveStableSellerId(cleanPhone, cleanEmail);
    const newSellerAccount = {
      id: sellerId,
      role: 'seller',
      ownerName: cleanOwner,
      shopName: cleanShop,
      primaryCategory: cleanCat,
      locality: cleanLocality,
      pickupAddress: cleanAddress,
      licenseNumber: cleanLicense || 'Not Provided',
      mobile: cleanPhone,
      email: cleanEmail,
      password: cleanPassword,
      createdAt: Date.now(),
    };

    safeWrite(STORAGE_KEYS.SELLER_ACCOUNTS, [...accounts, newSellerAccount]);

    // Also add/sync into marketplace sellers directory
    const existingSellers = safeRead(STORAGE_KEYS.SELLERS, INITIAL_SELLERS);
    const filteredSellers = existingSellers.filter((s) => s.id !== sellerId);
    safeWrite(STORAGE_KEYS.SELLERS, [
      ...filteredSellers,
      {
        id: sellerId,
        name: cleanOwner,
        shopName: cleanShop,
        locality: cleanLocality,
        pickupAddress: cleanAddress,
        phone: `+91 ${cleanPhone}`,
        whatsapp: `+91 ${cleanPhone}`,
      },
    ]);

    const session = {
      id: sellerId,
      role: 'seller',
      sellerId,
      identifier: cleanEmail,
      name: cleanShop,
      ownerName: cleanOwner,
      shopName: cleanShop,
      primaryCategory: cleanCat,
      locality: cleanLocality,
      pickupAddress: cleanAddress,
      licenseNumber: cleanLicense || 'Not Provided',
      phone: `+91 ${cleanPhone}`,
      email: cleanEmail,
      loggedInAt: Date.now(),
    };
    safeWrite(STORAGE_KEYS.SESSION, session);
    return { ok: true, session };
  },

  loginSeller({ identifier, password }) {
    const rawId = String(identifier || '').trim();
    const cleanPassword = String(password || '');

    if (!rawId || !cleanPassword) {
      return {
        ok: false,
        errorEn: 'Please enter your registered Business Mobile Number or Shop Email and Password.',
        errorHi: 'कृपया अपना पंजीकृत बिज़नेस मोबाइल नंबर या दुकान ईमेल और पासवर्ड दर्ज करें।',
      };
    }

    const accounts = this.getSellerAccounts();
    const idPhone = normalizePhone(rawId);
    const idEmail = normalizeEmail(rawId);

    const matched = accounts.find(
      (acc) =>
        (idPhone.length === 10 && normalizePhone(acc.mobile) === idPhone) ||
        normalizeEmail(acc.email) === idEmail
    );

    if (!matched) {
      return {
        ok: false,
        errorEn: 'No Seller account found for this Business Mobile/Email. Please complete Seller Sign Up first.',
        errorHi: 'इस बिज़नेस मोबाइल/ईमेल से कोई विक्रेता अकाउंट नहीं मिला। कृपया पहले विक्रेता साइन अप करें।',
      };
    }

    if (matched.password !== cleanPassword) {
      return {
        ok: false,
        errorEn: 'Incorrect password for this Seller business account.',
        errorHi: 'इस विक्रेता अकाउंट के लिए गलत पासवर्ड।',
      };
    }

    const stableSellerId = deriveStableSellerId(matched.mobile, matched.email);

    // Ensure any products previously saved under an older timestamp sellerId or matching shopName sync to stableSellerId
    const storedProducts = safeRead(STORAGE_KEYS.PRODUCTS, null);
    if (Array.isArray(storedProducts)) {
      let changed = false;
      const syncedProducts = storedProducts.map((p) => {
        const isLegacyMatch =
          (matched.legacyId && p.sellerId === matched.legacyId) ||
          (!INITIAL_SELLERS.some((s) => s.id === p.sellerId) &&
            String(p.sellerName || '').trim().toLowerCase() ===
              String(matched.shopName || '').trim().toLowerCase());
        if (isLegacyMatch && p.sellerId !== stableSellerId) {
          changed = true;
          return { ...p, sellerId: stableSellerId };
        }
        return p;
      });
      if (changed) {
        safeWrite(STORAGE_KEYS.PRODUCTS, syncedProducts);
      }
    }

    const session = {
      id: stableSellerId,
      role: 'seller',
      sellerId: stableSellerId,
      identifier: matched.email,
      name: matched.shopName,
      ownerName: matched.ownerName,
      shopName: matched.shopName,
      primaryCategory: matched.primaryCategory,
      locality: matched.locality,
      pickupAddress: matched.pickupAddress,
      licenseNumber: matched.licenseNumber || 'Not Provided',
      phone: `+91 ${matched.mobile}`,
      email: matched.email,
      loggedInAt: Date.now(),
    };
    safeWrite(STORAGE_KEYS.SESSION, session);
    return { ok: true, session };
  },

  getAdminConfig() {
    const stored = safeRead(STORAGE_KEYS.ADMIN_CONFIG, null);
    if (!stored || !stored.adminId || !stored.password) {
      return DEFAULT_ADMIN_CREDENTIALS;
    }
    return {
      ...DEFAULT_ADMIN_CREDENTIALS,
      ...stored,
    };
  },

  setAdminCredentials({ adminId, password, name }) {
    const current = this.getAdminConfig();
    const updated = {
      adminId: String(adminId || current.adminId).trim(),
      password: String(password || current.password),
      name: String(name || current.name).trim(),
    };
    safeWrite(STORAGE_KEYS.ADMIN_CONFIG, updated);
    return updated;
  },

  loginAdmin({ adminId, password }) {
    const cleanId = String(adminId || '').trim();
    const cleanPass = String(password || '');

    if (!cleanId || !cleanPass) {
      return {
        ok: false,
        errorEn: 'Please enter both Admin ID / Official Email and Admin Security Password.',
        errorHi: 'कृपया एडमिन आईडी / आधिकारिक ईमेल और एडमिन सुरक्षा पासवर्ड दोनों दर्ज करें।',
      };
    }

    const config = this.getAdminConfig();
    const isIdMatch =
      cleanId.toLowerCase() === String(config.adminId).trim().toLowerCase();
    const isPassMatch = cleanPass === String(config.password);

    if (!isIdMatch || !isPassMatch) {
      return {
        ok: false,
        errorEn: 'Invalid Admin ID / Official Email or Admin Security Password.',
        errorHi: 'अमान्य एडमिन आईडी / आधिकारिक ईमेल या सुरक्षा पासवर्ड।',
      };
    }

    const session = {
      id: 'admin_main',
      role: 'admin',
      identifier: config.adminId,
      name: config.name || 'Ranchi Marketplace Admin',
      locality: 'All Ranchi',
      phone: '+91 94311 00100',
      loggedInAt: Date.now(),
    };
    safeWrite(STORAGE_KEYS.SESSION, session);
    return { ok: true, session };
  },
};

const OLD_VEG_PLACEHOLDER =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80';

export const api = {
  ...authApi,

  // Preferences (Language, Day/Night, 5 Color Themes)
  getPreferences() {
    return safeRead(STORAGE_KEYS.PREFS, {
      lang: 'en',
      darkMode: false,
      theme: 'mango',
    });
  },

  savePreferences(prefs) {
    const current = this.getPreferences();
    const updated = { ...current, ...prefs };
    safeWrite(STORAGE_KEYS.PREFS, updated);
    return updated;
  },

  // User Auth Session
  getSession() {
    const session = safeRead(STORAGE_KEYS.SESSION, null);
    if (!session) return null;
    if (session.role === 'seller') {
      const stableId =
        session.sellerId && String(session.sellerId).startsWith('seller_')
          ? session.sellerId
          : deriveStableSellerId(session.phone, session.email || session.identifier);
      return {
        ...session,
        id: stableId,
        sellerId: stableId,
      };
    }
    return session;
  },

  updateSessionProfile(updates) {
    const current = this.getSession();
    if (!current) return null;
    const updatedSession = {
      ...current,
      ...updates,
    };
    safeWrite(STORAGE_KEYS.SESSION, updatedSession);

    if (current.role === 'buyer') {
      const buyers = this.getBuyerAccounts().map((b) =>
        normalizeEmail(b.email) === normalizeEmail(current.email || current.identifier)
          ? {
              ...b,
              fullName: updatedSession.name || b.fullName,
              locality: updatedSession.locality || b.locality,
              pickupAddress: updatedSession.pickupAddress || '',
            }
          : b
      );
      safeWrite(STORAGE_KEYS.BUYER_ACCOUNTS, buyers);
    } else if (current.role === 'seller') {
      const sellers = this.getSellerAccounts().map((s) =>
        s.id === current.sellerId
          ? {
              ...s,
              shopName: updatedSession.shopName || updatedSession.name || s.shopName,
              locality: updatedSession.locality || s.locality,
              pickupAddress: updatedSession.pickupAddress || s.pickupAddress,
            }
          : s
      );
      safeWrite(STORAGE_KEYS.SELLER_ACCOUNTS, sellers);
    }

    return updatedSession;
  },

  login({ role, identifier, name, locality, phone, sellerId }) {
    const resolvedSellerId =
      role === 'seller'
        ? sellerId || deriveStableSellerId(phone, identifier)
        : undefined;
    const session = {
      id: resolvedSellerId || `${role}_${Date.now()}`,
      role,
      identifier,
      ...(role === 'seller' ? { sellerId: resolvedSellerId } : {}),
      name:
        name ||
        (role === 'admin'
          ? 'Ranchi Marketplace Admin'
          : role === 'seller'
          ? 'Kanke Kisan Mandi & Organics'
          : identifier.split('@')[0] || 'Ranchi Buyer'),
      locality: locality || 'Kanke Road',
      phone: phone || '+91 94311 24501',
      loggedInAt: Date.now(),
    };
    safeWrite(STORAGE_KEYS.SESSION, session);
    return session;
  },

  logout() {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  },

  // Products Catalog (26+ Ranchi items pre-populated, strictly assigned to their respective seeded sellers)
  getProducts() {
    const stored = safeRead(STORAGE_KEYS.PRODUCTS, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      safeWrite(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
      return INITIAL_PRODUCTS;
    }

    // Heal any product that had a broken image URL or wrong vegetable fallback for non-vegetable categories
    return stored.map((p) => {
      const catFallback = getCategoryFallbackImage(p.category, p.titleEn);
      const hasWrongVegFallback =
        p.imageUrl === OLD_VEG_PLACEHOLDER &&
        p.category !== 'Fresh Vegetables & Fruits';
      const resolvedImage =
        !isValidImageUrlOrDataUrl(p.imageUrl) || hasWrongVegFallback
          ? catFallback
          : p.imageUrl;
      return {
        ...p,
        imageUrl: resolvedImage,
        backupImageUrl: catFallback,
      };
    });
  },

  getProductsBySeller(sellerId) {
    if (!sellerId) return [];
    return this.getProducts().filter((p) => p.sellerId === sellerId);
  },

  saveProducts(products) {
    safeWrite(STORAGE_KEYS.PRODUCTS, products);
    return products;
  },

  addProduct(newProductInput) {
    const products = this.getProducts();
    const sellers = this.getSellers();
    const sellingPrice = Number(newProductInput.sellingPrice) || 100;
    const mrp = Math.max(sellingPrice, Number(newProductInput.mrp) || sellingPrice);
    const purchaseCost = Number(newProductInput.purchaseCost) || Math.round(sellingPrice * 0.75);
    const minFloor = Number(newProductInput.minFloor) || purchaseCost;
    const maxCeiling = Number(newProductInput.maxCeiling) || mrp;
    const discountPercent = calculateDiscountPercent(sellingPrice, mrp);

    const activeSession = this.getSession();
    const sellerId =
      newProductInput.sellerId ||
      (activeSession?.role === 'seller' ? activeSession.sellerId : null) ||
      deriveStableSellerId(newProductInput.sellerPhone, newProductInput.sellerName);
    const sellerName =
      newProductInput.sellerName ||
      activeSession?.shopName ||
      activeSession?.name ||
      'Ranchi Local Seller';
    const locality = newProductInput.locality || activeSession?.locality || 'Lalpur';
    const sellerLocalityAddress =
      newProductInput.sellerLocalityAddress || `${locality}, Ranchi, Jharkhand`;
    const sellerPhone = newProductInput.sellerPhone || activeSession?.phone || '+91 94311 24501';

    if (!sellers.some((s) => s.id === sellerId)) {
      const updatedSellers = [
        ...sellers,
        {
          id: sellerId,
          name: sellerName,
          shopName: sellerName,
          locality,
          pickupAddress: sellerLocalityAddress,
          phone: sellerPhone,
          whatsapp: sellerPhone,
        },
      ];
      safeWrite(STORAGE_KEYS.SELLERS, updatedSellers);
    }

    const category = newProductInput.category || 'Fresh Vegetables & Fruits';
    const categoryFallback = getCategoryFallbackImage(category, newProductInput.titleEn);
    const rawImg = String(newProductInput.imageUrl || '').trim();
    const validImageUrl = isValidImageUrlOrDataUrl(rawImg) ? rawImg : categoryFallback;

    const created = {
      id: `prod-${Date.now()}`,
      titleEn: newProductInput.titleEn,
      titleHi: newProductInput.titleHi || newProductInput.titleEn,
      category,
      locality,
      sellingPrice,
      mrp,
      purchaseCost,
      minFloor,
      maxCeiling,
      discountPercent,
      imageUrl: validImageUrl,
      backupImageUrl: categoryFallback,
      unitMode: newProductInput.unitMode || 'lot_pieces',
      unitType: newProductInput.unitType || 'Pieces',
      unitQuantity: Number(newProductInput.unitQuantity) || 1,
      stockCount: Number(newProductInput.stockCount) || 5,
      inventoryAge: newProductInput.inventoryAge || '0-6h',
      conditionGrade: newProductInput.conditionGrade || 'A+',
      fulfillmentTypes: newProductInput.fulfillmentTypes || ['Self-Pickup', 'Local Delivery'],
      sellerId,
      sellerName,
      sellerLocalityAddress,
      sellerPhone,
      approved: true,
      listedAt: Date.now(),
      isIndividualSeller: Boolean(newProductInput.isIndividualSeller),
    };

    const updated = [created, ...products];
    this.saveProducts(updated);
    return created;
  },

  toggleProductApproval(productId) {
    const products = this.getProducts().map((p) =>
      p.id === productId ? { ...p, approved: !p.approved } : p
    );
    return this.saveProducts(products);
  },

  deleteProduct(productId) {
    const products = this.getProducts().filter((p) => p.id !== productId);
    return this.saveProducts(products);
  },

  // Sellers (ONLY attached to listed products)
  getSellers() {
    const stored = safeRead(STORAGE_KEYS.SELLERS, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      safeWrite(STORAGE_KEYS.SELLERS, INITIAL_SELLERS);
      return INITIAL_SELLERS;
    }
    return stored;
  },

  // Cart (Initial state MUST be 0 items)
  getCart() {
    return safeRead(STORAGE_KEYS.CART, []);
  },

  addToCart(productId, qty = 1) {
    const cart = this.getCart();
    const products = this.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product || product.stockCount <= 0) return cart;

    const existingIndex = cart.findIndex((item) => item.productId === productId);
    let updated;
    if (existingIndex > -1) {
      updated = cart.map((item, idx) =>
        idx === existingIndex
          ? { ...item, quantity: Math.min(product.stockCount, item.quantity + qty) }
          : item
      );
    } else {
      updated = [...cart, { productId, quantity: Math.min(product.stockCount, qty) }];
    }
    safeWrite(STORAGE_KEYS.CART, updated);
    return updated;
  },

  updateCartQuantity(productId, quantity) {
    const cart = this.getCart();
    if (quantity <= 0) {
      const filtered = cart.filter((item) => item.productId !== productId);
      safeWrite(STORAGE_KEYS.CART, filtered);
      return filtered;
    }
    const updated = cart.map((item) =>
      item.productId === productId ? { ...item, quantity } : item
    );
    safeWrite(STORAGE_KEYS.CART, updated);
    return updated;
  },

  clearCart() {
    safeWrite(STORAGE_KEYS.CART, []);
    return [];
  },

  // Wishlist (Initial state MUST be 0 items)
  getWishlist() {
    return safeRead(STORAGE_KEYS.WISHLIST, []);
  },

  toggleWishlist(productId) {
    const current = this.getWishlist();
    const exists = current.includes(productId);
    const updated = exists
      ? current.filter((id) => id !== productId)
      : [...current, productId];
    safeWrite(STORAGE_KEYS.WISHLIST, updated);
    return updated;
  },

  // Orders (Initial state MUST be 0 orders across Buyer, Seller, and Admin)
  getOrders() {
    const rawOrders = safeRead(STORAGE_KEYS.ORDERS, []);
    if (!Array.isArray(rawOrders)) return [];
    return rawOrders.map((o) => ({
      ...o,
      sellerId: o.sellerId || o.items?.[0]?.sellerId || '',
      sellerName: o.sellerName || o.items?.[0]?.sellerName || '',
    }));
  },

  getOrdersBySeller(sellerId) {
    if (!sellerId) return [];
    return this.getOrders().filter((o) => o.sellerId === sellerId);
  },

  placeOrder({ items, fulfillmentMode, buyerName, buyerPhone, deliveryLocality, deliveryAddress }) {
    const products = this.getProducts();
    const orders = this.getOrders();

    const orderItems = items
      .map((cartItem) => {
        const prod = products.find((p) => p.id === cartItem.productId);
        if (!prod) return null;
        return {
          productId: prod.id,
          titleEn: prod.titleEn,
          titleHi: prod.titleHi,
          imageUrl: prod.imageUrl,
          locality: prod.locality,
          unitPrice: prod.sellingPrice,
          mrp: prod.mrp,
          quantity: cartItem.quantity,
          unitType: prod.unitType,
          unitQuantity: prod.unitQuantity,
          sellerId: prod.sellerId,
          sellerName: prod.sellerName,
          sellerLocalityAddress: prod.sellerLocalityAddress,
          sellerPhone: prod.sellerPhone,
        };
      })
      .filter(Boolean);

    if (orderItems.length === 0) return null;

    const updatedProducts = products.map((prod) => {
      const ordered = orderItems.find((i) => i.productId === prod.id);
      if (!ordered) return prod;
      return {
        ...prod,
        stockCount: Math.max(0, prod.stockCount - ordered.quantity),
      };
    });
    this.saveProducts(updatedProducts);

    // Group items by sellerId so each seller receives an isolated order tagged with their sellerId & sellerName
    const groupedBySeller = new Map();
    for (const item of orderItems) {
      const sId = item.sellerId || 'seller-unknown';
      if (!groupedBySeller.has(sId)) {
        groupedBySeller.set(sId, []);
      }
      groupedBySeller.get(sId).push(item);
    }

    const createdOrders = [];
    let nextSequence = orders.length + 101;

    for (const [sId, sellerGroupItems] of groupedBySeller.entries()) {
      const subtotal = sellerGroupItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      const deliveryFee = fulfillmentMode === 'Local Delivery' ? 30 : 0;
      const totalAmount = subtotal + deliveryFee;
      const primaryItem = sellerGroupItems[0];

      const sellerOrder = {
        id: `RSX-${String(nextSequence++)}`,
        sellerId: sId,
        sellerName: primaryItem.sellerName || 'Ranchi Local Seller',
        items: sellerGroupItems,
        fulfillmentMode,
        deliveryFee,
        subtotal,
        totalAmount,
        buyerName: buyerName || 'Ranchi Resident',
        buyerPhone: buyerPhone || '+91 98351 00000',
        deliveryLocality: deliveryLocality || 'Lalpur',
        deliveryAddress:
          fulfillmentMode === 'Self-Pickup'
            ? primaryItem.sellerLocalityAddress
            : `${deliveryAddress}, ${deliveryLocality}, Ranchi`,
        status: 'Placed',
        placedAt: Date.now(),
      };
      createdOrders.push(sellerOrder);
    }

    const updatedOrders = [...createdOrders, ...orders];
    safeWrite(STORAGE_KEYS.ORDERS, updatedOrders);
    return createdOrders[0];
  },

  markOrderSold(orderId) {
    const orders = this.getOrders();
    const updated = orders.map((order) =>
      order.id === orderId
        ? { ...order, status: 'Sold', completedAt: Date.now() }
        : order
    );
    safeWrite(STORAGE_KEYS.ORDERS, updated);
    return updated;
  },

  cancelOrder(orderId, reason, reviewText) {
    const orders = this.getOrders();
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status !== 'Placed') return orders;

    const products = this.getProducts().map((prod) => {
      const item = target.items.find((i) => i.productId === prod.id);
      if (!item) return prod;
      return {
        ...prod,
        stockCount: prod.stockCount + item.quantity,
      };
    });
    this.saveProducts(products);

    const updated = orders.map((order) =>
      order.id === orderId
        ? {
            ...order,
            status: 'Cancelled',
            cancelledAt: Date.now(),
            cancelReason: reason,
            cancelReview: reviewText,
          }
        : order
    );
    safeWrite(STORAGE_KEYS.ORDERS, updated);
    return updated;
  },

  applyFreshnessWatchdogDiscount() {
    const products = this.getProducts().map((prod) => {
      if (prod.category === 'Fresh Vegetables & Fruits' && prod.inventoryAge === '12-20h') {
        const nextPrice = Math.max(prod.minFloor, Math.round(prod.sellingPrice * 0.9));
        return {
          ...prod,
          sellingPrice: nextPrice,
          discountPercent: calculateDiscountPercent(nextPrice, prod.mrp),
        };
      }
      return prod;
    });
    return this.saveProducts(products);
  },

  resetCatalogToDefaults() {
    safeWrite(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    safeWrite(STORAGE_KEYS.SELLERS, INITIAL_SELLERS);
    return INITIAL_PRODUCTS;
  },
};
