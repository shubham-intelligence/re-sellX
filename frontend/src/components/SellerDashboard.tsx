import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Boxes,
  ShoppingBag,
  UserCheck,
  Sparkles,
  Trash2,
  MapPin,
  Phone,
  Upload,
  PauseCircle,
  PlayCircle,
  Pencil,
  Users,
  X,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import {
  COLOR_THEMES,
  PRODUCT_CATEGORIES,
  RANCHI_LOCALITIES,
  getCategoryFallbackImage,
} from '../utils/ranchiData';
import {
  calculateAIRecommendedPrice,
  ConditionGrade,
  InventoryAge,
  Language,
  sanitizeNumericInput,
  ThemeId,
  UnitMode,
  UnitType,
} from '../utils/pricingAndRules';
import {
  AIPriceResponse,
  backendApi,
  BackendOrder,
  BackendProduct,
  NewProductPayload,
  OrderStatus,
  ProductMatchesResponse,
  SellerDashboardMetrics,
  UserSession,
} from '../services/backendApi';

type SellerTab = 'overview' | 'add_product' | 'inventory' | 'orders' | 'profile';

const FOOD_CATEGORIES = new Set([
  'Fresh Vegetables & Fruits',
  'Bakery, Sweets & Dairy',
  'Grocery, Grains & Staples',
]);

interface SellerDashboardProps {
  lang: Language;
  theme: ThemeId;
  session: UserSession;
  products: BackendProduct[];
  orders: BackendOrder[];
  metrics: SellerDashboardMetrics | null;
  onAddProduct: (input: NewProductPayload) => Promise<void>;
  onUpdateProduct: (productId: string, input: Partial<NewProductPayload>) => Promise<void>;
  onToggleProductStatus: (productId: string, nextStatus: 'active' | 'paused') => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdateProfile: (updates: Record<string, string | undefined>) => Promise<void>;
}

export const SellerDashboard: React.FC<SellerDashboardProps> = ({
  lang,
  theme,
  session,
  products,
  orders,
  metrics,
  onAddProduct,
  onUpdateProduct,
  onToggleProductStatus,
  onDeleteProduct,
  onUpdateOrderStatus,
  onUpdateProfile,
}) => {
  const [activeTab, setActiveTab] = useState<SellerTab>('overview');

  // Add Product Form State
  const [titleEn, setTitleEn] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(
    session.primaryCategory && session.primaryCategory !== 'All Local Deals'
      ? session.primaryCategory
      : 'Fashion, Apparel & Garments'
  );
  const [locality, setLocality] = useState(
    session.locality && session.locality !== 'All Ranchi' ? session.locality : 'Kanke Road'
  );
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string>('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [stockCount, setStockCount] = useState('10');

  const [unitMode, setUnitMode] = useState<UnitMode>('lot_pieces');
  const [unitType, setUnitType] = useState<UnitType>('Pieces');
  const [unitQuantity, setUnitQuantity] = useState('1');

  const [purchaseCostStr, setPurchaseCostStr] = useState('600');
  const [mrpStr, setMrpStr] = useState('1200');
  const [minFloorStr, setMinFloorStr] = useState('720');
  const [maxCeilingStr, setMaxCeilingStr] = useState('1020');
  const [sellingPriceStr, setSellingPriceStr] = useState('860');

  const [inventoryAge, setInventoryAge] = useState<InventoryAge>('0-6h');
  const [conditionGrade, setConditionGrade] = useState<ConditionGrade>('A+');
  const [demandLevel, setDemandLevel] = useState<'high' | 'medium' | 'low'>('medium');
  const [expiryDate, setExpiryDate] = useState('');
  const [bestBeforeDate, setBestBeforeDate] = useState('');
  const [storageRequirements, setStorageRequirements] = useState('');
  const [productAgeNote, setProductAgeNote] = useState('');

  const [backendAiPrice, setBackendAiPrice] = useState<AIPriceResponse | null>(null);
  const [formNotice, setFormNotice] = useState('');
  const [formError, setFormError] = useState('');

  // Edit Modal & AI Buyer Match Modal State
  const [editingProduct, setEditingProduct] = useState<BackendProduct | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const [matchModalData, setMatchModalData] = useState<ProductMatchesResponse | null>(null);
  const [loadingMatches, setLoadingMatches] = useState(false);

  // Editable Profile State
  const [profShopName, setProfShopName] = useState(session.shopName || session.name || '');
  const [profAddress, setProfAddress] = useState(session.pickupAddress || '');
  const [profLicense, setProfLicense] = useState(session.licenseNumber || '');
  const [profDesc, setProfDesc] = useState(session.businessDescription || '');
  const [profSaved, setProfSaved] = useState(false);

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const selectableCategories = PRODUCT_CATEGORIES.filter((c) => c.id !== 'All Local Deals');
  const selectableLocalities = RANCHI_LOCALITIES.filter((l) => l !== 'All Ranchi');
  const isFoodCategory = FOOD_CATEGORIES.has(category);
  const verificationStatus = session.verificationStatus || metrics?.verificationStatus || 'pending';

  const fallbackAi = calculateAIRecommendedPrice({
    purchaseCost: Number(purchaseCostStr) || 0,
    mrp: Number(mrpStr) || 0,
    minFloor: Number(minFloorStr) || 1,
    maxCeiling: Number(maxCeilingStr) || 1,
    age: inventoryAge,
    grade: conditionGrade,
  });

  useEffect(() => {
    const mrpVal = Number(mrpStr) || 0;
    if (mrpVal <= 0) return;
    const timer = setTimeout(() => {
      backendApi
        .calculateSmartPrice({
          original_price: mrpVal,
          min_price: Number(minFloorStr) || 1,
          max_ceiling: Number(maxCeilingStr) || mrpVal,
          purchase_cost: Number(purchaseCostStr) || 0,
          category,
          stock_age: inventoryAge,
          condition: conditionGrade,
          demand_level: demandLevel,
          expiry_date: expiryDate || null,
        })
        .then(setBackendAiPrice)
        .catch(() => setBackendAiPrice(null));
    }, 180);
    return () => clearTimeout(timer);
  }, [purchaseCostStr, mrpStr, minFloorStr, maxCeilingStr, category, inventoryAge, conditionGrade, demandLevel, expiryDate]);

  const recommendedPrice = backendAiPrice?.suggested_price ?? fallbackAi.recommendedPrice;
  const recommendedDiscount = backendAiPrice?.recommended_discount_percent ?? fallbackAi.discountOffMrpPercent;
  const profitMarginPercent = backendAiPrice?.profit_margin_percent ?? fallbackAi.profitMarginPercent;
  const profitAmount = backendAiPrice?.profit_amount ?? fallbackAi.profitAmount;
  const aiExplanation =
    lang === 'en'
      ? backendAiPrice?.explanation_en || fallbackAi.explanationEn
      : backendAiPrice?.explanation_hi || fallbackAi.explanationHi;

  const totalListings = metrics?.totalListings ?? products.length;
  const activeListings = metrics?.activeListings ?? products.filter((p) => p.approved).length;
  const totalOrdersCount = metrics?.totalOrders ?? orders.length;
  const completedOrdersCount =
    metrics?.completedOrders ?? orders.filter((o) => o.status === 'Completed').length;
  const pendingOrdersCount =
    metrics?.pendingOrders ??
    orders.filter((o) => ['Pending', 'Confirmed', 'Processing', 'Ready for Pickup'].includes(o.status)).length;
  const completedRevenue =
    metrics?.totalRevenue ??
    orders.filter((o) => o.status === 'Completed').reduce((sum, o) => sum + o.totalAmount, 0);
  const availableInventory =
    metrics?.availableInventory ?? products.reduce((s, p) => s + p.stockCount, 0);
  const soldInventory =
    metrics?.soldInventory ?? products.reduce((s, p) => s + (p.soldCount || 0), 0);

  const handleToggleUnitMode = (nextMode: UnitMode) => {
    setUnitMode(nextMode);
    setUnitType(nextMode === 'lot_pieces' ? 'Pieces' : 'Kg');
  };

  const handleApplyAIPrice = () => {
    setSellingPriceStr(String(recommendedPrice));
    setFormNotice(
      lang === 'en'
        ? `Recommended price ₹${recommendedPrice} (${recommendedDiscount}% off MRP) applied.`
        : `अनुशंसित कीमत ₹${recommendedPrice} (${recommendedDiscount}% छूट) लागू की गई।`
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFormError('');
    try {
      const res = await backendApi.uploadImage(file);
      setUploadedPhotoUrl(res.relativeUrl || res.url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormNotice('');

    if (verificationStatus !== 'verified') {
      setFormError(
        lang === 'en'
          ? 'Your seller account is awaiting Admin verification before publishing products.'
          : 'उत्पाद प्रकाशित करने से पहले एडमिन सत्यापन आवश्यक है।'
      );
      return;
    }

    if (!titleEn.trim()) {
      setFormError(
        lang === 'en' ? 'Please enter a product title.' : 'कृपया उत्पाद का नाम दर्ज करें।'
      );
      return;
    }

    const sellingPrice = Number(sellingPriceStr) || recommendedPrice;
    const mrp = Math.max(sellingPrice, Number(mrpStr) || sellingPrice);
    const resolvedImage =
      uploadedPhotoUrl ||
      imageUrl.trim() ||
      getCategoryFallbackImage(category, titleEn.trim());

    try {
      await onAddProduct({
        titleEn: titleEn.trim(),
        titleHi: titleEn.trim(),
        description: description.trim(),
        category,
        locality,
        sellingPrice,
        mrp,
        purchaseCost: Number(purchaseCostStr) || 0,
        minFloor: Number(minFloorStr) || sellingPrice,
        maxCeiling: Number(maxCeilingStr) || mrp,
        imageUrl: resolvedImage,
        unitMode,
        unitType,
        unitQuantity: Number(unitQuantity) || 1,
        stockCount: Number(stockCount) || 5,
        inventoryAge,
        conditionGrade,
        productAgeNote: !isFoodCategory ? productAgeNote.trim() : undefined,
        expiryDate: isFoodCategory && expiryDate ? expiryDate : null,
        bestBeforeDate: isFoodCategory && bestBeforeDate ? bestBeforeDate : null,
        storageRequirements: isFoodCategory ? storageRequirements.trim() : undefined,
      });

      setTitleEn('');
      setDescription('');
      setUploadedPhotoUrl('');
      setImageUrl('');
      setExpiryDate('');
      setBestBeforeDate('');
      setStorageRequirements('');
      setProductAgeNote('');
      setFormNotice(
        lang === 'en'
          ? 'Product added to your inventory & live storefront!'
          : 'उत्पाद आपकी इन्वेंट्री और लाइव स्टोरफ्रंट में जोड़ा गया!'
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add product.');
    }
  };

  const handleOpenMatches = async (productId: string) => {
    setLoadingMatches(true);
    try {
      const data = await backendApi.getProductMatches(productId);
      setMatchModalData(data);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to load AI matches.');
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    await onUpdateProduct(editingProduct.id, {
      sellingPrice: Number(editPrice) || editingProduct.sellingPrice,
      stockCount: Number(editStock) >= 0 ? Number(editStock) : editingProduct.stockCount,
      description: editDesc,
    });
    setEditingProduct(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      shop_name: profShopName.trim(),
      pickup_address: profAddress.trim(),
      license_number: profLicense.trim(),
      business_description: profDesc.trim(),
    });
    setProfSaved(true);
    setTimeout(() => setProfSaved(false), 2200);
  };

  const previewPhoto =
    uploadedPhotoUrl ||
    (imageUrl.trim().startsWith('http') ? imageUrl.trim() : '');

  const sidebarItems: {
    id: SellerTab;
    labelEn: string;
    labelHi: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'overview',
      labelEn: 'Business Overview',
      labelHi: 'व्यापार ओवरव्यू',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'add_product',
      labelEn: '+ Add Product',
      labelHi: '+ उत्पाद जोड़ें',
      icon: <PlusCircle className="w-4 h-4" />,
    },
    {
      id: 'inventory',
      labelEn: 'My Inventory',
      labelHi: 'मेरी इन्वेंट्री',
      icon: <Boxes className="w-4 h-4" />,
      badge: products.length,
    },
    {
      id: 'orders',
      labelEn: 'Incoming Orders',
      labelHi: 'आने वाले ऑर्डर',
      icon: <ShoppingBag className="w-4 h-4" />,
      badge: orders.length,
    },
    {
      id: 'profile',
      labelEn: 'Profile',
      labelHi: 'प्रोफ़ाइल',
      icon: <UserCheck className="w-4 h-4" />,
    },
  ];

  return (
    <main className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 pb-24">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
        <aside className="md:col-span-4 lg:col-span-3 min-w-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs">
          <div className="pb-3 mb-3 border-b border-slate-200 dark:border-slate-800 space-y-1">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {session.shopName || session.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {locality}
            </p>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                verificationStatus === 'verified'
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : verificationStatus === 'rejected'
                  ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
              }`}
            >
              {verificationStatus === 'verified' ? (
                <ShieldCheck className="w-3 h-3" />
              ) : (
                <Clock className="w-3 h-3" />
              )}
              {verificationStatus === 'verified'
                ? lang === 'en'
                  ? 'Verified Merchant'
                  : 'सत्यापित विक्रेता'
                : verificationStatus === 'rejected'
                ? lang === 'en'
                  ? 'Verification Rejected'
                  : 'सत्यापन अस्वीकृत'
                : lang === 'en'
                ? 'Pending Admin Verification'
                : 'एडमिन सत्यापन लंबित'}
            </span>
          </div>

          <nav aria-label="Seller Dashboard Navigation" className="flex gap-1 overflow-x-auto no-scrollbar md:block md:space-y-1">
            {sidebarItems.map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setFormNotice('');
                    setFormError('');
                  }}
                  className={`w-auto md:w-full shrink-0 flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? `${activeTheme.primaryBg} ${activeTheme.primaryText} shadow-2xs`
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{lang === 'en' ? item.labelEn : item.labelHi}</span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span className="text-[11px] font-bold tabular-nums opacity-85">
                      ({item.badge})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="md:col-span-8 lg:col-span-9 min-w-0 space-y-4 sm:space-y-5">
          {verificationStatus !== 'verified' && (
            <div className="p-4 rounded-2xl bg-amber-50/95 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-300">
              {lang === 'en'
                ? 'Notice: Your seller business is currently awaiting Admin verification. Once approved by an Admin, you can publish live surplus products.'
                : 'सूचना: आपका विक्रेता खाता एडमिन सत्यापन की प्रतीक्षा में है। एडमिन अनुमोदन के बाद आप उत्पाद प्रकाशित कर सकते हैं।'}
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {lang === 'en' ? 'Business Overview' : 'व्यापार ओवरव्यू'}
                </h1>

                <button
                  type="button"
                  onClick={() => setActiveTab('add_product')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
                >
                  {lang === 'en' ? '+ Add Product' : '+ उत्पाद जोड़ें'}
                </button>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Total / Active Listings' : 'कुल / सक्रिय उत्पाद'}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {totalListings} / {activeListings}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Pending / Total Orders' : 'लंबित / कुल ऑर्डर'}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                    {pendingOrdersCount} / {totalOrdersCount}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Completed Orders' : 'पूर्ण ऑर्डर'}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {completedOrdersCount}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Completed Revenue' : 'कुल कमाई'}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    ₹{completedRevenue}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Available Inventory' : 'उपलब्ध स्टॉक'}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {availableInventory}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Sold Inventory' : 'बिका हुआ स्टॉक'}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {soldInventory}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'add_product' && (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {lang === 'en' ? '+ Add Product' : '+ उत्पाद जोड़ें'}
              </h1>

              {formNotice && (
                <div
                  role="status"
                  className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
                >
                  {formNotice}
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300"
                >
                  {formError}
                </div>
              )}

              <form onSubmit={handleAddProductSubmit} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="seller-prod-title"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Product Title' : 'उत्पाद का नाम'}
                    </label>
                    <input
                      id="seller-prod-title"
                      type="text"
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'e.g., Denim Jeans Pack or Organic Crate'
                          : 'उदा., डेनिम जींस पैक या ऑर्गेनिक क्रेट'
                      }
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="seller-prod-locality"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Ranchi Locality' : 'रांची मोहल्ला'}
                    </label>
                    <select
                      id="seller-prod-locality"
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    >
                      {selectableLocalities.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="seller-prod-desc"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {lang === 'en' ? 'Product Description' : 'उत्पाद विवरण'}
                  </label>
                  <input
                    id="seller-prod-desc"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Pack contents, surplus reason, pickup timings...'
                        : 'पैकेट विवरण, सरप्लस कारण...'
                    }
                    className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                  <div>
                    <label
                      htmlFor="seller-prod-category"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Category' : 'श्रेणी'}
                    </label>
                    <select
                      id="seller-prod-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    >
                      {selectableCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {lang === 'en' ? c.labelEn : c.labelHi}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {lang === 'en' ? 'Unit Mode' : 'यूनिट मोड'}
                    </label>
                    <div
                      role="group"
                      aria-label="Interactive Unit Mode Switch"
                      className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleUnitMode('lot_pieces')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          unitMode === 'lot_pieces'
                            ? `${activeTheme.primaryBg} ${activeTheme.primaryText} shadow-2xs`
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {lang === 'en' ? 'Pieces' : 'पीस'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleUnitMode('weight')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          unitMode === 'weight'
                            ? `${activeTheme.primaryBg} ${activeTheme.primaryText} shadow-2xs`
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {lang === 'en' ? 'Weight (Kg)' : 'वज़न (Kg)'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="seller-unit-selector"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Unit Type' : 'इकाई प्रकार'}
                    </label>
                    <select
                      id="seller-unit-selector"
                      value={unitType}
                      onChange={(e) => setUnitType(e.target.value as UnitType)}
                      className="w-full px-3 py-2.5 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    >
                      {(
                        ['Pieces', 'Lot / Bundle', 'Kg', 'Quintal', 'Box', 'Litre'] as UnitType[]
                      ).map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="seller-unit-qty"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? `Quantity (${unitType})` : `मात्रा (${unitType})`}
                    </label>
                    <input
                      id="seller-unit-qty"
                      type="text"
                      inputMode="numeric"
                      value={unitQuantity}
                      onChange={(e) => setUnitQuantity(sanitizeNumericInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>
                </div>

                {/* Food Safety vs Non-Food Metadata */}
                {isFoodCategory ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/50">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {lang === 'en' ? 'Expiry Date' : 'समाप्ति तिथि'}
                      </label>
                      <input
                        type="date"
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {lang === 'en' ? 'Best-Before Date' : 'बेस्ट-बिफोर तिथि'}
                      </label>
                      <input
                        type="date"
                        value={bestBeforeDate}
                        onChange={(e) => setBestBeforeDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {lang === 'en' ? 'Storage Requirements' : 'भंडारण निर्देश'}
                      </label>
                      <input
                        type="text"
                        value={storageRequirements}
                        onChange={(e) => setStorageRequirements(e.target.value)}
                        placeholder={lang === 'en' ? 'e.g., Refrigerate at 4°C' : 'उदा., ठंडी जगह रखें'}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'en' ? 'Product Age / Batch Note (Optional)' : 'उत्पाद अवधि नोट (वैकल्पिक)'}
                    </label>
                    <input
                      type="text"
                      value={productAgeNote}
                      onChange={(e) => setProductAgeNote(e.target.value)}
                      placeholder={lang === 'en' ? 'e.g., Unused showroom display stock (1 month)' : 'उदा., 1 महीने पुराना नया स्टॉक'}
                      className="w-full px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                )}

                {/* Clean 4-Column Pricing Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div>
                    <label
                      htmlFor="price-purchase-cost"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                    >
                      {lang === 'en' ? 'Purchase Cost (₹)' : 'खरीद लागत (₹)'}
                    </label>
                    <input
                      id="price-purchase-cost"
                      type="text"
                      inputMode="numeric"
                      value={purchaseCostStr}
                      onChange={(e) => setPurchaseCostStr(sanitizeNumericInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="price-retail-mrp"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                    >
                      {lang === 'en' ? 'Retail MRP (₹)' : 'खुदरा MRP (₹)'}
                    </label>
                    <input
                      id="price-retail-mrp"
                      type="text"
                      inputMode="numeric"
                      value={mrpStr}
                      onChange={(e) => setMrpStr(sanitizeNumericInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="price-min-floor"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                    >
                      {lang === 'en' ? 'Min Floor (₹)' : 'न्यूनतम फ्लोर (₹)'}
                    </label>
                    <input
                      id="price-min-floor"
                      type="text"
                      inputMode="numeric"
                      value={minFloorStr}
                      onChange={(e) => setMinFloorStr(sanitizeNumericInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="price-max-ceiling"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                    >
                      {lang === 'en' ? 'Max Ceiling (₹)' : 'अधिकतम सीलिंग (₹)'}
                    </label>
                    <input
                      id="price-max-ceiling"
                      type="text"
                      inputMode="numeric"
                      value={maxCeilingStr}
                      onChange={(e) => setMaxCeilingStr(sanitizeNumericInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>
                </div>

                {/* Smart Price Calculator (Rule-Based AI Engine) */}
                <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {lang === 'en'
                          ? 'Smart Price Calculator (Rule-Based AI)'
                          : 'स्मार्ट कीमत कैलकुलेटर (नियम-आधारित AI)'}
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {lang === 'en'
                        ? `Margin: +${profitMarginPercent}% (+₹${profitAmount})`
                        : `लाभ: +${profitMarginPercent}% (+₹${profitAmount})`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {lang === 'en' ? 'Stock Age' : 'स्टॉक की अवधि'}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: '0-6h', en: '0–6h', hi: '0–6 घंटे' },
                            { id: '12-20h', en: '12–20h', hi: '12–20 घंटे' },
                            { id: '7d', en: '7 Days', hi: '7 दिन' },
                            { id: '1m', en: '1 Month', hi: '1 महीना' },
                            { id: '3m+', en: '3+ Months', hi: '3+ महीने' },
                          ] as { id: InventoryAge; en: string; hi: string }[]
                        ).map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setInventoryAge(a.id)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                              inventoryAge === a.id
                                ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent`
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {lang === 'en' ? a.en : a.hi}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {lang === 'en' ? 'Condition' : 'गुणवत्ता'}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {(['A+', 'A', 'B'] as ConditionGrade[]).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setConditionGrade(g)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                              conditionGrade === g
                                ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent`
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {lang === 'en' ? 'Local Demand' : 'स्थानीय मांग'}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {(['high', 'medium', 'low'] as const).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDemandLevel(d)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border capitalize cursor-pointer ${
                              demandLevel === d
                                ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent`
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-400">{aiExplanation}</p>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 dark:border-slate-700">
                    <p className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                      {lang === 'en'
                        ? `Recommended Selling Price: ₹${recommendedPrice} (${recommendedDiscount}% off MRP)`
                        : `अनुशंसित बिक्री मूल्य: ₹${recommendedPrice} (${recommendedDiscount}% छूट)`}
                    </p>

                    <button
                      type="button"
                      onClick={handleApplyAIPrice}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold shadow-2xs cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
                    >
                      {lang === 'en' ? 'Apply Price' : 'कीमत लागू करें'}
                    </button>
                  </div>
                </div>

                {/* Final Selling Price, Stock Lots, Real Device Photo Upload Box */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                  <div>
                    <label
                      htmlFor="seller-final-price"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Selling Price (₹)' : 'बिक्री मूल्य (₹)'}
                    </label>
                    <input
                      id="seller-final-price"
                      type="text"
                      inputMode="numeric"
                      value={sellingPriceStr}
                      onChange={(e) => setSellingPriceStr(sanitizeNumericInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm font-extrabold rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="seller-stock-lots"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Available Stock' : 'उपलब्ध स्टॉक'}
                    </label>
                    <input
                      id="seller-stock-lots"
                      type="text"
                      inputMode="numeric"
                      value={stockCount}
                      onChange={(e) => setStockCount(sanitizeNumericInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="seller-photo-upload"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Product Photo Upload' : 'उत्पाद फ़ोटो अपलोड'}
                    </label>
                    <div className="flex items-center gap-2.5 p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                      {previewPhoto ? (
                        <img
                          src={previewPhoto}
                          alt="Preview"
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          <Upload className="w-4 h-4 text-slate-500" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0 space-y-1">
                        <input
                          id="seller-photo-upload"
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="block w-full text-[11px] text-slate-600 dark:text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-slate-200 dark:file:bg-slate-700 file:text-slate-800 dark:file:text-slate-100 file:cursor-pointer"
                        />
                        {uploadingPhoto && (
                          <p className="text-[10px] text-amber-600 font-semibold">Uploading...</p>
                        )}
                        <input
                          id="seller-photo-url"
                          type="url"
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          placeholder={
                            lang === 'en'
                              ? 'Or optional https:// URL'
                              : 'या वैकल्पिक https:// लिंक'
                          }
                          className="w-full px-2 py-1 text-[11px] rounded-md bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={uploadingPhoto}
                  className={`px-6 py-2.5 rounded-xl text-sm font-bold shadow-xs cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
                >
                  {lang === 'en' ? '+ Add Product' : '+ उत्पाद जोड़ें'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {lang === 'en' ? 'My Inventory' : 'मेरी इन्वेंट्री'} ({products.length})
                </h1>

                <button
                  type="button"
                  onClick={() => setActiveTab('add_product')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
                >
                  {lang === 'en' ? '+ Add Product' : '+ उत्पाद जोड़ें'}
                </button>
              </div>

              {products.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                    {lang === 'en' ? 'No products listed yet.' : 'अभी कोई उत्पाद सूचीबद्ध नहीं है।'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {products.map((p) => {
                    const fallbackImg = getCategoryFallbackImage(p.category, p.titleEn);
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.imageUrl || fallbackImg}
                            alt={p.titleEn}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              if (e.currentTarget.src !== fallbackImg) {
                                e.currentTarget.src = fallbackImg;
                              }
                            }}
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                              {lang === 'en' ? p.titleEn : p.titleHi}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {p.locality} · {p.unitQuantity} {p.unitType} ·{' '}
                              {lang === 'en' ? `Stock: ${p.stockCount}` : `स्टॉक: ${p.stockCount}`} ·{' '}
                              <span className={p.approved ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
                                {p.status}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-right tabular-nums mr-1">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                              ₹{p.sellingPrice}
                            </p>
                            <p className="text-[11px] text-slate-400 line-through">
                              ₹{p.mrp}
                            </p>
                          </div>

                          {p.status === 'expired' && (
                            <button
                              type="button"
                              onClick={() => backendApi.relistProduct(p.id).then(() => window.location.reload())}
                              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                            >
                              {lang === 'en' ? 'Relist 24h' : '24 घंटे फिर सूचीबद्ध'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenMatches(p.id)}
                            disabled={loadingMatches}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                            {lang === 'en' ? 'AI Matches' : 'AI मैच'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onToggleProductStatus(p.id, p.status === 'active' ? 'paused' : 'active')
                            }
                            aria-label={p.status === 'active' ? 'Pause listing' : 'Resume listing'}
                            className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-600 cursor-pointer"
                          >
                            {p.status === 'active' ? (
                              <PauseCircle className="w-4 h-4" />
                            ) : (
                              <PlayCircle className="w-4 h-4 text-emerald-600" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(p);
                              setEditPrice(String(p.sellingPrice));
                              setEditStock(String(p.stockCount));
                              setEditDesc(p.description || '');
                            }}
                            aria-label={`Edit ${p.titleEn}`}
                            className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-600 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteProduct(p.id)}
                            aria-label={`Delete ${p.titleEn}`}
                            className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Incoming Orders' : 'आने वाले ऑर्डर'} ({orders.length})
              </h1>

              {orders.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  {lang === 'en' ? 'No incoming orders yet.' : 'अभी कोई नया ऑर्डर नहीं है।'}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {orders.map((o) => {
                    const isTerminal = o.status === 'Completed' || o.status === 'Cancelled';
                    return (
                      <div
                        key={o.id}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {o.id}
                            </span>
                            <span className="mx-2 text-slate-400">·</span>
                            <span className="text-xs text-slate-600 dark:text-slate-300">
                              {o.buyerName} ({o.buyerPhone})
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                o.status === 'Completed'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : o.status === 'Cancelled'
                                  ? 'bg-red-100 text-red-600'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {o.status}
                            </span>

                            {!isTerminal && (
                              <select
                                aria-label={`Update status for ${o.id}`}
                                value={o.status}
                                onChange={(e) =>
                                  onUpdateOrderStatus(o.id, e.target.value as OrderStatus)
                                }
                                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer"
                              >
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Processing">Processing</option>
                                <option value="Ready for Pickup">Ready for Pickup</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Reject / Cancel</option>
                              </select>
                            )}
                          </div>
                        </div>

                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {o.items.map((i, idx) => (
                            <div key={idx}>
                              {i.titleEn} × {i.quantity} — ₹{i.unitPrice * i.quantity}
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700 text-xs flex justify-between font-semibold">
                          <span>
                            {o.fulfillmentMode} · {o.deliveryAddress}
                          </span>
                          <span className="tabular-nums">₹{o.totalAmount}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Business Profile' : 'व्यापार प्रोफ़ाइल'}
              </h1>
              <form onSubmit={handleSaveProfile} className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Shop Name' : 'दुकान का नाम'}
                  </label>
                  <input
                    type="text"
                    value={profShopName}
                    onChange={(e) => setProfShopName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'License No.' : 'लाइसेंस नंबर'}
                  </label>
                  <input
                    type="text"
                    value={profLicense}
                    onChange={(e) => setProfLicense(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Pickup Address' : 'पिकअप पता'}
                  </label>
                  <input
                    type="text"
                    value={profAddress}
                    onChange={(e) => setProfAddress(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Business Description' : 'व्यापार विवरण'}
                  </label>
                  <input
                    type="text"
                    value={profDesc}
                    onChange={(e) => setProfDesc(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Mobile Number' : 'मोबाइल नंबर'}
                  </p>
                  <p className="mt-0.5 font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{session.phone}</span>
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Shop Email' : 'दुकान का ईमेल'}
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                    {session.email || session.identifier}
                  </p>
                </div>

                <div className="sm:col-span-2 flex items-center justify-between pt-2">
                  <span className="text-xs font-semibold text-emerald-600">
                    {profSaved ? (lang === 'en' ? 'Profile updated!' : 'प्रोफ़ाइल अपडेट हुई!') : ''}
                  </span>
                  <button
                    type="submit"
                    className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
                  >
                    {lang === 'en' ? 'Save Business Profile' : 'प्रोफ़ाइल सेव करें'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>

      {/* Edit Product Modal */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md max-h-[100dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none p-4 space-y-4 shadow-2xl sm:max-h-[90dvh] sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Edit Product' : 'उत्पाद संपादित करें'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-500">{editingProduct.titleEn}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Selling Price (₹)</label>
                <input
                  type="text"
                  value={editPrice}
                  onChange={(e) => setEditPrice(sanitizeNumericInput(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Count</label>
                <input
                  type="text"
                  value={editStock}
                  onChange={(e) => setEditStock(sanitizeNumericInput(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Description</label>
              <input
                type="text"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AI Buyer Matching Modal */}
      {matchModalData && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-2xl max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none p-4 space-y-4 shadow-2xl sm:max-h-[85dvh] sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  AI Buyer Matches
                </h3>
                <p className="text-xs text-slate-500">
                  {matchModalData.product_title} · Formula: {matchModalData.formula}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMatchModalData(null)}
                className="p-1.5 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {matchModalData.matches.map((m, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {m.buyer_profile_label}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700">
                        {m.buyer_type}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      Score: {m.total_score} / 100
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>C: {m.category_score}</span>
                    <span>L: {m.location_score}</span>
                    <span>Q: {m.quantity_score}</span>
                    <span>P: {m.price_score}</span>
                    <span>Locality: {m.buyer_locality}</span>
                  </div>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 list-disc pl-4 space-y-0.5">
                    {m.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
