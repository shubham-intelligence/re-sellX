import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Wrench,
  Leaf,
  RotateCcw,
  MessageCircle,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { COLOR_THEMES } from '../utils/ranchiData';
import { Language, ThemeId } from '../utils/pricingAndRules';
import { backendApi, BackendProduct } from '../services/backendApi';

interface TaskToolsModalProps {
  isOpen: boolean;
  lang: Language;
  theme: ThemeId;
  products: BackendProduct[];
  onClose: () => void;
  onApplyFreshnessDiscount: () => Promise<void> | void;
  onResetCatalog: () => Promise<void> | void;
}

export const TaskToolsModal: React.FC<TaskToolsModalProps> = ({
  isOpen,
  lang,
  theme,
  products,
  onClose,
  onApplyFreshnessDiscount,
  onResetCatalog,
}) => {
  const [notice, setNotice] = useState('');

  if (!isOpen) return null;

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;
  const freshProduceItems = products.filter(
    (p) => p.category === 'Fresh Vegetables & Fruits'
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Task Tools' : 'टास्क टूल्स'}
      className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[100dvh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-none shadow-2xl p-4 space-y-5 sm:max-h-[88dvh] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Task Tools' : 'टास्क टूल्स'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close' : 'बंद करें'}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Leaf className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Fresh Harvest Discount' : 'ताज़ा फ़सल छूट'}
              </h3>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onApplyFreshnessDiscount();
                setNotice(
                  lang === 'en'
                    ? '10% evening discount applied on fresh harvest lots.'
                    : 'ताज़ा लॉट पर 10% शाम की छूट लागू की गई।'
                );
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
            >
              {lang === 'en' ? 'Apply Evening Discount' : 'शाम की छूट लागू करें'}
            </button>
          </div>

          <div className="space-y-2">
            {freshProduceItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {lang === 'en' ? item.titleEn : item.titleHi}
                  </p>
                  <p className="text-slate-500">
                    {item.locality} · {item.inventoryAge}
                  </p>
                </div>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  ₹{item.sellingPrice} ({item.discountPercent}%{' '}
                  {lang === 'en' ? 'off' : 'छूट'})
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? 'Refresh Live Database Catalog' : 'लाइव कैटलॉग रिफ्रेश करें'}
            </h3>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onResetCatalog();
              setNotice(
                lang === 'en'
                  ? 'Live catalog refreshed from database.'
                  : 'डेटाबेस से लाइव कैटलॉग रिफ्रेश हो गया।'
              );
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === 'en' ? 'Refresh Catalog' : 'कैटलॉग रिफ्रेश करें'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface FloatingAIHelperProps {
  lang: Language;
  theme: ThemeId;
  products: BackendProduct[];
}

export const FloatingAIHelper: React.FC<FloatingAIHelperProps> = ({
  lang,
  theme,
  products,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<{
    sender: 'assistant' | 'user';
    text: string;
    products?: Array<{ id: string; title: string; locality: string; sellingPrice: number; stockCount: number; discountPercent: number }>;
  }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>(() => {
    try {
      return sessionStorage.getItem('resellx_chat_session') || undefined;
    } catch {
      return undefined;
    }
  });
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isLoading]);

  const activeTheme = COLOR_THEMES[theme] || COLOR_THEMES.mango;

  const defaultGreeting =
    lang === 'en'
      ? 'Ask about surplus deals in Bariatu, Lalpur, Kanke Road, Kokar, or Doranda.'
      : 'बरियातू, लालपुर, कांके रोड, कोकर या डोरंडा के सरप्लस डील्स के बारे में पूछें।';

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const userText = query.trim();
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setQuery('');
    setIsLoading(true);
    try {
      const response = await backendApi.chat(userText, sessionId);
      if (response.session_id) {
        setSessionId(response.session_id);
        try {
          sessionStorage.setItem('resellx_chat_session', response.session_id);
        } catch {
          // ignore sessionStorage restrictions
        }
      }
      setMessages((prev) => [
        ...prev,
        { sender: 'assistant', text: response.reply, products: response.products },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: lang === 'en'
            ? 'The chat service is temporarily unavailable. Please try again.'
            : 'चैट सेवा अस्थायी रूप से उपलब्ध नहीं है। कृपया फिर प्रयास करें।',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={isOpen
      ? 'fixed inset-0 z-[70] md:inset-auto md:bottom-5 md:right-5'
      : 'fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40'}
    >
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'en' ? 'Help Chat' : 'सहायता चैट'}
          className="mb-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-white dark:bg-slate-900 shadow-2xl sm:rounded-none md:mb-3 md:h-auto md:max-h-[min(42rem,calc(100dvh-2rem))] md:w-[min(24rem,calc(100vw-2rem))] md:rounded-2xl md:border md:border-slate-200 md:dark:border-slate-800"
        >
          <div
            className={`px-4 py-3 flex items-center justify-between ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
          >
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4" />
              <span className="text-xs font-extrabold">
                {lang === 'en' ? 'Ranchi Deals Helper' : 'रांची डील्स सहायक'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setSessionId(undefined);
                  try {
                    sessionStorage.removeItem('resellx_chat_session');
                  } catch {
                    // ignore
                  }
                }}
                className="px-2 py-1 rounded-full text-[10px] font-bold hover:bg-black/10 cursor-pointer"
              >
                {lang === 'en' ? 'Clear' : 'साफ़'}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={lang === 'en' ? 'Close' : 'बंद करें'}
                className="p-1 rounded-full hover:bg-black/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 p-3.5 overflow-y-auto overscroll-contain space-y-2.5 text-sm md:max-h-64 md:flex-none md:text-xs">
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 mr-4">
              {defaultGreeting}
            </div>
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl ${
                  m.sender === 'user'
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-slate-900 dark:text-slate-100 ml-6'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 mr-4'
                }`}
              >
                {m.text}
                {m.products && m.products.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {m.products.map((product) => (
                      <button
                        type="button"
                        key={product.id}
                        onClick={() => {
                          window.dispatchEvent(
                            new CustomEvent('resellx-open-product', { detail: { productId: product.id } })
                          );
                        }}
                        className="w-full min-w-0 text-left p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 cursor-pointer"
                      >
                          <span className="block break-words font-bold">{product.title}</span>
                          <span className="block break-words text-[11px] text-slate-500">
                          {product.locality} · ₹{product.sellingPrice} · {product.stockCount} available · {product.discountPercent}% off
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 mr-4 text-slate-500">
                {lang === 'en' ? 'ReSellX Assistant is typing...' : 'ReSellX सहायक लिख रहा है...'}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="shrink-0 p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-2.5 border-t border-slate-200 dark:border-slate-800 flex items-end gap-2"
          >
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={1}
              enterKeyHint="send"
              maxLength={1000}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={
                lang === 'en'
                  ? 'Search Bariatu, Lalpur, jeans, rice...'
                  : 'बरियातू, लालपुर, जींस, चावल खोजें...'
              }
              className="min-h-11 max-h-28 flex-1 resize-none px-3 py-2 text-base md:text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
            />
            <button
              type="submit"
              aria-label={lang === 'en' ? 'Send' : 'भेजें'}
              className={`h-11 w-11 shrink-0 flex items-center justify-center rounded-lg cursor-pointer ${activeTheme.primaryBg} ${activeTheme.primaryText}`}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {!isOpen && <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={lang === 'en' ? 'Help' : 'सहायता'}
        className={`inline-flex min-h-11 items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold shadow-lg border border-amber-300/60 dark:border-amber-700/60 transition-transform hover:scale-105 cursor-pointer ${activeTheme.pillBg} ${activeTheme.pillText}`}
      >
        <MessageCircle className="w-4 h-4" />
        <span>{lang === 'en' ? 'Help' : 'सहायता'}</span>
      </button>}
    </div>
  );
};
