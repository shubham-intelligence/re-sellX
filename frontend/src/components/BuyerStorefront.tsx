import React, { useEffect, useState } from 'react';
import {
  Star,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronDown,
  RotateCcw,
  MapPin,
  Sparkles,
} from 'lucide-react';
import {
  COLOR_THEMES,
  PRODUCT_CATEGORIES,
  RANCHI_LOCALITIES,
  getCategoryFallbackImage,
} from '../utils/ranchiData';
import { Language, ThemeId } from '../utils/pricingAndRules';
import { BackendProduct } from '../services/backendApi';
import { ReSellXBoxLeafLoader } from './ReSellXLogo';
import { ProductDetailModal } from './BuyerModals';

export type SortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'discount_desc'
  | 'newest';

interface BuyerStorefrontProps {
  lang: Language;
  theme: ThemeId;
  products: BackendProduct[];
  wishlistIds: string[];
  selectedCategory: string;
  selectedLocality: string;
  searchQuery: string;
  isLoadingCategory: boolean;
  recommendations?: { product: BackendProduct; matchScore: number; reason: string }[];
  onSelectCategory: (cat: string) => void;
  onSelectLocality: (loc: string) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (productId: string) => void;
  onBuyNow: (productId: string) => void;
}

export const BuyerStorefront: React.FC<BuyerStorefrontProps> = ({
  lang,
  theme,
  products,
  wishlistIds,
  selectedCategory,
  selectedLocality,
  searchQuery,
  isLoadingCategory,
  recommendations = [],
  onSelectCategory,
  onSelectLocality,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [minDiscountFilter, setMinDiscountFilter] = useState<number>(0);
  const [minPriceFilter, setMinPriceFilter] = useState<number>(0);
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(5000);
  const [conditionFilter, setConditionFilter] = useState<'All' | 'A+' | 'A' | 'B'>('All');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<
    'All' | 'Self-Pickup' | 'Local Delivery'
  >('All');
  const [showAiMatched, setShowAiMatched] = useState(false);
  const [detailProduct, setDetailProduct] = useState<BackendProduct | null>(null);

  useEffect(() => {
    const openProduct = (event: Event) => {
      const detail = (event as CustomEvent<{ productId: string }>).detail;
      const product = products.find((item) => item.id === detail?.productId);
      if (product) setDetailProduct(product);
    };
    window.addEventListener('resellx-open-product', openProduct);
    return () => window.removeEventListener('resellx-open-product', openProduct);
  }, [products]);

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;

  const filteredProducts = products
    .filter((p) => p.approved && p.stockCount > 0)
    .filter((p) =>
      selectedCategory === 'All Local Deals' ? true : p.category === selectedCategory
    )
    .filter((p) =>
      selectedLocality === 'All Ranchi' ? true : p.locality === selectedLocality
    )
    .filter((p) => p.discountPercent >= minDiscountFilter)
    .filter((p) => p.sellingPrice >= minPriceFilter && p.sellingPrice <= maxPriceFilter)
    .filter((p) => (conditionFilter === 'All' ? true : p.conditionGrade === conditionFilter))
    .filter((p) =>
      fulfillmentFilter === 'All'
        ? true
        : p.fulfillmentTypes.includes(fulfillmentFilter)
    )
    .filter((p) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.titleEn.toLowerCase().includes(q) ||
        p.titleHi.toLowerCase().includes(q) ||
        p.locality.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q)
      );
    });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price_asc') return a.sellingPrice - b.sellingPrice;
    if (sortBy === 'price_desc') return b.sellingPrice - a.sellingPrice;
    if (sortBy === 'discount_desc') return b.discountPercent - a.discountPercent;
    if (sortBy === 'newest') return b.listedAt - a.listedAt;
    return 0;
  });

  const activeFilterCount =
    (selectedCategory !== 'All Local Deals' ? 1 : 0) +
    (selectedLocality !== 'All Ranchi' ? 1 : 0) +
    (minDiscountFilter > 0 ? 1 : 0) +
    (minPriceFilter > 0 ? 1 : 0) +
    (maxPriceFilter < 5000 ? 1 : 0) +
    (conditionFilter !== 'All' ? 1 : 0) +
    (fulfillmentFilter !== 'All' ? 1 : 0);

  const resetFilters = () => {
    onSelectCategory('All Local Deals');
    onSelectLocality('All Ranchi');
    setMinDiscountFilter(0);
    setMinPriceFilter(0);
    setMaxPriceFilter(5000);
    setConditionFilter('All');
    setFulfillmentFilter('All');
  };

  return (
    <main className="relative z-10 w-full max-w-[1360px] mx-auto px-3 sm:px-6 pt-4 sm:pt-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {lang === 'en' ? 'Fresh Deals in Ranchi' : 'रांची में ताज़ा डील्स'}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {recommendations.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAiMatched((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                showAiMatched
                  ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent`
                  : 'bg-white/95 dark:bg-slate-900/95 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'AI Picks' : 'AI सुझाव'}</span>
            </button>
          )}

          {/* 1. Filter Dropdown Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-expanded={isFilterOpen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                {lang === 'en' ? 'Filters' : 'फ़िल्टर'}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>

            {isFilterOpen && (
              <div className="fixed inset-x-3 bottom-3 z-50 max-h-[82dvh] overflow-y-auto p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-3.5 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:mt-2 sm:max-h-[min(80dvh,42rem)] sm:w-96">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {lang === 'en' ? 'Filters' : 'फ़िल्टर'}
                  </span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {lang === 'en' ? 'Reset' : 'रीसेट'}
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {lang === 'en' ? 'Category' : 'श्रेणी'}
                  </label>
                  <select
                    aria-label="Filter Drawer Category"
                    value={selectedCategory}
                    onChange={(e) => onSelectCategory(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {lang === 'en' ? c.labelEn : c.labelHi}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {lang === 'en' ? 'Ranchi Locality' : 'रांची मोहल्ला'}
                  </label>
                  <select
                    aria-label="Filter Drawer Ranchi Locality"
                    value={selectedLocality}
                    onChange={(e) => onSelectLocality(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {RANCHI_LOCALITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc === 'All Ranchi'
                          ? lang === 'en'
                            ? 'All Ranchi'
                            : 'पूरा रांची'
                          : loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'en' ? 'Min Price (₹)' : 'न्यूनतम कीमत (₹)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={minPriceFilter}
                      onChange={(e) => setMinPriceFilter(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'en' ? 'Max Price' : 'अधिकतम कीमत'}
                    </label>
                    <select
                      aria-label="Maximum Price Filter"
                      value={maxPriceFilter}
                      onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value={5000}>{lang === 'en' ? 'Up to ₹5,000' : '₹5,000 तक'}</option>
                      <option value={300}>{lang === 'en' ? 'Under ₹300' : '₹300 के नीचे'}</option>
                      <option value={800}>{lang === 'en' ? 'Under ₹800' : '₹800 के नीचे'}</option>
                      <option value={1500}>{lang === 'en' ? 'Under ₹1,500' : '₹1,500 के नीचे'}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'en' ? 'Min Discount' : 'न्यूनतम छूट'}
                    </label>
                    <select
                      aria-label="Minimum Discount Filter"
                      value={minDiscountFilter}
                      onChange={(e) => setMinDiscountFilter(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value={0}>{lang === 'en' ? 'Any' : 'कोई भी'}</option>
                      <option value={20}>{lang === 'en' ? '20% & above' : '20% और अधिक'}</option>
                      <option value={30}>{lang === 'en' ? '30% & above' : '30% और अधिक'}</option>
                      <option value={35}>{lang === 'en' ? '35% & above' : '35% और अधिक'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {lang === 'en' ? 'Condition Grade' : 'गुणवत्ता ग्रेड'}
                    </label>
                    <select
                      aria-label="Condition Grade Filter"
                      value={conditionFilter}
                      onChange={(e) =>
                        setConditionFilter(e.target.value as 'All' | 'A+' | 'A' | 'B')
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="All">{lang === 'en' ? 'All' : 'सभी'}</option>
                      <option value="A+">Grade A+</option>
                      <option value="A">Grade A</option>
                      <option value="B">Grade B</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {lang === 'en' ? 'Fulfillment' : 'डिलीवरी विकल्प'}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'All', en: 'All', hi: 'सभी' },
                        { id: 'Self-Pickup', en: 'Self-Pickup', hi: 'सेल्फ-पिकअप' },
                        { id: 'Local Delivery', en: 'Delivery', hi: 'लोकल डिलीवरी' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFulfillmentFilter(f.id)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          fulfillmentFilter === f.id
                            ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent`
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {lang === 'en' ? f.en : f.hi}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsFilterOpen(false)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
                  >
                    {lang === 'en' ? 'Apply' : 'लागू करें'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 2. Sort Dropdown */}
          <div className="relative flex items-center">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
            <select
              aria-label="Sort Ranchi Lots"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="appearance-none pl-8 pr-7 py-1.5 rounded-lg text-xs font-semibold bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="featured">
                {lang === 'en' ? 'Sort: Featured' : 'क्रम: प्रमुख'}
              </option>
              <option value="price_asc">
                {lang === 'en' ? 'Price: Low to High' : 'कीमत: कम से ज़्यादा'}
              </option>
              <option value="price_desc">
                {lang === 'en' ? 'Price: High to Low' : 'कीमत: ज़्यादा से कम'}
              </option>
              <option value="discount_desc">
                {lang === 'en' ? 'Highest Discount' : 'अधिकतम छूट'}
              </option>
              <option value="newest">
                {lang === 'en' ? 'Newest First' : 'नवीनतम पहले'}
              </option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 pointer-events-none" />
          </div>

        </div>
      </div>

      {/* Collapsible AI Buyer Matching Strip */}
      {showAiMatched && recommendations.length > 0 && (
        <div className="mb-5 p-4 rounded-2xl bg-white/92 dark:bg-slate-900/92 backdrop-blur-xs border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" />
              {lang === 'en'
                ? 'AI Matched Deals for Your Locality (M = 0.40C + 0.30L + 0.20Q + 0.10P)'
                : 'आपके मोहल्ले के लिए AI मैच्ड डील्स'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recommendations.slice(0, 3).map((rec) => (
              <button
                key={rec.product.id}
                type="button"
                onClick={() => setDetailProduct(rec.product)}
                className="text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-amber-400 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-amber-700 dark:text-amber-400">
                    Match {rec.matchScore}%
                  </span>
                  <span className="text-slate-900 dark:text-white">₹{rec.product.sellingPrice}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white truncate">
                  {lang === 'en' ? rec.product.titleEn : rec.product.titleHi}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {rec.reason}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoadingCategory ? (
        <ReSellXBoxLeafLoader />
      ) : sortedProducts.length === 0 ? (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {lang === 'en'
              ? 'No matching products found.'
              : 'कोई उत्पाद नहीं मिला।'}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className={`mt-3 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
          >
            {lang === 'en' ? 'Reset Filters' : 'फ़िल्टर रीसेट करें'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {sortedProducts.map((product) => {
            const isWishlisted = wishlistIds.includes(product.id);
            const fallbackImg = getCategoryFallbackImage(product.category, product.titleEn);
            return (
              <article
                key={product.id}
                className="group min-w-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div
                    onClick={() => setDetailProduct(product)}
                    className="relative w-full aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden cursor-pointer touch-manipulation"
                  >
                    <img
                      src={product.imageUrl || fallbackImg}
                      alt={lang === 'en' ? product.titleEn : product.titleHi}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (target.src !== fallbackImg) {
                          target.src = fallbackImg;
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />

                    {product.discountPercent > 0 && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold tracking-tight shadow-2xs">
                        {lang === 'en'
                          ? `${product.discountPercent}% off`
                          : `${product.discountPercent}% छूट`}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(product.id);
                      }}
                      aria-label={
                        isWishlisted
                          ? `Remove ${product.titleEn} from Wishlist`
                          : `Save ${product.titleEn} to Wishlist`
                      }
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shadow-2xs hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          isWishlisted
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-slate-500 dark:text-slate-300'
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    onClick={() => setDetailProduct(product)}
                    className="p-2.5 pb-2 space-y-1 cursor-pointer"
                  >
                    <h2
                      title={lang === 'en' ? product.titleEn : product.titleHi}
                      className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate"
                    >
                      {lang === 'en' ? product.titleEn : product.titleHi}
                    </h2>

                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                      <span className="truncate">{product.locality}</span>
                    </p>

                    <div className="pt-0.5 flex items-baseline gap-1.5 tabular-nums">
                      <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        ₹{product.sellingPrice}
                      </span>
                      <span className="text-[11px] text-slate-400 line-through">
                        ₹{product.mrp}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-2.5 pb-2.5 pt-0.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAddToCart(product.id)}
                    className="py-1.5 px-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'en' ? 'Add' : 'जोड़ें'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyNow(product.id)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
                  >
                    {lang === 'en' ? 'Buy' : 'खरीदें'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ProductDetailModal
        product={detailProduct}
        lang={lang}
        theme={theme}
        onClose={() => setDetailProduct(null)}
        onAddToCart={onAddToCart}
        onBuyNow={onBuyNow}
      />
    </main>
  );
};
