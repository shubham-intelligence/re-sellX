import React, { useState } from 'react';
import {
  MapPin,
  Search,
  Star,
  ShoppingCart,
  Package,
  Home,
  Wrench,
  LogOut,
  Sun,
  Moon,
  ChevronDown,
  User,
  Menu,
  X,
} from 'lucide-react';
import { ReSellXLogo } from './ReSellXLogo';
import {
  COLOR_THEMES,
  PRODUCT_CATEGORIES,
  RANCHI_LOCALITIES,
} from '../utils/ranchiData';
import { Language, ThemeId } from '../utils/pricingAndRules';
import { UserRole } from '../services/backendApi';

interface PortalNavbarProps {
  role: UserRole;
  lang: Language;
  darkMode: boolean;
  theme: ThemeId;
  selectedLocality: string;
  selectedCategory: string;
  searchQuery: string;
  wishlistCount: number;
  cartCount: number;
  ordersCount: number;
  onSelectLocality: (loc: string) => void;
  onSelectCategory: (cat: string) => void;
  onSearchChange: (q: string) => void;
  onToggleLang: () => void;
  onToggleDarkMode: () => void;
  onChangeTheme: (t: ThemeId) => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onOpenAccount: () => void;
  onOpenTaskTools: () => void;
  onGoHome: () => void;
  onLogout: () => void;
}

export const PortalNavbar: React.FC<PortalNavbarProps> = ({
  role,
  lang,
  darkMode,
  theme,
  selectedLocality,
  selectedCategory,
  searchQuery,
  wishlistCount,
  cartCount,
  ordersCount,
  onSelectLocality,
  onSelectCategory,
  onSearchChange,
  onToggleLang,
  onToggleDarkMode,
  onChangeTheme,
  onOpenWishlist,
  onOpenCart,
  onOpenOrders,
  onOpenAccount,
  onOpenTaskTools,
  onGoHome,
  onLogout,
}) => {
  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="relative md:sticky md:top-0 z-30 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-2xs">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-3 pb-3.5 space-y-3">
        {/* Row 1: ReSellX Logo | Home & Task Tools | Ranchi Locality Selector | Right Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left Group: ReSellX Logo (40px) + Home + Task Tools + Ranchi Locality Dropdown */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <ReSellXLogo size="navbar" onClick={onGoHome} />

            <button
              type="button"
              onClick={onGoHome}
              aria-label={lang === 'en' ? 'Home' : 'होम'}
              title={lang === 'en' ? 'Home' : 'होम'}
              className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenTaskTools}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Task Tools' : 'टास्क टूल्स'}</span>
            </button>

            {/* Ranchi Locality Selector */}
            <div className="relative hidden md:flex items-center">
              <MapPin className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 absolute left-3 pointer-events-none" />
              <select
                aria-label="Filter by Ranchi Locality"
                value={selectedLocality}
                onChange={(e) => onSelectLocality(e.target.value)}
                className="appearance-none pl-8 pr-7 py-1.5 text-xs font-medium rounded-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none cursor-pointer max-w-[340px] sm:max-w-[400px] truncate"
              >
                {RANCHI_LOCALITIES.map((loc) => (
                  <option
                    key={loc}
                    value={loc}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {loc === 'All Ranchi'
                      ? lang === 'en'
                        ? 'All Ranchi (Bariatu, Lalpur, Kokar, Doranda, Kanke Road, Harmu)'
                        : 'पूरा रांची (बरियातू, लालपुर, कोकर, डोरंडा, कांके रोड, हरमू)'
                      : lang === 'en'
                      ? `${loc}, Ranchi`
                      : `${loc}, रांची`}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 pointer-events-none" />
            </div>
          </div>

          {/* Right Group: Language Toggle | Day/Night | Account | Logout */}
          <div className="hidden md:flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label="Toggle Language English or Hindi"
              className="px-3 py-1.5 text-xs font-bold rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'en' ? 'हिं' : 'EN'}
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {darkMode ? (
                <Moon className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-600" />
              )}
            </button>


            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={lang === 'en' ? 'Account' : 'अकाउंट'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <User className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Account' : 'अकाउंट'}</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label={lang === 'en' ? 'Logout' : 'लॉगआउट'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Logout' : 'लॉगआउट'}</span>
            </button>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="md:hidden inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-primary-navigation"
            aria-label="Main navigation"
            className="md:hidden grid grid-cols-2 gap-2 border-t border-slate-200 dark:border-slate-800 pt-3"
          >
            <button type="button" onClick={() => { onGoHome(); setMobileMenuOpen(false); }} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-left text-sm font-semibold">
              <Home className="mr-2 inline h-4 w-4" /> Home
            </button>
            <button type="button" onClick={() => { onOpenTaskTools(); setMobileMenuOpen(false); }} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-left text-sm font-semibold">
              <Wrench className="mr-2 inline h-4 w-4" /> Task Tools
            </button>
            {role === 'buyer' && (
              <>
                <button type="button" onClick={() => { onOpenWishlist(); setMobileMenuOpen(false); }} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-left text-sm font-semibold">
                  <Star className="mr-2 inline h-4 w-4" /> Wishlist ({wishlistCount})
                </button>
                <button type="button" onClick={() => { onOpenCart(); setMobileMenuOpen(false); }} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-left text-sm font-semibold">
                  <ShoppingCart className="mr-2 inline h-4 w-4" /> Cart ({cartCount})
                </button>
                <button type="button" onClick={() => { onOpenOrders(); setMobileMenuOpen(false); }} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-left text-sm font-semibold">
                  <Package className="mr-2 inline h-4 w-4" /> Orders ({ordersCount})
                </button>
              </>
            )}
            <label className="col-span-2 flex min-h-11 items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3">
              <MapPin className="h-4 w-4 shrink-0" />
              <select aria-label="Filter by Ranchi Locality" value={selectedLocality} onChange={(event) => onSelectLocality(event.target.value)} className="w-full bg-transparent py-2 text-sm">
                {RANCHI_LOCALITIES.map((locality) => <option key={locality} value={locality}>{locality}</option>)}
              </select>
            </label>
            <button type="button" onClick={onToggleLang} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-sm font-semibold">
              {lang === 'en' ? 'हिं / English' : 'English / हिंदी'}
            </button>
            <button type="button" onClick={onToggleDarkMode} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-sm font-semibold">
              {darkMode ? <Sun className="mr-2 inline h-4 w-4" /> : <Moon className="mr-2 inline h-4 w-4" />}
              {darkMode ? 'Day mode' : 'Night mode'}
            </button>
            <button type="button" onClick={() => { onOpenAccount(); setMobileMenuOpen(false); }} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-left text-sm font-semibold">
              <User className="mr-2 inline h-4 w-4" /> Account
            </button>
            <button type="button" onClick={onLogout} className="min-h-11 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-left text-sm font-semibold">
              <LogOut className="mr-2 inline h-4 w-4" /> Logout
            </button>
          </nav>
        )}

        {/* Row 2 (Buyer Portal): Wide Search Bar + Wishlist (0) + Cart (0) + Your Orders (0) */}
        {role === 'buyer' && (
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3">
            <div className="relative flex-1 basis-full lg:basis-auto min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search surplus items in Ranchi"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Search grocery, vegetables, fashion, furniture, electronics in Ranchi...'
                    : 'रांची में किराना, सब्ज़ियाँ, फ़ैशन, फ़र्नीचर, इलेक्ट्रॉनिक्स खोजें...'
                }
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div className="flex w-full lg:w-auto flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:gap-4 lg:shrink-0">
              <button
                type="button"
                onClick={onOpenWishlist}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Star className="w-4 h-4 fill-current" />
                <span>
                  {lang === 'en' ? 'Wishlist' : 'विशलिस्ट'} ({wishlistCount})
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>
                  {lang === 'en' ? 'Cart' : 'कार्ट'} ({cartCount})
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenOrders}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Package className="w-4 h-4" />
                <span>
                  {lang === 'en' ? 'Your Orders' : 'मेरे ऑर्डर'} ({ordersCount})
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Row 3 (Buyer Portal): 10 Distinct Product Categories (+ All Local Deals) Horizontal Pill Strip */}
        {role === 'buyer' && (
          <nav
            aria-label="Product Categories"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5 pb-0.5"
          >
            {PRODUCT_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                    isSelected
                      ? `${activeTheme.primaryBg} ${activeTheme.primaryText} border-transparent shadow-2xs`
                      : 'bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {lang === 'en' ? cat.labelEn : cat.labelHi}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
};
