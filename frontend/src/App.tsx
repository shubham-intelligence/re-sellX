import React, { useCallback, useEffect, useState } from 'react';
import {
  AdminAnalyticsData,
  AdminDashboardMetrics,
  AdminUserRecord,
  backendApi,
  BackendOrder,
  BackendProduct,
  BackendSellerProfile,
  CartItemView,
  clearAuthStorage,
  getStoredPreferences,
  getStoredSession,
  getStoredToken,
  NewProductPayload,
  OrderStatus,
  saveStoredPreferences,
  SellerDashboardMetrics,
  setUnauthorizedHandler,
  UserSession,
  VerificationStatus,
} from './services/backendApi';
import { Language, ThemeId } from './utils/pricingAndRules';
import { DoodleBackground } from './components/DoodleBackground';
import { EntryAuthScreen } from './components/EntryAuthScreen';
import { PortalNavbar } from './components/PortalNavbar';
import { BuyerStorefront } from './components/BuyerStorefront';
import {
  AccountModal,
  CartCheckoutModal,
  OrdersModal,
  SellAsIndividualModal,
  WishlistModal,
} from './components/BuyerModals';
import { SellerDashboard } from './components/SellerDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { FloatingAIHelper, TaskToolsModal } from './components/TaskToolsAndHelper';

export default function App() {
  const initialPrefs = getStoredPreferences();
  const [lang, setLang] = useState<Language>(initialPrefs.lang || 'en');
  const [darkMode, setDarkMode] = useState<boolean>(Boolean(initialPrefs.darkMode));
  const [theme, setTheme] = useState<ThemeId>('mint');

  const [session, setSession] = useState<UserSession | null>(() =>
    getStoredToken() ? getStoredSession() : null
  );
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [sellers, setSellers] = useState<BackendSellerProfile[]>([]);
  const [cart, setCart] = useState<CartItemView[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrders] = useState<BackendOrder[]>([]);
  const [recommendations, setRecommendations] = useState<
    { product: BackendProduct; matchScore: number; reason: string }[]
  >([]);

  // Seller & Admin specific state
  const [sellerMetrics, setSellerMetrics] = useState<SellerDashboardMetrics | null>(null);
  const [adminMetrics, setAdminMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [adminAnalytics, setAdminAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);

  // Storefront Filter State
  const [selectedLocality, setSelectedLocality] = useState<string>('All Ranchi');
  const [selectedCategory, setSelectedCategory] = useState<string>('All Local Deals');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoadingTransition, setIsLoadingTransition] = useState<boolean>(false);

  // Modals State
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isTaskToolsOpen, setIsTaskToolsOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const loadRoleData = useCallback(async (activeSession: UserSession) => {
    try {
      if (activeSession.role === 'buyer') {
        const [prodList, cartState, wishList, myOrders, recs] = await Promise.all([
          backendApi.listProducts(),
          backendApi.getCart(),
          backendApi.getWishlist(),
          backendApi.getMyOrders(),
          backendApi
            .getBuyerRecommendations(activeSession.locality || 'Lalpur', 'All Local Deals')
            .catch(() => ({ recommendations: [] })),
        ]);
        setProducts(prodList);
        setCart(cartState.items);
        setWishlist(wishList);
        setOrders(myOrders);
        setRecommendations(recs.recommendations || []);
      } else if (activeSession.role === 'seller') {
        const [metrics, sellerProds, sellerOrds] = await Promise.all([
          backendApi.getSellerDashboard(),
          backendApi.getSellerProducts(),
          backendApi.getSellerOrders(),
        ]);
        setSellerMetrics(metrics);
        setProducts(sellerProds);
        setOrders(sellerOrds);
      } else if (activeSession.role === 'admin') {
        const [metrics, analytics, usersList, allSellers, allProducts, allOrders] =
          await Promise.all([
            backendApi.getAdminDashboard(),
            backendApi.getAdminAnalytics(),
            backendApi.getAdminUsers(),
            backendApi.getAdminSellers(),
            backendApi.getAdminProducts(),
            backendApi.getAdminOrders(),
          ]);
        setAdminMetrics(metrics);
        setAdminAnalytics(analytics);
        setAdminUsers(usersList);
        setSellers(allSellers);
        setProducts(allProducts);
        setOrders(allOrders);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to sync with server.');
    }
  }, [showToast]);

  // Register global 401 handler for expired JWT sessions
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
      setCart([]);
      setWishlist([]);
      setOrders([]);
      showToast(
        lang === 'en'
          ? 'Session expired. Please login again.'
          : 'सत्र समाप्त हो गया है। कृपया पुनः लॉगिन करें।'
      );
    });
    return () => setUnauthorizedHandler(null);
  }, [lang, showToast]);

  // Validate existing JWT session or handle ?autostart=1 demo buyer login
  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      backendApi
        .getMe()
        .then((freshSession) => {
          setSession(freshSession);
          loadRoleData(freshSession);
        })
        .catch(() => {
          clearAuthStorage();
          setSession(null);
        });
      return;
    }

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        backendApi
          .login({
            identifier: 'buyer.demo@resellx.in',
            password: 'Buyer@ReSellX2026',
            role: 'buyer',
          })
          .then((demoSession) => {
            setSession(demoSession);
            loadRoleData(demoSession);
          })
          .catch(() => {
            // fallback to login screen if backend unavailable
          });
      }
    }
  }, [loadRoleData]);

  const triggerMovingLoader = () => {
    setIsLoadingTransition(true);
    setTimeout(() => {
      setIsLoadingTransition(false);
    }, 220);
  };

  const handleToggleLang = () => {
    const next: Language = lang === 'en' ? 'hi' : 'en';
    setLang(next);
    saveStoredPreferences({ lang: next });
  };

  const handleToggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    saveStoredPreferences({ darkMode: next });
  };

  const handleChangeTheme = (nextTheme: ThemeId) => {
    setTheme('mint');
    saveStoredPreferences({ theme: 'mint' });
  };

  const handleAuthenticated = (loggedInSession: UserSession) => {
    setSession(loggedInSession);
    loadRoleData(loggedInSession);
  };

  const handleLogout = async () => {
    await backendApi.logout();
    setIsAccountOpen(false);
    setSession(null);
    setCart([]);
    setWishlist([]);
    setOrders([]);
  };

  const handleUpdateProfile = async (updates: Record<string, string | undefined>) => {
    const updated = await backendApi.updateProfile(updates);
    setSession(updated);
    showToast(lang === 'en' ? 'Profile updated!' : 'प्रोफ़ाइल अपडेट हुई!');
  };

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    triggerMovingLoader();
  };

  const handleToggleWishlist = async (productId: string) => {
    try {
      const updated = await backendApi.toggleWishlist(productId);
      setWishlist(updated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Wishlist update failed.');
    }
  };

  const handleAddToCart = async (productId: string) => {
    try {
      const nextCart = await backendApi.addToCart(productId, 1);
      setCart(nextCart.items);
      showToast(lang === 'en' ? 'Added to Cart' : 'कार्ट में जोड़ा गया');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add to cart.');
    }
  };

  const handleBuyNow = async (productId: string) => {
    try {
      const nextCart = await backendApi.addToCart(productId, 1);
      setCart(nextCart.items);
      setIsCartOpen(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add to cart.');
    }
  };

  const handleUpdateCartQty = async (productId: string, qty: number) => {
    try {
      const nextCart = await backendApi.updateCartQuantity(productId, qty);
      setCart(nextCart.items);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update quantity.');
    }
  };

  const handleClearCart = async () => {
    const nextCart = await backendApi.clearCart();
    setCart(nextCart.items);
  };

  const handlePlaceOrder = async (params: {
    fulfillmentMode: 'Self-Pickup' | 'Local Delivery';
    paymentMethod: 'Cash on Pickup' | 'Simulated Checkout';
    buyerName: string;
    buyerPhone: string;
    deliveryLocality: string;
    deliveryAddress: string;
  }) => {
    triggerMovingLoader();
    const createdOrders = await backendApi.placeOrder(params);
    setCart([]);
    setIsCartOpen(false);
    setIsOrdersOpen(true);
    if (session) await loadRoleData(session);
    const firstId = createdOrders[0]?.id || '';
    showToast(
      lang === 'en'
        ? `Order ${firstId} placed!`
        : `ऑर्डर ${firstId} सफलतापूर्वक किया गया!`
    );
  };

  const handleConfirmCancelOrder = async (
    orderId: string,
    reason: string,
    reviewText: string
  ) => {
    await backendApi.cancelOrder(orderId, reason, reviewText);
    if (session) await loadRoleData(session);
    showToast(
      lang === 'en'
        ? `Order ${orderId} cancelled.`
        : `ऑर्डर ${orderId} रद्द किया गया।`
    );
  };

  const handleAddProduct = async (input: NewProductPayload) => {
    await backendApi.createProduct(input);
    if (session) await loadRoleData(session);
    showToast(
      lang === 'en'
        ? 'Product listed live!'
        : 'नया उत्पाद लाइव सूचीबद्ध किया गया!'
    );
  };

  const handleUpdateProduct = async (
    productId: string,
    input: Partial<NewProductPayload>
  ) => {
    await backendApi.updateProduct(productId, input);
    if (session) await loadRoleData(session);
    showToast(lang === 'en' ? 'Product updated!' : 'उत्पाद अपडेट किया गया!');
  };

  const handleToggleProductStatus = async (
    productId: string,
    nextStatus: 'active' | 'paused'
  ) => {
    await backendApi.updateProductStatus(productId, nextStatus);
    if (session) await loadRoleData(session);
    showToast(
      nextStatus === 'active'
        ? lang === 'en'
          ? 'Listing resumed!'
          : 'लिस्टिंग सक्रिय की गई!'
        : lang === 'en'
        ? 'Listing paused!'
        : 'लिस्टिंग रोकी गई!'
    );
  };

  const handleDeleteProduct = async (productId: string) => {
    await backendApi.deleteProduct(productId);
    if (session) await loadRoleData(session);
    showToast(lang === 'en' ? 'Listing deleted.' : 'उत्पाद हटाया गया।');
  };

  const handleUpdateSellerOrderStatus = async (orderId: string, status: OrderStatus) => {
    await backendApi.updateSellerOrderStatus(orderId, status);
    if (session) await loadRoleData(session);
    showToast(
      lang === 'en'
        ? `Order ${orderId} updated to ${status}`
        : `ऑर्डर ${orderId} अपडेट किया गया (${status})`
    );
  };

  // Admin Handlers
  const handleVerifySeller = async (sellerId: string, status: VerificationStatus) => {
    await backendApi.verifySeller(sellerId, status);
    if (session) await loadRoleData(session);
    showToast(`Seller verification updated to ${status}`);
  };

  const handleToggleUserStatus = async (userId: number, isActive: boolean) => {
    await backendApi.updateAdminUserStatus(userId, isActive);
    if (session) await loadRoleData(session);
    showToast(`User account ${isActive ? 'activated' : 'deactivated'}`);
  };

  const handleModerateProduct = async (
    productId: string,
    action: 'approve' | 'pause' | 'reject' | 'remove'
  ) => {
    await backendApi.moderateProduct(productId, action);
    if (session) await loadRoleData(session);
    showToast(`Listing moderation applied: ${action}`);
  };

  const handleAdminUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    await backendApi.updateAdminOrderStatus(orderId, status);
    if (session) await loadRoleData(session);
    showToast(`Order ${orderId} updated to ${status}`);
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="relative min-h-screen text-slate-900 dark:text-slate-100">
      <DoodleBackground theme={theme} />

      {toastMsg && (
        <div
          role="status"
          className="fixed top-20 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-xl border border-slate-700 dark:border-slate-200 animate-fade-in"
        >
          {toastMsg}
        </div>
      )}

      {!session ? (
        <EntryAuthScreen
          lang={lang}
          darkMode={darkMode}
          theme={theme}
          onToggleLang={handleToggleLang}
          onToggleDarkMode={handleToggleDarkMode}
          onChangeTheme={handleChangeTheme}
          onAuthenticated={handleAuthenticated}
        />
      ) : (
        <>
          <PortalNavbar
            role={session.role}
            lang={lang}
            darkMode={darkMode}
            theme={theme}
            selectedLocality={selectedLocality}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            wishlistCount={wishlist.length}
            cartCount={totalCartItems}
            ordersCount={orders.length}
            onSelectLocality={(loc) => {
              setSelectedLocality(loc);
              triggerMovingLoader();
            }}
            onSelectCategory={handleSelectCategory}
            onSearchChange={setSearchQuery}
            onToggleLang={handleToggleLang}
            onToggleDarkMode={handleToggleDarkMode}
            onChangeTheme={handleChangeTheme}
            onOpenWishlist={() => setIsWishlistOpen(true)}
            onOpenCart={() => setIsCartOpen(true)}
            onOpenOrders={() => setIsOrdersOpen(true)}
            onOpenAccount={() => setIsAccountOpen(true)}
            onOpenTaskTools={() => setIsTaskToolsOpen(true)}
            onGoHome={() => {
              setSelectedCategory('All Local Deals');
              setSelectedLocality('All Ranchi');
              setSearchQuery('');
            }}
            onLogout={handleLogout}
          />

          {session.role === 'buyer' && (
            <BuyerStorefront
              lang={lang}
              theme={theme}
              products={products}
              wishlistIds={wishlist}
              selectedCategory={selectedCategory}
              selectedLocality={selectedLocality}
              searchQuery={searchQuery}
              isLoadingCategory={isLoadingTransition}
              recommendations={recommendations}
              onSelectCategory={handleSelectCategory}
              onSelectLocality={(loc) => {
                setSelectedLocality(loc);
                triggerMovingLoader();
              }}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />
          )}

          {session.role === 'seller' && (
            <SellerDashboard
              lang={lang}
              theme={theme}
              session={session}
              products={products}
              orders={orders}
              metrics={sellerMetrics}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onToggleProductStatus={handleToggleProductStatus}
              onDeleteProduct={handleDeleteProduct}
              onUpdateOrderStatus={handleUpdateSellerOrderStatus}
              onUpdateProfile={handleUpdateProfile}
            />
          )}

          {session.role === 'admin' && (
            <AdminDashboard
              lang={lang}
              theme={theme}
              metrics={adminMetrics}
              analytics={adminAnalytics}
              users={adminUsers}
              products={products}
              sellers={sellers}
              orders={orders}
              onVerifySeller={handleVerifySeller}
              onToggleUserStatus={handleToggleUserStatus}
              onModerateProduct={handleModerateProduct}
              onUpdateOrderStatus={handleAdminUpdateOrderStatus}
            />
          )}

          {/* Modals */}
          <CartCheckoutModal
            isOpen={isCartOpen}
            lang={lang}
            theme={theme}
            cart={cart}
            defaultBuyerName={session.name}
            defaultBuyerPhone={session.phone}
            defaultLocality={session.locality}
            onClose={() => setIsCartOpen(false)}
            onUpdateQty={handleUpdateCartQty}
            onClearCart={handleClearCart}
            onPlaceOrder={handlePlaceOrder}
          />

          <WishlistModal
            isOpen={isWishlistOpen}
            lang={lang}
            theme={theme}
            wishlistIds={wishlist}
            products={products}
            onClose={() => setIsWishlistOpen(false)}
            onToggleWishlist={handleToggleWishlist}
            onMoveToCart={(productId) => {
              handleAddToCart(productId);
              setIsWishlistOpen(false);
              setIsCartOpen(true);
            }}
          />

          <OrdersModal
            isOpen={isOrdersOpen}
            lang={lang}
            theme={theme}
            orders={orders}
            onClose={() => setIsOrdersOpen(false)}
            onConfirmCancelOrder={handleConfirmCancelOrder}
          />

          <AccountModal
            isOpen={isAccountOpen}
            lang={lang}
            theme={theme}
            session={session}
            ordersCount={orders.length}
            wishlistCount={wishlist.length}
            onClose={() => setIsAccountOpen(false)}
            onUpdateProfile={handleUpdateProfile}
            onOpenOrders={() => setIsOrdersOpen(true)}
            onOpenWishlist={() => setIsWishlistOpen(true)}
            onLogout={handleLogout}
          />

          <TaskToolsModal
            isOpen={isTaskToolsOpen}
            lang={lang}
            theme={theme}
            products={products}
            onClose={() => setIsTaskToolsOpen(false)}
            onApplyFreshnessDiscount={async () => {
              await backendApi.applyFreshnessWatchdog();
              if (session) await loadRoleData(session);
            }}
            onResetCatalog={async () => {
              if (session) await loadRoleData(session);
            }}
          />
        </>
      )}

      <FloatingAIHelper lang={lang} theme={theme} products={products} />
    </div>
  );
}
