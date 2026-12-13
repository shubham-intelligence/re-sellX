import React, { useState } from 'react';
import { Sun, Moon, ChevronDown, ShieldAlert, KeyRound } from 'lucide-react';
import { ReSellXLogo } from './ReSellXLogo';
import { COLOR_THEMES, PRODUCT_CATEGORIES, RANCHI_LOCALITIES } from '../utils/ranchiData';
import { Language, ThemeId } from '../utils/pricingAndRules';
import { backendApi, UserRole, UserSession } from '../services/backendApi';

interface EntryAuthScreenProps {
  lang: Language;
  darkMode: boolean;
  theme: ThemeId;
  onToggleLang: () => void;
  onToggleDarkMode: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onAuthenticated: (session: UserSession) => void;
}

export const EntryAuthScreen: React.FC<EntryAuthScreenProps> = ({
  lang,
  darkMode,
  theme,
  onToggleLang,
  onToggleDarkMode,
  onChangeTheme,
  onAuthenticated,
}) => {
  const [role, setRole] = useState<UserRole>('buyer');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Buyer Login fields
  const [buyerLoginId, setBuyerLoginId] = useState('');
  const [buyerLoginPassword, setBuyerLoginPassword] = useState('');

  // Buyer Sign Up fields
  const [buyerFullName, setBuyerFullName] = useState('');
  const [buyerMobile, setBuyerMobile] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerLocality, setBuyerLocality] = useState('Kanke Road');
  const [buyerPassword, setBuyerPassword] = useState('');

  // Seller Login fields
  const [sellerLoginId, setSellerLoginId] = useState('');
  const [sellerLoginPassword, setSellerLoginPassword] = useState('');

  // Seller Sign Up (Merchant Onboarding) fields
  const [sellerOwnerName, setSellerOwnerName] = useState('');
  const [sellerShopName, setSellerShopName] = useState('');
  const [sellerCategory, setSellerCategory] = useState('Fresh Vegetables & Fruits');
  const [sellerLocality, setSellerLocality] = useState('Kanke Road');
  const [sellerPickupAddress, setSellerPickupAddress] = useState('');
  const [sellerLicenseNo, setSellerLicenseNo] = useState('');
  const [sellerDescription, setSellerDescription] = useState('');
  const [sellerMobile, setSellerMobile] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [sellerPassword, setSellerPassword] = useState('');

  // Admin Login fields (Login Only — No Sign Up)
  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // Forgot Password Inline Flow
  const [showForgot, setShowForgot] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');

  const [errorMsg, setErrorMsg] = useState('');

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const selectableLocalities = RANCHI_LOCALITIES.filter((loc) => loc !== 'All Ranchi');
  const selectableCategories = PRODUCT_CATEGORIES.filter((cat) => cat.id !== 'All Local Deals');

  const handleRoleSelect = (nextRole: UserRole) => {
    setRole(nextRole);
    if (nextRole === 'admin') {
      setMode('login');
    }
    setShowForgot(false);
    setErrorMsg('');
    setForgotNotice('');
  };

  const handleBuyerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        if (!buyerLoginId.trim() || !buyerLoginPassword) {
          setErrorMsg(
            lang === 'en'
              ? 'Please enter your registered Mobile Number or Email and Password.'
              : 'कृपया अपना पंजीकृत मोबाइल नंबर या ईमेल और पासवर्ड दर्ज करें।'
          );
          return;
        }
        const session = await backendApi.login({
          identifier: buyerLoginId.trim(),
          password: buyerLoginPassword,
          role: 'buyer',
        });
        onAuthenticated(session);
      } else {
        if (!buyerFullName.trim() || buyerMobile.length !== 10 || !buyerEmail.trim() || !buyerPassword) {
          setErrorMsg(
            lang === 'en'
              ? 'Please provide your Full Name, valid 10-digit Mobile Number, Email, Ranchi Locality, and Password.'
              : 'कृपया अपना पूरा नाम, 10-अंकों का मोबाइल नंबर, ईमेल, रांची मोहल्ला और पासवर्ड दर्ज करें।'
          );
          return;
        }
        const session = await backendApi.registerBuyer({
          fullName: buyerFullName.trim(),
          mobile: buyerMobile,
          email: buyerEmail.trim(),
          locality: buyerLocality,
          password: buyerPassword,
        });
        onAuthenticated(session);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSellerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        if (!sellerLoginId.trim() || !sellerLoginPassword) {
          setErrorMsg(
            lang === 'en'
              ? 'Please enter your registered Business Mobile Number or Shop Email and Password.'
              : 'कृपया अपना पंजीकृत बिज़नेस मोबाइल नंबर या दुकान ईमेल और पासवर्ड दर्ज करें।'
          );
          return;
        }
        const session = await backendApi.login({
          identifier: sellerLoginId.trim(),
          password: sellerLoginPassword,
          role: 'seller',
        });
        onAuthenticated(session);
      } else {
        if (
          !sellerOwnerName.trim() ||
          !sellerShopName.trim() ||
          !sellerPickupAddress.trim() ||
          sellerMobile.length !== 10 ||
          !sellerEmail.trim() ||
          !sellerPassword
        ) {
          setErrorMsg(
            lang === 'en'
              ? 'Please complete all required Merchant Onboarding fields.'
              : 'कृपया सभी आवश्यक विक्रेता पंजीकरण फ़ील्ड भरें।'
          );
          return;
        }
        const session = await backendApi.registerSeller({
          ownerName: sellerOwnerName.trim(),
          shopName: sellerShopName.trim(),
          primaryCategory: sellerCategory,
          locality: sellerLocality,
          pickupAddress: sellerPickupAddress.trim(),
          licenseNumber: sellerLicenseNo.trim() || 'Not Provided',
          businessDescription: sellerDescription.trim(),
          mobile: sellerMobile,
          email: sellerEmail.trim(),
          password: sellerPassword,
        });
        onAuthenticated(session);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Seller authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!adminId.trim() || !adminPassword) {
      setErrorMsg(
        lang === 'en'
          ? 'Please enter both Admin ID / Official Email and Admin Security Password.'
          : 'कृपया एडमिन आईडी / आधिकारिक ईमेल और एडमिन सुरक्षा पासवर्ड दोनों दर्ज करें।'
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const session = await backendApi.login({
        identifier: adminId.trim(),
        password: adminPassword,
        role: 'admin',
      });
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setForgotNotice('');
    if (!forgotIdentifier.trim()) {
      setErrorMsg(lang === 'en' ? 'Enter your email or 10-digit mobile.' : 'अपना ईमेल या मोबाइल दर्ज करें।');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await backendApi.forgotPassword(forgotIdentifier.trim());
      if (res.dev_reset_token) {
        setResetToken(res.dev_reset_token);
        setForgotNotice(
          lang === 'en'
            ? `Dev reset token generated: ${res.dev_reset_token}`
            : `डेव रीसेट टोकन तैयार: ${res.dev_reset_token}`
        );
      } else {
        setForgotNotice(res.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to request reset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!resetToken.trim() || newResetPassword.length < 6) {
      setErrorMsg(
        lang === 'en'
          ? 'Enter reset token and a new password (min 6 characters).'
          : 'रीसेट टोकन और कम से कम 6 अक्षरों का नया पासवर्ड दर्ज करें।'
      );
      return;
    }
    setIsSubmitting(true);
    try {
      await backendApi.resetPassword(resetToken.trim(), newResetPassword);
      setShowForgot(false);
      setResetToken('');
      setNewResetPassword('');
      setForgotNotice('');
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen min-h-[100dvh] flex flex-col justify-between px-3 sm:px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))]">
      <header className="w-full max-w-6xl mx-auto flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onToggleLang}
          aria-label="Toggle Language English or Hindi"
          className="px-3 py-1.5 text-xs font-bold rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {lang === 'en' ? 'हिं' : 'EN'}
        </button>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to Day Mode' : 'Switch to Night Mode'}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <span
            className={`w-4 h-4 rounded-full flex items-center justify-center transition-transform ${
              darkMode ? 'bg-slate-700 text-amber-300' : 'bg-amber-100 text-amber-600'
            }`}
          >
            {darkMode ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
          </span>
          <span className="text-xs font-medium">
            {darkMode
              ? lang === 'en'
                ? 'Night'
                : 'रात'
              : lang === 'en'
              ? 'Day'
              : 'दिन'}
          </span>
        </button>

      </header>

      <main className="w-full max-w-md mx-auto my-auto flex flex-col items-center py-4">
        <div className="mb-5 flex flex-col items-center">
          <ReSellXLogo size="auth" />
          <p className="mt-1.5 text-xs font-semibold tracking-wide text-slate-600 dark:text-slate-300 text-center">
            {lang === 'en' ? 'Surplus & Resale Marketplace' : 'सरप्लस और रीसेल मार्केटप्लेस'}
          </p>
        </div>

        <div className="w-full min-w-0 bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-lg p-4 sm:p-6">
          <div className="mb-4">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              {lang === 'en' ? 'Select Portal Role' : 'पोर्टल भूमिका चुनें'}
            </label>
            <div
              role="tablist"
              aria-label="Portal Role Selection"
              className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl"
            >
              {(
                [
                  { id: 'buyer', labelEn: 'Buyer', labelHi: 'खरीदार' },
                  { id: 'seller', labelEn: 'Seller', labelHi: 'विक्रेता' },
                  { id: 'admin', labelEn: 'Admin', labelHi: 'एडमिन' },
                ] as const
              ).map((r) => {
                const isSelected = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleRoleSelect(r.id)}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? `${activeTheme.primaryBg} ${activeTheme.primaryText} shadow-xs`
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lang === 'en' ? r.labelEn : r.labelHi}
                  </button>
                );
              })}
            </div>
          </div>

          {role !== 'admin' ? (
            <div
              role="tablist"
              aria-label="Authentication Mode"
              className="grid grid-cols-2 gap-1.5 p-1 mb-5 bg-slate-100 dark:bg-slate-800/90 rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setShowForgot(false);
                  setErrorMsg('');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lang === 'en' ? 'Login' : 'लॉगिन'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setShowForgot(false);
                  setErrorMsg('');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lang === 'en' ? 'Sign Up' : 'साइन अप'}
              </button>
            </div>
          ) : (
            <div className="mb-5 py-2.5 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {lang === 'en' ? 'Admin Security Login' : 'एडमिन सुरक्षा लॉगिन'}
              </span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/70 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          {showForgot && role !== 'admin' && (
            <div className="mb-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  {lang === 'en' ? 'Reset Password' : 'पासवर्ड रीसेट करें'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowForgot(false)}
                  className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                >
                  {lang === 'en' ? 'Back to Login' : 'लॉगिन पर वापस'}
                </button>
              </div>
              {forgotNotice && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-800 dark:text-emerald-300 break-all">
                  {forgotNotice}
                </div>
              )}
              <form onSubmit={handleRequestReset} className="flex gap-2">
                <input
                  type="text"
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder={lang === 'en' ? 'Registered email or mobile' : 'पंजीकृत ईमेल या मोबाइल'}
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
                >
                  {lang === 'en' ? 'Get Token' : 'टोकन पाएं'}
                </button>
              </form>
              {resetToken && (
                <form onSubmit={handleConfirmReset} className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Reset Token"
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="password"
                    value={newResetPassword}
                    onChange={(e) => setNewResetPassword(e.target.value)}
                    placeholder={lang === 'en' ? 'New password (min 6 chars)' : 'नया पासवर्ड (न्यूनतम 6 अक्षर)'}
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                  >
                    {lang === 'en' ? 'Update Password' : 'पासवर्ड अपडेट करें'}
                  </button>
                </form>
              )}
            </div>
          )}

          {role === 'buyer' &&
            !showForgot &&
            (mode === 'login' ? (
              <form onSubmit={handleBuyerSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="buyer-login-identifier"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Registered Mobile Number or Email'
                      : 'पंजीकृत मोबाइल नंबर या ईमेल'}
                  </label>
                  <input
                    id="buyer-login-identifier"
                    type="text"
                    value={buyerLoginId}
                    onChange={(e) => setBuyerLoginId(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Enter registered 10-digit mobile or email'
                        : 'पंजीकृत 10-अंकों का मोबाइल या ईमेल दर्ज करें'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="buyer-login-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {lang === 'en' ? 'Password' : 'पासवर्ड'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgot(true)}
                      className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      {lang === 'en' ? 'Forgot password?' : 'पासवर्ड भूल गए?'}
                    </button>
                  </div>
                  <input
                    id="buyer-login-password"
                    type="password"
                    value={buyerLoginPassword}
                    onChange={(e) => setBuyerLoginPassword(e.target.value)}
                    placeholder={
                      lang === 'en' ? 'Enter your account password' : 'अपना पासवर्ड दर्ज करें'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
                >
                  {isSubmitting
                    ? lang === 'en'
                      ? 'Logging in...'
                      : 'लॉगिन हो रहा है...'
                    : lang === 'en'
                    ? 'Login as Buyer'
                    : 'खरीदार के रूप में लॉगिन करें'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleBuyerSubmit} className="space-y-3.5" noValidate>
                <div>
                  <label
                    htmlFor="buyer-signup-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {lang === 'en' ? 'Full Name' : 'पूरा नाम'}
                  </label>
                  <input
                    id="buyer-signup-name"
                    type="text"
                    value={buyerFullName}
                    onChange={(e) => setBuyerFullName(e.target.value)}
                    placeholder={
                      lang === 'en' ? 'Enter your full name' : 'अपना पूरा नाम दर्ज करें'
                    }
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="buyer-signup-mobile"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? '10-Digit Mobile Number' : '10-अंकों का मोबाइल नंबर'}
                    </label>
                    <input
                      id="buyer-signup-mobile"
                      type="tel"
                      maxLength={10}
                      value={buyerMobile}
                      onChange={(e) =>
                        setBuyerMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="98351XXXXX"
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="buyer-signup-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Email' : 'ईमेल'}
                    </label>
                    <input
                      id="buyer-signup-email"
                      type="email"
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="buyer-signup-locality"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {lang === 'en' ? 'Ranchi Locality' : 'रांची मोहल्ला / इलाका'}
                  </label>
                  <select
                    id="buyer-signup-locality"
                    value={buyerLocality}
                    onChange={(e) => setBuyerLocality(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  >
                    {selectableLocalities.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}, Ranchi
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="buyer-signup-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {lang === 'en' ? 'Create Password' : 'नया पासवर्ड बनाएं'}
                  </label>
                  <input
                    id="buyer-signup-password"
                    type="password"
                    value={buyerPassword}
                    onChange={(e) => setBuyerPassword(e.target.value)}
                    placeholder={lang === 'en' ? 'Min 6 characters' : 'कम से कम 6 अक्षर'}
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
                >
                  {isSubmitting
                    ? lang === 'en'
                      ? 'Creating Account...'
                      : 'अकाउंट बन रहा है...'
                    : lang === 'en'
                    ? 'Create Buyer Account'
                    : 'खरीदार अकाउंट बनाएं'}
                </button>
              </form>
            ))}

          {role === 'seller' &&
            !showForgot &&
            (mode === 'login' ? (
              <form onSubmit={handleSellerSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="seller-login-identifier"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Registered Business Mobile Number or Shop Email'
                      : 'पंजीकृत बिज़नेस मोबाइल नंबर या दुकान ईमेल'}
                  </label>
                  <input
                    id="seller-login-identifier"
                    type="text"
                    value={sellerLoginId}
                    onChange={(e) => setSellerLoginId(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Enter 10-digit business mobile or shop email'
                        : 'बिज़नेस मोबाइल नंबर या दुकान ईमेल दर्ज करें'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="seller-login-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {lang === 'en' ? 'Password' : 'पासवर्ड'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgot(true)}
                      className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      {lang === 'en' ? 'Forgot password?' : 'पासवर्ड भूल गए?'}
                    </button>
                  </div>
                  <input
                    id="seller-login-password"
                    type="password"
                    value={sellerLoginPassword}
                    onChange={(e) => setSellerLoginPassword(e.target.value)}
                    placeholder={
                      lang === 'en' ? 'Enter your seller password' : 'अपना विक्रेता पासवर्ड दर्ज करें'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
                >
                  {isSubmitting
                    ? lang === 'en'
                      ? 'Logging in...'
                      : 'लॉगिन हो रहा है...'
                    : lang === 'en'
                    ? 'Login to Seller Portal'
                    : 'विक्रेता पोर्टल में लॉगिन करें'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSellerSubmit} className="space-y-3" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="seller-owner-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Owner Full Name' : 'मालिक का पूरा नाम'}
                    </label>
                    <input
                      id="seller-owner-name"
                      type="text"
                      value={sellerOwnerName}
                      onChange={(e) => setSellerOwnerName(e.target.value)}
                      placeholder={lang === 'en' ? 'e.g., Rajeshwar Mahto' : 'उदा., राजेश्वर महतो'}
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="seller-shop-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Business / Shop Name' : 'व्यापार / दुकान का नाम'}
                    </label>
                    <input
                      id="seller-shop-name"
                      type="text"
                      value={sellerShopName}
                      onChange={(e) => setSellerShopName(e.target.value)}
                      placeholder={
                        lang === 'en' ? 'e.g., Kanke Kisan Mandi' : 'उदा., कांके किसान मंडी'
                      }
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="seller-primary-category"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Primary Business Category' : 'मुख्य व्यापार श्रेणी'}
                    </label>
                    <select
                      id="seller-primary-category"
                      value={sellerCategory}
                      onChange={(e) => setSellerCategory(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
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
                      htmlFor="seller-ranchi-locality"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Ranchi Locality' : 'रांची मोहल्ला'}
                    </label>
                    <select
                      id="seller-ranchi-locality"
                      value={sellerLocality}
                      onChange={(e) => setSellerLocality(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      {selectableLocalities.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}, Ranchi
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="seller-pickup-address"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {lang === 'en'
                      ? 'Full Shop Pickup Address in Ranchi'
                      : 'रांची में दुकान का पूरा पिकअप पता'}
                  </label>
                  <input
                    id="seller-pickup-address"
                    type="text"
                    value={sellerPickupAddress}
                    onChange={(e) => setSellerPickupAddress(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Shop No., Market / Road, Landmark, Ranchi'
                        : 'दुकान नंबर, मार्केट / रोड, लैंडमार्क, रांची'
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="seller-license-no"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en'
                        ? 'GST / FSSAI / Shop License (Optional)'
                        : 'GST / FSSAI लाइसेंस (वैकल्पिक)'}
                    </label>
                    <input
                      id="seller-license-no"
                      type="text"
                      value={sellerLicenseNo}
                      onChange={(e) => setSellerLicenseNo(e.target.value)}
                      placeholder="20AAACR5055K1Z5"
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="seller-business-desc"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Business Description' : 'व्यापार विवरण'}
                    </label>
                    <input
                      id="seller-business-desc"
                      type="text"
                      value={sellerDescription}
                      onChange={(e) => setSellerDescription(e.target.value)}
                      placeholder={
                        lang === 'en' ? 'Surplus goods & pickup hours' : 'सरप्लस सामान विवरण'
                      }
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="seller-signup-mobile"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? '10-Digit Mobile Number' : '10-अंकों का मोबाइल नंबर'}
                    </label>
                    <input
                      id="seller-signup-mobile"
                      type="tel"
                      maxLength={10}
                      value={sellerMobile}
                      onChange={(e) =>
                        setSellerMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="94311XXXXX"
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="seller-signup-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {lang === 'en' ? 'Shop Email' : 'दुकान का ईमेल'}
                    </label>
                    <input
                      id="seller-signup-email"
                      type="email"
                      value={sellerEmail}
                      onChange={(e) => setSellerEmail(e.target.value)}
                      placeholder="shop@example.com"
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="seller-signup-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {lang === 'en' ? 'Create Password' : 'नया पासवर्ड बनाएं'}
                  </label>
                  <input
                    id="seller-signup-password"
                    type="password"
                    value={sellerPassword}
                    onChange={(e) => setSellerPassword(e.target.value)}
                    placeholder={lang === 'en' ? 'Min 6 characters' : 'कम से कम 6 अक्षर'}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
                >
                  {isSubmitting
                    ? lang === 'en'
                      ? 'Submitting Onboarding...'
                      : 'पंजीकरण हो रहा है...'
                    : lang === 'en'
                    ? 'Complete Merchant Onboarding'
                    : 'विक्रेता पंजीकरण पूरा करें'}
                </button>
              </form>
            ))}

          {role === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="admin-login-id"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {lang === 'en' ? 'Admin ID / Official Email' : 'एडमिन आईडी / आधिकारिक ईमेल'}
                </label>
                <input
                  id="admin-login-id"
                  type="text"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Enter Admin ID or official email'
                      : 'एडमिन आईडी या आधिकारिक ईमेल दर्ज करें'
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {lang === 'en' ? 'Admin Security Password' : 'एडमिन सुरक्षा पासवर्ड'}
                </label>
                <input
                  id="admin-login-password"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Enter Admin Security Password'
                      : 'एडमिन सुरक्षा पासवर्ड दर्ज करें'
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 ${activeTheme.primaryBg} ${activeTheme.primaryHoverBg} ${activeTheme.primaryText}`}
              >
                {isSubmitting
                  ? lang === 'en'
                    ? 'Verifying...'
                    : 'सत्यापन जारी...'
                  : lang === 'en'
                  ? 'Verify & Enter Admin Command Center'
                  : 'सत्यापित करें और एडमिन कमांड सेंटर खोलें'}
              </button>
            </form>
          )}
        </div>
      </main>

      <div />
    </div>
  );
};
