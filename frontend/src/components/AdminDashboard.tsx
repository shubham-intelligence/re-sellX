import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  MapPin,
  Store,
  PackageCheck,
  Clock,
  Trash2,
  UserCheck,
  UserX,
  Search,
} from 'lucide-react';
import { COLOR_THEMES, getCategoryFallbackImage } from '../utils/ranchiData';
import { Language, ThemeId } from '../utils/pricingAndRules';
import {
  AdminAnalyticsData,
  AdminDashboardMetrics,
  AdminUserRecord,
  BackendOrder,
  BackendProduct,
  BackendSellerProfile,
  OrderStatus,
  VerificationStatus,
} from '../services/backendApi';

interface AdminDashboardProps {
  lang: Language;
  theme: ThemeId;
  metrics: AdminDashboardMetrics | null;
  analytics: AdminAnalyticsData | null;
  users: AdminUserRecord[];
  products: BackendProduct[];
  sellers: BackendSellerProfile[];
  orders: BackendOrder[];
  onVerifySeller: (sellerId: string, status: VerificationStatus) => Promise<void>;
  onToggleUserStatus: (userId: number, isActive: boolean) => Promise<void>;
  onModerateProduct: (
    productId: string,
    action: 'approve' | 'pause' | 'reject' | 'remove'
  ) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  lang,
  theme,
  metrics,
  analytics,
  users,
  products,
  sellers,
  orders,
  onVerifySeller,
  onToggleUserStatus,
  onModerateProduct,
  onUpdateOrderStatus,
}) => {
  const [section, setSection] = useState<'orders' | 'listings' | 'sellers' | 'users' | 'localities'>(
    'orders'
  );
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;

  const completedOrders = orders.filter((o) => o.status === 'Completed');
  const pendingOrders = orders.filter((o) =>
    ['Pending', 'Confirmed', 'Processing', 'Ready for Pickup'].includes(o.status)
  );
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');
  const realizedGMV =
    metrics?.totalTransactionValue ?? completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase();
      return (
        o.id.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.sellerName.toLowerCase().includes(q) ||
        o.deliveryLocality.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.mobile || '').includes(q) ||
        u.locality.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const localityCounts = products.reduce<Record<string, number>>((acc, p) => {
    acc[p.locality] = (acc[p.locality] || 0) + 1;
    return acc;
  }, {});

  return (
    <main className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-5 pb-24 space-y-5">
      {/* Top KPI Summary Cards */}
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-600" />
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Admin Overview' : 'एडमिन ओवरव्यू'}
            </h1>
          </div>
          {metrics && metrics.pendingSellers > 0 && (
            <button
              type="button"
              onClick={() => setSection('sellers')}
              className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 cursor-pointer"
            >
              {metrics.pendingSellers} Pending Seller Verification
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Total GMV' : 'कुल लेन-देन'}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              ₹{realizedGMV}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Completed' : 'पूर्ण ऑर्डर'}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {metrics?.completedOrders ?? completedOrders.length}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Pending Orders' : 'लंबित ऑर्डर'}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
              {metrics?.pendingOrders ?? pendingOrders.length}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Active / Total Items' : 'सक्रिय / कुल उत्पाद'}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {metrics?.activeListings ?? products.filter((p) => p.approved).length}/{metrics?.totalProducts ?? products.length}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Verified Sellers' : 'सत्यापित विक्रेता'}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {metrics?.verifiedSellers ?? sellers.filter((s) => s.verificationStatus === 'verified').length}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Total Users' : 'कुल उपयोगकर्ता'}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {metrics?.totalUsers ?? users.length}
            </p>
          </div>
        </div>
      </div>

      {/* Section Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'orders',
              labelEn: `Orders (${orders.length})`,
              labelHi: `ऑर्डर (${orders.length})`,
            },
            {
              id: 'listings',
              labelEn: `Listed Products (${products.length})`,
              labelHi: `सूचीबद्ध उत्पाद (${products.length})`,
            },
            {
              id: 'sellers',
              labelEn: `Sellers (${sellers.length})`,
              labelHi: `विक्रेता (${sellers.length})`,
            },
            {
              id: 'users',
              labelEn: `Users (${users.length})`,
              labelHi: `उपयोगकर्ता (${users.length})`,
            },
            {
              id: 'localities',
              labelEn: 'Analytics & Ranchi Localities',
              labelHi: 'विश्लेषण और रांची मोहल्ले',
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              section === tab.id
                ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent shadow-2xs`
                : 'bg-white/95 dark:bg-slate-900/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {lang === 'en' ? tab.labelEn : tab.labelHi}
          </button>
        ))}
      </div>

      {section === 'orders' && (
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {lang === 'en' ? 'All Orders' : 'सभी ऑर्डर'}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search RSX ID, buyer, seller..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Processing">Processing</option>
                <option value="Ready for Pickup">Ready for Pickup</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
            <span>Pending/Active: {pendingOrders.length}</span>
            <span>Completed: {completedOrders.length}</span>
            <span>Cancelled: {cancelledOrders.length}</span>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'No matching orders found.' : 'कोई ऑर्डर नहीं मिला।'}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((o) => (
                <div
                  key={o.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {o.id}
                      </span>
                      <span className="text-xs text-slate-500">·</span>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {o.buyerName} ({o.buyerPhone}) → {o.sellerName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {o.items
                        .map((i) => `${lang === 'en' ? i.titleEn : i.titleHi} (×${i.quantity})`)
                        .join(', ')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {o.fulfillmentMode} · {o.paymentMethod} · {o.deliveryAddress}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                      ₹{o.totalAmount}
                    </span>

                    {o.status !== 'Completed' && o.status !== 'Cancelled' ? (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5" />
                          {o.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(o.id, 'Completed')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          {lang === 'en' ? 'Mark Completed' : 'पूर्ण मार्क करें'}
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-bold ${
                          o.status === 'Completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {o.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'listings' && (
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {lang === 'en' ? 'Product Moderation' : 'उत्पाद मॉडरेशन'}
          </h2>
          <div className="space-y-2.5">
            {products.map((p) => {
              const fallbackImg = getCategoryFallbackImage(p.category, p.titleEn);
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.imageUrl || fallbackImg}
                      alt={lang === 'en' ? p.titleEn : p.titleHi}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (e.currentTarget.src !== fallbackImg) {
                          e.currentTarget.src = fallbackImg;
                        }
                      }}
                      className="w-11 h-11 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {lang === 'en' ? p.titleEn : p.titleHi}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.sellerName} · {p.locality} · ₹{p.sellingPrice} · Status: {p.status}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onModerateProduct(p.id, p.approved ? 'pause' : 'approve')
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        p.approved
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {p.approved ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {lang === 'en' ? 'Active' : 'सक्रिय'}
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          {lang === 'en' ? 'Approve / Resume' : 'सक्रिय करें'}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onModerateProduct(p.id, 'reject')}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 cursor-pointer"
                    >
                      {lang === 'en' ? 'Reject' : 'अस्वीकार'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onModerateProduct(p.id, 'remove')}
                      aria-label={`Remove ${p.titleEn}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'sellers' && (
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {lang === 'en' ? 'Seller Verification & Directory' : 'विक्रेता सत्यापन और सूची'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sellers.map((s) => {
              const linkedCount = products.filter((p) => p.sellerId === s.id).length;
              return (
                <div
                  key={s.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Store className="w-4 h-4 text-amber-600" />
                      {s.shopName}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        s.verificationStatus === 'verified'
                          ? 'bg-emerald-100 text-emerald-700'
                          : s.verificationStatus === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {s.verificationStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {s.name} · {s.businessType} · {s.locality} · {linkedCount} Items
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {s.pickupAddress} · License: {s.licenseNumber}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {s.phone}
                    </span>
                    <div className="flex items-center gap-2">
                      {s.verificationStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => onVerifySeller(s.id, 'verified')}
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {s.verificationStatus !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => onVerifySeller(s.id, 'rejected')}
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-red-100 text-red-700 cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'users' && (
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Registered Users' : 'पंजीकृत उपयोगकर्ता'}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, mobile..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
              >
                <option value="all">All Roles</option>
                <option value="buyer">Buyers</option>
                <option value="seller">Sellers</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
              >
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {u.fullName}{' '}
                    <span className="ml-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 capitalize">
                      {u.role}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {u.email} · {u.mobile || 'N/A'} · {u.locality}
                    {u.shopName ? ` · ${u.shopName}` : ''}
                  </p>
                </div>

                {u.role !== 'admin' && (
                  <button
                    type="button"
                    onClick={() => onToggleUserStatus(u.id, !u.isActive)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      u.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {u.isActive ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Active (Deactivate)
                      </>
                    ) : (
                      <>
                        <UserX className="w-3.5 h-3.5" />
                        Inactive (Activate)
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'localities' && (
        <div className="space-y-5">
          {analytics && (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Inventory Recovery & Category Analytics' : 'इन्वेंट्री रिकवरी विश्लेषण'}
              </h2>
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-500">Total Units Listed</p>
                  <p className="text-xl font-extrabold tabular-nums">
                    {analytics.inventoryRecovery.totalUnitsListed}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-500">Units Recovered (Sold)</p>
                  <p className="text-xl font-extrabold text-emerald-600 tabular-nums">
                    {analytics.inventoryRecovery.totalUnitsRecovered}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-500">Recovery Rate</p>
                  <p className="text-xl font-extrabold tabular-nums">
                    {analytics.inventoryRecovery.recoveryRatePercent}%
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-500">Buyer Savings</p>
                  <p className="text-xl font-extrabold text-amber-600 tabular-nums">
                    ₹{analytics.inventoryRecovery.estimatedBuyerSavingsInr}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                {analytics.categoryDistribution.map((c) => (
                  <div
                    key={c.category}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold truncate pr-2">{c.category}</span>
                    <span className="font-extrabold tabular-nums">{c.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/85 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Ranchi Localities' : 'रांची मोहल्ले'}
            </h2>
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {Object.entries(localityCounts).map(([loc, count]) => (
                <div
                  key={loc}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                >
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="truncate">{loc}</span>
                  </span>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
