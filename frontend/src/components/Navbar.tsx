import React, { useState } from 'react';
import {
  Bell,
  GitCompareArrows,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  Search,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export const Navbar: React.FC = () => {
  const {
    lang,
    setLang,
    t,
    activeView,
    setActiveView,
    currentUser,
    setAuthModalOpen,
    logout,
    bindEmailToAccount,
    searchQuery,
    setSearchQuery,
    cart,
    setCartDrawerOpen,
    wishlist,
    compareIds,
    visibleNotifications,
    setNotifDrawerOpen,
  } = useMarketplace();

  const [emailBindInput, setEmailBindInput] = useState('');

  // Strictly counts ONLY notifications permitted for the currently signed-in user
  const unreadCount = visibleNotifications.filter((n) => !n.isRead).length;
  const cartTotalQty = cart.reduce((s, i) => s + i.quantity, 0);
  const isAdmin = currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveView('DISCOVER');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur-md">
      {/* Clean Production Top Announcement Bar */}
      <div className="bg-stone-950 px-4 py-1.5 text-xs text-stone-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
            <span>
              {lang === 'my'
                ? '၁၂၀,၀၀၀ ကျပ်အထက် တစ်နိုင်ငံလုံး အခမဲ့ပို့ဆောင်မှု • MMQR Dynamic QR / KBZPay / WavePay / COD'
                : 'Free Nationwide Delivery Over 120,000 MMK • Dynamic MMQR / KBZPay / WavePay / COD'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {currentUser && (
              <span className="text-[11px] text-stone-400">
                {currentUser.fullName}
                {isAdmin ? ` (${currentUser.role === 'SUPER_ADMIN' ? 'Owner / Super Admin' : 'Staff Admin'})` : ''}
              </span>
            )}
            <button
              type="button"
              onClick={() => setLang(lang === 'my' ? 'en' : 'my')}
              className="flex items-center gap-1 rounded-lg bg-stone-800 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-stone-700"
            >
              <Globe className="h-3 w-3 text-amber-400" />
              <span>{lang === 'my' ? 'မြန်မာ (MY)' : 'English (EN)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => setActiveView('HOME')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-900 font-bold tracking-tighter text-amber-400">
            YS
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-stone-900">YOURS STUDIO</div>
            <div className="text-[11px] font-medium text-stone-500">{t.brandTagline}</div>
          </div>
        </button>

        {/* Nav Links (No Seller Portal — Super Admin owns Yours Studio directly) */}
        <nav className="flex items-center gap-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setActiveView('HOME')}
            className={`rounded-xl px-3 py-2 transition ${
              activeView === 'HOME' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            {t.navHome}
          </button>
          <button
            type="button"
            onClick={() => setActiveView('DISCOVER')}
            className={`rounded-xl px-3 py-2 transition ${
              activeView === 'DISCOVER' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            {t.navShop}
          </button>
          <button
            type="button"
            onClick={() => setActiveView('COMPARE')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 transition ${
              activeView === 'COMPARE' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <GitCompareArrows className="h-4 w-4" />
            <span className="hidden md:inline">{t.navCompare}</span>
            {compareIds.length > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[11px] font-bold text-amber-900">
                {compareIds.length}
              </span>
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveView('ADMIN_DASHBOARD')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-2 transition ${
                activeView === 'ADMIN_DASHBOARD'
                  ? 'bg-amber-400 text-stone-950'
                  : 'text-amber-800 hover:bg-amber-50'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>{t.navAdminPortal}</span>
            </button>
          )}
        </nav>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative hidden max-w-xs flex-1 xl:block">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-2 pr-4 pl-10 text-sm focus:border-stone-900 focus:bg-white focus:outline-hidden"
          />
        </form>

        {/* Action Icons */}
        <div className="flex items-center gap-2">
          {/* Strictly Scoped Notification Button */}
          <button
            type="button"
            onClick={() => (currentUser ? setNotifDrawerOpen(true) : setAuthModalOpen(true))}
            title={t.notificationsTitle}
            className="relative rounded-2xl border border-stone-200 p-2.5 text-stone-700 hover:bg-stone-100"
          >
            <Bell className="h-5 w-5" />
            {currentUser && unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Wishlist shortcut */}
          <button
            type="button"
            onClick={() => (currentUser ? setActiveView('ACCOUNT') : setAuthModalOpen(true))}
            title="Wishlist & Price Alerts"
            className="relative rounded-2xl border border-stone-200 p-2.5 text-stone-700 hover:bg-stone-100"
          >
            <Heart className="h-5 w-5" />
            {currentUser && wishlist.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-stone-950">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Shopping Bag */}
          <button
            type="button"
            onClick={() => (currentUser ? setCartDrawerOpen(true) : setAuthModalOpen(true))}
            className="relative flex items-center gap-2 rounded-2xl bg-stone-900 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
          >
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            <span>{cartTotalQty}</span>
          </button>

          {/* Auth / Profile */}
          {currentUser ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveView(isAdmin ? 'ADMIN_DASHBOARD' : 'ACCOUNT')}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-semibold ${
                  activeView === 'ACCOUNT' || activeView === 'ADMIN_DASHBOARD'
                    ? 'border-stone-900 bg-stone-100 text-stone-900'
                    : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">{currentUser.fullName.split(' ')[0]}</span>
              </button>
              <button
                type="button"
                onClick={logout}
                title={t.signOut}
                className="rounded-2xl p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-2xl border border-stone-900 px-3.5 py-2 text-xs font-bold text-stone-900 hover:bg-stone-900 hover:text-white"
            >
              {t.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Telegram Optional Email Collection Banner */}
      {currentUser?.needsEmailBinding && (
        <div className="border-t border-sky-200 bg-sky-50 px-4 py-2.5">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-sky-950">
            <span>
              <strong>Telegram Account ({currentUser.telegramUsername || currentUser.fullName}):</strong>{' '}
              {t.telegramEmailPrompt}
            </span>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (emailBindInput.trim()) {
                  bindEmailToAccount(emailBindInput);
                  setEmailBindInput('');
                }
              }}
              className="flex items-center gap-2"
            >
              <input
                type="email"
                required
                value={emailBindInput}
                onChange={(e) => setEmailBindInput(e.target.value)}
                placeholder="you@example.com"
                className="rounded-xl border border-sky-300 bg-white px-3 py-1 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-sky-600 px-3 py-1 font-semibold text-white hover:bg-sky-700"
              >
                {lang === 'my' ? 'Email ချိတ်ဆက်မည်' : 'Save Email'}
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
