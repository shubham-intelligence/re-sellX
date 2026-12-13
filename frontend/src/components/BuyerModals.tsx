import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Trash2,
  Plus,
  Minus,
  MapPin,
  Phone,
  Truck,
  Store,
  CheckCircle2,
  AlertTriangle,
  ShoppingBag,
  Star,
  Upload,
  User,
  Package,
  PlusCircle,
  LogOut,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import {
  COLOR_THEMES,
  PRODUCT_CATEGORIES,
  RANCHI_LOCALITIES,
  getCategoryFallbackImage,
} from '../utils/ranchiData';
import {
  isWithinCancellationWindow,
  Language,
  sanitizeNumericInput,
  ThemeId,
  UnitMode,
  UnitType,
  validateCancellationInput,
} from '../utils/pricingAndRules';
import {
  backendApi,
  BackendOrder,
  BackendProduct,
  CartItemView,
  NewProductPayload,
  ReviewItem,
  UserSession,
} from '../services/backendApi';

const useModalScrollLock = (isOpen: boolean) => {
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);
};

const CANCELLATION_REASONS = [
  {
    en: 'Ordered wrong quantity or lot size by mistake',
    hi: 'गलती से गलत मात्रा या लॉट साइज ऑर्डर हो गया',
  },
  {
    en: 'Switching from Local Delivery to Self-Pickup in Ranchi',
    hi: 'रांची में लोकल डिलीवरी के बजाय सेल्फ-पिकअप करना है',
  },
  {
    en: 'Found another locality seller closer to my home',
    hi: 'घर के पास किसी दूसरे मोहल्ले का विक्रेता मिल गया',
  },
  {
    en: 'Change in home/event requirement',
    hi: 'घर या कार्यक्रम की ज़रूरत बदल गई है',
  },
];

interface CartCheckoutModalProps {
  isOpen: boolean;
  lang: Language;
  theme: ThemeId;
  cart: CartItemView[];
  defaultBuyerName: string;
  defaultBuyerPhone: string;
  defaultLocality: string;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onClearCart: () => void;
  onPlaceOrder: (params: {
    fulfillmentMode: 'Self-Pickup' | 'Local Delivery';
    paymentMethod: 'Cash on Pickup' | 'Simulated Checkout';
    buyerName: string;
    buyerPhone: string;
    deliveryLocality: string;
    deliveryAddress: string;
  }) => Promise<void> | void;
}

export const CartCheckoutModal: React.FC<CartCheckoutModalProps> = ({
  isOpen,
  lang,
  theme,
  cart,
  defaultBuyerName,
  defaultBuyerPhone,
  defaultLocality,
  onClose,
  onUpdateQty,
  onPlaceOrder,
}) => {
  useModalScrollLock(isOpen);
  const [fulfillmentMode, setFulfillmentMode] = useState<'Self-Pickup' | 'Local Delivery'>(
    'Self-Pickup'
  );
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Pickup' | 'Simulated Checkout'>(
    'Cash on Pickup'
  );
  const [buyerName, setBuyerName] = useState(defaultBuyerName || '');
  const [buyerPhone, setBuyerPhone] = useState(defaultBuyerPhone || '');
  const [deliveryLocality, setDeliveryLocality] = useState(
    defaultLocality && defaultLocality !== 'All Ranchi' ? defaultLocality : 'Lalpur'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (defaultBuyerName) setBuyerName(defaultBuyerName);
    if (defaultBuyerPhone) setBuyerPhone(defaultBuyerPhone);
    if (defaultLocality && defaultLocality !== 'All Ranchi') setDeliveryLocality(defaultLocality);
  }, [defaultBuyerName, defaultBuyerPhone, defaultLocality]);

  if (!isOpen) return null;

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const selectableLocalities = RANCHI_LOCALITIES.filter((l) => l !== 'All Ranchi');

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.sellingPrice * item.quantity,
    0
  );
  const deliveryFee = fulfillmentMode === 'Local Delivery' ? 30 : 0;
  const totalAmount = subtotal + deliveryFee;

  const primarySeller = cart[0]?.product;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (cart.length === 0) return;

    if (!buyerName.trim() || !buyerPhone.trim()) {
      setFormError(
        lang === 'en'
          ? 'Please enter your name and mobile number.'
          : 'कृपया अपना नाम और मोबाइल नंबर दर्ज करें।'
      );
      return;
    }

    if (fulfillmentMode === 'Local Delivery' && !deliveryAddress.trim()) {
      setFormError(
        lang === 'en'
          ? 'Please enter your Ranchi delivery address.'
          : 'कृपया अपना रांची डिलीवरी पता दर्ज करें।'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onPlaceOrder({
        fulfillmentMode,
        paymentMethod,
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        deliveryLocality,
        deliveryAddress: deliveryAddress.trim(),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Cart and Checkout' : 'कार्ट और चेकआउट'}
      className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none shadow-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-h-[90dvh] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-slate-700 dark:text-slate-200" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Cart & Checkout' : 'कार्ट और चेकआउट'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cart Modal"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Your cart is empty.' : 'आपका कार्ट खाली है।'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleCheckoutSubmit} className="mt-4 space-y-5" noValidate>
            <div className="space-y-3">
              {cart.map(({ productId, quantity, product }) => {
                const fallbackImg = getCategoryFallbackImage(product.category, product.titleEn);
                const atStockLimit = quantity >= product.stockCount;
                return (
                  <div
                    key={productId}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={product.imageUrl || fallbackImg}
                        alt={lang === 'en' ? product.titleEn : product.titleHi}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (e.currentTarget.src !== fallbackImg) {
                            e.currentTarget.src = fallbackImg;
                          }
                        }}
                        className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-200"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white break-words">
                          {lang === 'en' ? product.titleEn : product.titleHi}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {product.locality} · ₹{product.sellingPrice} / {product.unitQuantity}{' '}
                          {product.unitType} · {lang === 'en' ? `Stock: ${product.stockCount}` : `स्टॉक: ${product.stockCount}`}
                        </p>
                      </div>
                    </div>

                    <div className="ml-auto flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(productId, quantity - 1)}
                        aria-label={`Decrease quantity of ${product.titleEn}`}
                        className="h-10 w-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={atStockLimit}
                        onClick={() => onUpdateQty(productId, quantity + 1)}
                        aria-label={`Increase quantity of ${product.titleEn}`}
                        className="h-10 w-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(productId, 0)}
                        aria-label={`Remove ${product.titleEn}`}
                        className="h-10 w-10 flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                {lang === 'en' ? 'Fulfillment Option' : 'पूर्ति विकल्प चुनें'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillmentMode('Self-Pickup')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    fulfillmentMode === 'Self-Pickup'
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 ring-1 ring-amber-500'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      <Store className="w-4 h-4 text-amber-600" />
                      {lang === 'en' ? 'Self-Pickup from Seller' : 'विक्रेता से सेल्फ-पिकअप'}
                    </span>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      ₹0
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFulfillmentMode('Local Delivery')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    fulfillmentMode === 'Local Delivery'
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 ring-1 ring-amber-500'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      <Truck className="w-4 h-4 text-amber-600" />
                      {lang === 'en' ? 'Local Delivery' : 'लोकल डिलीवरी'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      ₹30
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {fulfillmentMode === 'Self-Pickup' && primarySeller ? (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {lang === 'en' ? 'Pickup Address:' : 'पिकअप पता:'}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    <strong>{primarySeller.sellerName}</strong> —{' '}
                    {primarySeller.sellerLocalityAddress}
                  </span>
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{primarySeller.sellerPhone}</span>
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-delivery-locality"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Ranchi Locality' : 'रांची मोहल्ला'}
                    </label>
                    <select
                      id="checkout-delivery-locality"
                      value={deliveryLocality}
                      onChange={(e) => setDeliveryLocality(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      {selectableLocalities.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-delivery-address"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Delivery Address' : 'डिलीवरी पता'}
                    </label>
                    <input
                      id="checkout-delivery-address"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'Flat / House No., Landmark'
                          : 'मकान / फ्लैट नंबर, लैंडमार्क'
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === 'en'
                  ? 'Settlement Method (MVP — No Online Payment Processed)'
                  : 'भुगतान विकल्प (MVP — कैश ऑन पिकअप / सिम्युलेटेड)'}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {(['Cash on Pickup', 'Simulated Checkout'] as const).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                      paymentMethod === pm
                        ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent`
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="checkout-buyer-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  {lang === 'en' ? 'Your Name' : 'आपका नाम'}
                </label>
                <input
                  id="checkout-buyer-name"
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder={lang === 'en' ? 'Full name' : 'पूरा नाम'}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-buyer-phone"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  {lang === 'en' ? 'Mobile Number' : 'मोबाइल नंबर'}
                </label>
                <input
                  id="checkout-buyer-phone"
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="+91 98351 XXXXX"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {formError}
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{lang === 'en' ? 'Subtotal' : 'उप-योग'}</span>
                <span className="font-semibold tabular-nums">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{lang === 'en' ? 'Delivery Fee' : 'डिलीवरी शुल्क'}</span>
                <span className="font-semibold tabular-nums">₹{deliveryFee}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-1">
                <span>{lang === 'en' ? 'Total Payable' : 'कुल राशि'}</span>
                <span className="tabular-nums">₹{totalAmount}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3 px-4 rounded-xl text-sm font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60 ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
            >
              {submitting
                ? lang === 'en'
                  ? 'Placing Order...'
                  : 'ऑर्डर हो रहा है...'
                : lang === 'en'
                ? `Place Order (${paymentMethod}) • ₹${totalAmount}`
                : `ऑर्डर करें (${paymentMethod}) • ₹${totalAmount}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

interface WishlistModalProps {
  isOpen: boolean;
  lang: Language;
  theme: ThemeId;
  wishlistIds: string[];
  products: BackendProduct[];
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onMoveToCart: (productId: string) => void;
}

export const WishlistModal: React.FC<WishlistModalProps> = ({
  isOpen,
  lang,
  theme,
  wishlistIds,
  products,
  onClose,
  onToggleWishlist,
  onMoveToCart,
}) => {
  useModalScrollLock(isOpen);
  if (!isOpen) return null;
  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const items = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'My Wishlist' : 'मेरी विशलिस्ट'}
      className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-xl max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none shadow-2xl p-4 sm:max-h-[85dvh] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'My Wishlist' : 'मेरी विशलिस्ट'} ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Wishlist Modal"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {lang === 'en' ? 'Your wishlist is empty.' : 'आपकी विशलिस्ट खाली है।'}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {items.map((item) => {
              const fallbackImg = getCategoryFallbackImage(item.category, item.titleEn);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.imageUrl || fallbackImg}
                      alt={item.titleEn}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (e.currentTarget.src !== fallbackImg) {
                          e.currentTarget.src = fallbackImg;
                        }
                      }}
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {lang === 'en' ? item.titleEn : item.titleHi}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.locality} · ₹{item.sellingPrice}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMoveToCart(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
                    >
                      {lang === 'en' ? 'Add to Cart' : 'कार्ट में जोड़ें'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(item.id)}
                      aria-label={`Remove ${item.titleEn} from Wishlist`}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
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
    </div>
  );
};

interface OrdersModalProps {
  isOpen: boolean;
  lang: Language;
  theme: ThemeId;
  orders: BackendOrder[];
  onClose: () => void;
  onConfirmCancelOrder: (orderId: string, reason: string, reviewText: string) => Promise<void> | void;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({
  isOpen,
  lang,
  theme,
  orders,
  onClose,
  onConfirmCancelOrder,
}) => {
  useModalScrollLock(isOpen);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [cancelStep, setCancelStep] = useState<1 | 2>(1);
  const [selectedReason, setSelectedReason] = useState<string>(CANCELLATION_REASONS[0].en);
  const [reviewText, setReviewText] = useState<string>('');
  const [cancelError, setCancelError] = useState<string>('');

  if (!isOpen) return null;
  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;

  const startCancellation = (orderId: string) => {
    setCancellingOrderId(orderId);
    setCancelStep(1);
    setSelectedReason(
      lang === 'en' ? CANCELLATION_REASONS[0].en : CANCELLATION_REASONS[0].hi
    );
    setReviewText('');
    setCancelError('');
  };

  const handleStep1Proceed = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCancellationInput(selectedReason, reviewText);
    if (!validation.valid) {
      setCancelError(
        (lang === 'en' ? validation.errorEn : validation.errorHi) ||
          'Invalid input'
      );
      return;
    }
    setCancelError('');
    setCancelStep(2);
  };

  const handleStep2FinalCancel = async () => {
    if (!cancellingOrderId) return;
    try {
      await onConfirmCancelOrder(cancellingOrderId, selectedReason, reviewText.trim());
      setCancellingOrderId(null);
      setCancelStep(1);
      setReviewText('');
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'Unable to cancel order.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'My Orders' : 'मेरे ऑर्डर'}
      className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none shadow-2xl p-4 sm:max-h-[90dvh] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'en' ? 'My Orders' : 'मेरे ऑर्डर'} ({orders.length})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Orders Modal"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cancellingOrderId ? (
          <div className="mt-5 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
            {cancelStep === 1 ? (
              <form onSubmit={handleStep1Proceed} className="space-y-4" noValidate>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {lang === 'en' ? 'Order Cancellation' : 'ऑर्डर रद्द करें'}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">
                    #{cancellingOrderId}
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="cancel-reason-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Select Cancellation Reason'
                      : 'कैंसिल करने का कारण चुनें'}
                  </label>
                  <select
                    id="cancel-reason-select"
                    value={selectedReason}
                    onChange={(e) => setSelectedReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {CANCELLATION_REASONS.map((r, idx) => {
                      const val = lang === 'en' ? r.en : r.hi;
                      return (
                        <option key={idx} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="cancel-review-textarea"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {lang === 'en'
                        ? 'Cancellation Note (Min 15 characters)'
                        : 'रद्द करने का विवरण (कम से कम 15 अक्षर)'}
                    </label>
                    <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
                      {reviewText.length} / 1000
                    </span>
                  </div>
                  <textarea
                    id="cancel-review-textarea"
                    rows={4}
                    maxLength={1000}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value.slice(0, 1000))}
                    placeholder={
                      lang === 'en'
                        ? 'Enter reason for cancelling this order (minimum 15 characters)...'
                        : 'यह ऑर्डर रद्द करने का कारण लिखें (कम से कम 15 अक्षर)...'
                    }
                    className="w-full p-3 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>

                {cancelError && (
                  <div
                    role="alert"
                    className="px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs font-medium text-red-700 dark:text-red-300"
                  >
                    {cancelError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCancellingOrderId(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {lang === 'en' ? 'Keep Order' : 'वापस जाएं'}
                  </button>
                  <button
                    type="submit"
                    className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
                  >
                    {lang === 'en' ? 'Continue' : 'आगे बढ़ें'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {lang === 'en'
                        ? 'Confirm Order Cancellation?'
                        : 'क्या आप यह ऑर्डर रद्द करना चाहते हैं?'}
                    </h3>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                  <p>
                    <strong>{lang === 'en' ? 'Reason:' : 'कारण:'}</strong> {selectedReason}
                  </p>
                  <p>
                    <strong>{lang === 'en' ? 'Note:' : 'विवरण:'}</strong> {reviewText}
                  </p>
                </div>

                {cancelError && (
                  <div role="alert" className="px-3 py-2 rounded-lg bg-red-50 text-xs text-red-700">
                    {cancelError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCancelStep(1)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {lang === 'en' ? 'Go Back' : 'पीछे जाएं'}
                  </button>
                  <button
                    type="button"
                    onClick={handleStep2FinalCancel}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                  >
                    {lang === 'en' ? 'Confirm Cancel' : 'हाँ, ऑर्डर रद्द करें'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {lang === 'en' ? 'No orders yet.' : 'अभी कोई ऑर्डर नहीं है।'}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => {
              const within4Hours = isWithinCancellationWindow(order.placedAt);
              const cancellableStatus = order.status === 'Pending' || order.status === 'Confirmed';
              return (
                <div
                  key={order.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {order.id}
                      </span>
                      <span className="mx-2 text-slate-400">·</span>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {order.fulfillmentMode} · {order.paymentMethod}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        order.status === 'Completed'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                          : order.status === 'Cancelled'
                          ? 'bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300"
                      >
                        <span>
                          {lang === 'en' ? item.titleEn : item.titleHi} × {item.quantity}
                        </span>
                        <span className="font-semibold tabular-nums">
                          ₹{item.unitPrice * item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-slate-600 dark:text-slate-400">
                      <span>{order.sellerName} · {order.deliveryAddress}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        ₹{order.totalAmount}
                      </span>
                      <button
                        type="button"
                        onClick={() => backendApi.downloadInvoice(order.id).catch(() => undefined)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                      >
                        {lang === 'en' ? 'Download Invoice' : 'इनवॉइस डाउनलोड'}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        {lang === 'en' ? 'Print Invoice' : 'इनवॉइस प्रिंट'}
                      </button>

                      {cancellableStatus &&
                        (within4Hours ? (
                          <button
                            type="button"
                            onClick={() => startCancellation(order.id)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100 cursor-pointer"
                          >
                            {lang === 'en' ? 'Cancel Order' : 'ऑर्डर रद्द करें'}
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed">
                            {lang === 'en'
                              ? 'Cancellation Closed'
                              : 'रद्द करने का समय समाप्त'}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

interface SellAsIndividualModalProps {
  isOpen: boolean;
  lang: Language;
  theme: ThemeId;
  onClose: () => void;
  onAddIndividualProduct: (input: NewProductPayload) => Promise<void> | void;
}

export const SellAsIndividualModal: React.FC<SellAsIndividualModalProps> = ({
  isOpen,
  lang,
  theme,
  onClose,
  onAddIndividualProduct,
}) => {
  const [titleEn, setTitleEn] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Fashion, Apparel & Garments');
  const [locality, setLocality] = useState('Lalpur');
  const [unitMode, setUnitMode] = useState<UnitMode>('lot_pieces');
  const [unitType, setUnitType] = useState<UnitType>('Pieces');
  const [unitQuantity, setUnitQuantity] = useState('1');
  const [sellingPrice, setSellingPrice] = useState('450');
  const [mrp, setMrp] = useState('750');
  const [sellerName, setSellerName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [uploadedUrl, setUploadedUrl] = useState<string>('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const selectableLocalities = RANCHI_LOCALITIES.filter((l) => l !== 'All Ranchi');
  const selectableCategories = PRODUCT_CATEGORIES.filter((c) => c.id !== 'All Local Deals');

  const handleUnitModeToggle = (nextMode: UnitMode) => {
    setUnitMode(nextMode);
    setUnitType(nextMode === 'lot_pieces' ? 'Pieces' : 'Kg');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const res = await backendApi.uploadImage(file);
      setUploadedUrl(res.relativeUrl || res.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!titleEn.trim() || !sellingPrice || !mrp || !sellerName.trim() || !sellerPhone.trim()) {
      setErrorMsg(
        lang === 'en'
          ? 'Please fill in item title, price, MRP, your name, and contact number.'
          : 'कृपया सामान का नाम, कीमत, MRP, अपना नाम और मोबाइल नंबर भरें।'
      );
      return;
    }

    const finalImage =
      uploadedUrl ||
      imageUrl.trim() ||
      getCategoryFallbackImage(category, titleEn.trim());

    try {
      await onAddIndividualProduct({
        titleEn: titleEn.trim(),
        titleHi: titleEn.trim(),
        description: description.trim(),
        category,
        locality,
        sellingPrice: Number(sellingPrice),
        mrp: Math.max(Number(sellingPrice), Number(mrp)),
        unitMode,
        unitType,
        unitQuantity: Number(unitQuantity) || 1,
        stockCount: 1,
        sellerName: sellerName.trim(),
        sellerLocalityAddress: `${locality}, Ranchi`,
        sellerPhone: sellerPhone.trim(),
        imageUrl: finalImage,
        isIndividualSeller: true,
      });
      setTitleEn('');
      setDescription('');
      setUploadedUrl('');
      setImageUrl('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to list product.');
    }
  };

  const previewImageSrc =
    uploadedUrl ||
    (imageUrl.trim().startsWith('http') ? imageUrl.trim() : '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Seller Listing' : 'विक्रेता सूची'}
      className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none shadow-2xl p-4 sm:max-h-[90dvh] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'en' ? 'Seller Listing' : 'विक्रेता सूची'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sell Modal"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
          <div>
            <label
              htmlFor="ind-item-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              {lang === 'en' ? 'Product Title' : 'सामान का नाम'}
            </label>
            <input
              id="ind-item-title"
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'e.g., Denim Jeans or Study Table'
                  : 'उदा., डेनिम जींस या स्टडी टेबल'
              }
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div>
            <label
              htmlFor="ind-item-desc"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              {lang === 'en' ? 'Short Description (Optional)' : 'संक्षिप्त विवरण (वैकल्पिक)'}
            </label>
            <input
              id="ind-item-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={lang === 'en' ? 'Condition, brand, or pickup notes' : 'स्थिति या पिकअप विवरण'}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ind-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Category' : 'श्रेणी'}
              </label>
              <select
                id="ind-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              >
                {selectableCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'en' ? c.labelEn : c.labelHi}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ind-locality"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Ranchi Locality' : 'रांची मोहल्ला'}
              </label>
              <select
                id="ind-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              >
                {selectableLocalities.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'en' ? 'Unit Mode' : 'यूनिट मोड'}
              </label>
              <div className="grid grid-cols-2 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => handleUnitModeToggle('lot_pieces')}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer ${
                    unitMode === 'lot_pieces'
                      ? 'bg-white dark:bg-slate-900 shadow-2xs text-slate-900 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  {lang === 'en' ? 'Pieces' : 'पीस'}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitModeToggle('weight')}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer ${
                    unitMode === 'weight'
                      ? 'bg-white dark:bg-slate-900 shadow-2xs text-slate-900 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  {lang === 'en' ? 'Weight' : 'वज़न'}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="ind-unit-type"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Unit' : 'इकाई'}
              </label>
              <select
                id="ind-unit-type"
                value={unitType}
                onChange={(e) => setUnitType(e.target.value as UnitType)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              >
                {(unitMode === 'lot_pieces'
                  ? (['Pieces', 'Lot / Bundle', 'Box'] as UnitType[])
                  : (['Kg', 'Quintal', 'Litre'] as UnitType[])
                ).map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ind-unit-qty"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Quantity' : 'मात्रा'}
              </label>
              <input
                id="ind-unit-qty"
                type="text"
                inputMode="numeric"
                value={unitQuantity}
                onChange={(e) => setUnitQuantity(sanitizeNumericInput(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ind-selling-price"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Selling Price (₹)' : 'बिक्री मूल्य (₹)'}
              </label>
              <input
                id="ind-selling-price"
                type="text"
                inputMode="numeric"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(sanitizeNumericInput(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label
                htmlFor="ind-mrp"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'MRP (₹)' : 'MRP (₹)'}
              </label>
              <input
                id="ind-mrp"
                type="text"
                inputMode="numeric"
                value={mrp}
                onChange={(e) => setMrp(sanitizeNumericInput(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ind-seller-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Your Name' : 'आपका नाम'}
              </label>
              <input
                id="ind-seller-name"
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder={lang === 'en' ? 'Full name' : 'पूरा नाम'}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label
                htmlFor="ind-seller-phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Mobile Number' : 'मोबाइल नंबर'}
              </label>
              <input
                id="ind-seller-phone"
                type="tel"
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="+91 98351 XXXXX"
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {lang === 'en' ? 'Product Photo Upload' : 'उत्पाद फ़ोटो अपलोड करें'}
            </label>
            <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50">
              {previewImageSrc ? (
                <img
                  src={previewImageSrc}
                  alt="Preview"
                  className="w-14 h-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-lg bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5 text-slate-500" />
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-1.5">
                <input
                  id="ind-photo-file"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-200 dark:file:bg-slate-700 file:text-slate-800 dark:file:text-slate-100 file:cursor-pointer"
                />
                {uploadingPhoto && (
                  <p className="text-[11px] text-amber-600 font-semibold">Uploading photo...</p>
                )}
                <input
                  id="ind-image-url"
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Or paste optional https:// photo URL'
                      : 'या वैकल्पिक https:// फ़ोटो लिंक पेस्ट करें'
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={uploadingPhoto}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold shadow-xs cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
          >
            {lang === 'en' ? '+ Add Product' : '+ उत्पाद जोड़ें'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface AccountModalProps {
  isOpen: boolean;
  lang: Language;
  theme: ThemeId;
  session: UserSession;
  ordersCount: number;
  wishlistCount: number;
  onClose: () => void;
  onUpdateProfile: (updates: Record<string, string | undefined>) => Promise<void> | void;
  onOpenOrders: () => void;
  onOpenWishlist: () => void;
  onLogout: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  lang,
  theme,
  session,
  ordersCount,
  wishlistCount,
  onClose,
  onUpdateProfile,
  onOpenOrders,
  onOpenWishlist,
  onLogout,
}) => {
  useModalScrollLock(isOpen);
  const [name, setName] = useState(session.shopName || session.name || '');
  const [phone, setPhone] = useState(session.phone || '');
  const [locality, setLocality] = useState(
    session.locality && session.locality !== 'All Ranchi' ? session.locality : 'Kanke Road'
  );
  const [address, setAddress] = useState(session.pickupAddress || '');
  const [savedNotice, setSavedNotice] = useState(false);

  const [showChangePw, setShowChangePw] = useState(false);
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    setName(session.shopName || session.name || '');
    setPhone(session.phone || '');
    setLocality(
      session.locality && session.locality !== 'All Ranchi' ? session.locality : 'Kanke Road'
    );
    setAddress(session.pickupAddress || '');
  }, [session]);

  if (!isOpen) return null;

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const selectableLocalities = RANCHI_LOCALITIES.filter((l) => l !== 'All Ranchi');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      full_name: name.trim() || session.full_name,
      ...(session.role === 'seller' ? { shop_name: name.trim() || session.shopName } : {}),
      mobile: phone.trim() || session.phone,
      locality,
      ...(session.role === 'seller'
        ? { pickup_address: address.trim() }
        : { address: address.trim() }),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwMsg('');
    if (!currPw || newPw.length < 6) {
      setPwError(lang === 'en' ? 'New password must be at least 6 characters.' : 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।');
      return;
    }
    try {
      await backendApi.changePassword(currPw, newPw);
      setPwMsg(lang === 'en' ? 'Password updated.' : 'पासवर्ड अपडेट हो गया।');
      setCurrPw('');
      setNewPw('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Unable to change password.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'My Account' : 'मेरा अकाउंट'}
      className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none shadow-2xl p-4 space-y-5 sm:max-h-[90dvh] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'My Account' : 'मेरा अकाउंट'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Account Modal"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="acc-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Full Name / Shop Name' : 'पूरा नाम / दुकान का नाम'}
              </label>
              <input
                id="acc-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label
                htmlFor="acc-phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Mobile Number' : 'मोबाइल नंबर'}
              </label>
              <input
                id="acc-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="acc-locality"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Ranchi Locality' : 'रांची मोहल्ला'}
              </label>
              <select
                id="acc-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              >
                {selectableLocalities.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="acc-address"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {lang === 'en' ? 'Ranchi Address' : 'रांची का पता'}
              </label>
              <input
                id="acc-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={
                  lang === 'en' ? 'House / Shop No., Road' : 'मकान / दुकान नंबर, रोड'
                }
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            {savedNotice ? (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Profile saved' : 'प्रोफ़ाइल सेव हो गई'}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setShowChangePw((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Change Password' : 'पासवर्ड बदलें'}
              </button>
            )}
            <button
              type="submit"
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
            >
              {lang === 'en' ? 'Save Profile' : 'प्रोफ़ाइल सेव करें'}
            </button>
          </div>
        </form>

        {showChangePw && (
          <form
            onSubmit={handleChangePassword}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
          >
            <input
              type="password"
              value={currPw}
              onChange={(e) => setCurrPw(e.target.value)}
              placeholder={lang === 'en' ? 'Current password' : 'वर्तमान पासवर्ड'}
              className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder={lang === 'en' ? 'New password (min 6 chars)' : 'नया पासवर्ड (न्यूनतम 6 अक्षर)'}
              className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
            {pwError && <p className="text-xs text-red-600 font-medium">{pwError}</p>}
            {pwMsg && <p className="text-xs text-emerald-600 font-medium">{pwMsg}</p>}
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
            >
              {lang === 'en' ? 'Update Password' : 'पासवर्ड बदलें'}
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenOrders();
            }}
            className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-600" />
              {lang === 'en' ? 'My Orders' : 'मेरे ऑर्डर'}
            </span>
            <span className="tabular-nums">({ordersCount})</span>
          </button>

          {session.role === 'buyer' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWishlist();
                }}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  {lang === 'en' ? 'My Wishlist' : 'मेरी विशलिस्ट'}
                </span>
                <span className="tabular-nums">({wishlistCount})</span>
              </button>

            </>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="flex items-center gap-2 p-3 rounded-xl bg-red-50/80 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900/60 hover:bg-red-100/80 text-xs font-bold text-red-700 dark:text-red-300 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{lang === 'en' ? 'Logout' : 'लॉगआउट'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ProductDetailModalProps {
  product: BackendProduct | null;
  lang: Language;
  theme: ThemeId;
  onClose: () => void;
  onAddToCart: (productId: string) => void;
  onBuyNow: (productId: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  lang,
  theme,
  onClose,
  onAddToCart,
  onBuyNow,
}) => {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    if (!product?.sellerId) return;
    backendApi
      .getSellerReviews(product.sellerId)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [product?.sellerId]);

  useEffect(() => {
    if (!product) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [product, onClose]);

  if (!product) return null;

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const fallbackImg = getCategoryFallbackImage(product.category, product.titleEn);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product.sellerId || !comment.trim()) return;
    try {
      const created = await backendApi.createReview({
        seller_id: product.sellerId,
        rating,
        comment: comment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setComment('');
      setReviewMsg(lang === 'en' ? 'Review submitted!' : 'समीक्षा सबमिट की गई!');
      setTimeout(() => setReviewMsg(''), 2500);
    } catch {
      // ignore
    }
  };

  return createPortal((
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.titleEn}
      className="fixed inset-0 z-[1000] flex items-stretch justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl sm:my-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product detail"
          title="Close"
          className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-[1001] flex h-12 w-12 items-center justify-center rounded-full bg-white dark:bg-slate-800 border-2 border-emerald-500 text-slate-950 dark:text-white shadow-2xl hover:bg-emerald-50 dark:hover:bg-slate-700 active:scale-95 cursor-pointer"
        >
          <X className="w-6 h-6 stroke-[3]" aria-hidden="true" />
        </button>
        <div className="w-full h-[100dvh] max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none shadow-2xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(4.5rem,calc(env(safe-area-inset-top)+4rem))] space-y-5 sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl sm:border sm:p-6">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {product.category}
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">
              {lang === 'en' ? product.titleEn : product.titleHi}
            </h2>
          </div>
          <div aria-hidden="true" className="w-11 shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
            <img
              src={product.imageUrl || fallbackImg}
              alt={product.titleEn}
              referrerPolicy="no-referrer"
              onError={(e) => {
                if (e.currentTarget.src !== fallbackImg) e.currentTarget.src = fallbackImg;
              }}
              className="w-full h-full object-cover"
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-extrabold">
                {product.discountPercent}% off
              </span>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                ₹{product.sellingPrice}
              </span>
              <span className="text-sm text-slate-400 line-through">₹{product.mrp}</span>
              <span className="text-xs font-semibold text-slate-500">
                / {product.unitQuantity} {product.unitType}
              </span>
            </div>

            {product.description && (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {product.description}
              </p>
            )}
            <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-semibold">{lang === 'en' ? 'Location:' : 'स्थान:'}</span>
              {product.locality}, Ranchi, Jharkhand
            </p>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
              <p className="flex items-center justify-between">
                <span className="text-slate-500">{lang === 'en' ? 'Available Stock' : 'उपलब्ध स्टॉक'}</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {product.stockCount} {lang === 'en' ? 'lots' : 'लॉट'}
                </span>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-slate-500">{lang === 'en' ? 'Condition & Age' : 'गुणवत्ता और अवधि'}</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Grade {product.conditionGrade} · {product.inventoryAge}
                </span>
              </p>
              {product.isFood && (product.expiryDate || product.storageRequirements) && (
                <>
                  {product.expiryDate && (
                    <p className="flex items-center justify-between">
                      <span className="text-slate-500">{lang === 'en' ? 'Expiry Date' : 'समाप्ति तिथि'}</span>
                      <span className="font-bold text-amber-700 dark:text-amber-400">{product.expiryDate}</span>
                    </p>
                  )}
                  {product.storageRequirements && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {product.storageRequirements}
                    </p>
                  )}
                </>
              )}
              {!product.isFood && product.productAgeNote && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{product.productAgeNote}</p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-amber-600" />
                  {product.sellerName}
                </span>
                {product.sellerVerified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" />
                {product.sellerLocalityAddress}
              </p>
              <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Phone className="w-3 h-3 shrink-0" />
                {product.sellerPhone}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product.id);
                  onClose();
                }}
                className="py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                {lang === 'en' ? 'Add to Cart' : 'कार्ट में जोड़ें'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBuyNow(product.id);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
              >
                {lang === 'en' ? 'Buy Now' : 'अभी खरीदें'}
              </button>
            </div>
          </div>
        </div>

        {product.sellerBusinessId && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Seller Reviews' : 'विक्रेता समीक्षाएं'} ({reviews.length})
            </h3>
            {reviews.slice(0, 3).map((r) => (
              <div
                key={r.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-xs"
              >
                <div className="flex items-center justify-between font-bold">
                  <span>{r.buyerName}</span>
                  <span className="text-amber-600">{'★'.repeat(r.rating)}</span>
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{r.comment}</p>
              </div>
            ))}
            <form onSubmit={handleSubmitReview} className="flex flex-wrap sm:flex-nowrap gap-2">
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={lang === 'en' ? 'Write a quick seller review...' : 'समीक्षा लिखें...'}
                className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              />
              <button
                type="submit"
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
              >
                {lang === 'en' ? 'Post' : 'सबमिट'}
              </button>
            </form>
            {reviewMsg && <p className="text-xs font-semibold text-emerald-600">{reviewMsg}</p>}
          </div>
        )}
        </div>
      </div>
    </div>
  ), document.body);
};
