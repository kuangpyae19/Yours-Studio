import React, { useState } from 'react';
import { Bell, CheckCheck, Info, Lock, Smartphone, Wifi, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export const NotificationDrawer: React.FC = () => {
  const {
    lang,
    t,
    currentUser,
    visibleNotifications,
    notifDrawerOpen,
    setNotifDrawerOpen,
    markNotificationRead,
    markAllNotificationsRead,
    notifPrefs,
    updateNotifPrefs,
    pushPermissionState,
    enableBrowserWebPush,
  } = useMarketplace();

  const [showPrefs, setShowPrefs] = useState(false);

  if (!notifDrawerOpen || !currentUser) return null;

  const isAdmin = currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Role-Isolated Header (No Admin tabs shown to Customers!) */}
        <div className="border-b border-stone-200 bg-stone-900 px-5 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-400" />
              <div>
                <h3 className="font-bold">
                  {isAdmin
                    ? lang === 'my'
                      ? 'Admin အသိပေးချက် စင်တာ'
                      : 'Admin Notification Center'
                    : lang === 'my'
                    ? 'ကျွန်ုပ်၏ အသိပေးချက်များ'
                    : 'My Notifications'}
                </h3>
                <div className="flex items-center gap-1 text-[11px] text-stone-400">
                  <Lock className="h-3 w-3 text-emerald-400" />
                  <span>
                    {isAdmin
                      ? 'Restricted to Authorized Admin Staff'
                      : `Private notifications for ${currentUser.fullName}`}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNotifDrawerOpen(false)}
              className="rounded-full p-1 text-stone-400 hover:bg-stone-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-5 py-2.5 text-xs">
          <button
            type="button"
            onClick={() => setShowPrefs(!showPrefs)}
            className="font-semibold text-stone-800 underline"
          >
            {showPrefs
              ? lang === 'my'
                ? 'အသိပေးချက်စာရင်း ပြန်ကြည့်ရန်'
                : 'Back to Notifications'
              : lang === 'my'
              ? 'အသိပေးချက် နှင့် Web Push ဆက်တင်များ'
              : 'Preferences & Web Push'}
          </button>
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="flex items-center gap-1 text-stone-600 hover:text-stone-900"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Mark all read</span>
          </button>
        </div>

        {showPrefs ? (
          <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
            {/* Web Push Lock Screen & Home Screen Card */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-stone-900">
                  <Smartphone className="h-4 w-4 text-amber-600" />
                  <span>Lock Screen & Home Screen Push</span>
                </div>
                <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 uppercase">
                  {pushPermissionState}
                </span>
              </div>
              <p className="mt-2 text-xs text-stone-600">
                Receive real-time order, MMQR payment, and price-drop alerts directly on your lock screen and home screen.
              </p>
              <button
                type="button"
                onClick={enableBrowserWebPush}
                className="mt-3 w-full rounded-xl bg-stone-900 py-2 text-xs font-semibold text-white hover:bg-stone-800"
              >
                {pushPermissionState === 'granted'
                  ? 'Web Push Active (Permission Granted)'
                  : 'Enable Browser Push Notifications'}
              </button>

              <div className="mt-3 space-y-1 border-t border-amber-200/80 pt-2.5 text-[11px] text-stone-600">
                <div className="flex items-center gap-1 font-semibold text-stone-800">
                  <Info className="h-3.5 w-3.5 text-amber-700" />
                  <span>PWA & OS Requirements:</span>
                </div>
                <ul className="list-disc space-y-0.5 pl-4">
                  <li>Requires HTTPS and explicit user permission.</li>
                  <li>On iPhone, add Yours Studio to your Home Screen (iOS 16.4+).</li>
                </ul>
              </div>
            </div>

            {/* Channel & Topic Toggles (Role-appropriate topics only!) */}
            <div className="space-y-2.5 rounded-2xl border border-stone-200 p-4">
              <div className="text-xs font-bold tracking-wider text-stone-400 uppercase">
                Notification Preferences
              </div>
              {(
                [
                  ['websocketEnabled', 'Real-time In-App Notifications'],
                  ['emailEnabled', 'Email Receipts & Updates'],
                  ['orderUpdates', 'Order & Delivery Updates'],
                  ['paymentAlerts', 'MMQR / Payment Verification Alerts'],
                  ...(!isAdmin
                    ? ([
                        ['priceDropAlerts', 'Wishlist Price-Drop Alerts'],
                        ['promotions', 'Promotional Offers'],
                      ] as [keyof typeof notifPrefs, string][])
                    : ([['lowStockAlerts', 'Inventory Low-Stock Warnings']] as [
                        keyof typeof notifPrefs,
                        string,
                      ][])),
                ] as [keyof typeof notifPrefs, string][]
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between py-1 text-xs font-medium text-stone-700"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={notifPrefs[key]}
                    onChange={(e) => updateNotifPrefs({ [key]: e.target.checked })}
                    className="h-4 w-4 accent-stone-900"
                  />
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 divide-y divide-stone-100 overflow-y-auto">
            {visibleNotifications.length === 0 ? (
              <div className="p-10 text-center text-sm text-stone-400">
                {lang === 'my' ? 'အသိပေးချက် အသစ်မရှိသေးပါ။' : 'You have no notifications yet.'}
              </div>
            ) : (
              visibleNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className={`block w-full px-5 py-4 text-left transition hover:bg-stone-50 ${
                    !n.isRead ? 'bg-amber-50/40' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                      {n.category}
                    </span>
                    <span className="text-[11px] text-stone-400">
                      {new Date(n.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-stone-900">
                    {lang === 'my' ? n.titleMy : n.titleEn}
                  </div>
                  <p className="mt-0.5 text-xs text-stone-600">
                    {lang === 'my' ? n.bodyMy : n.bodyEn}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5">
                    {n.channelsDelivered.map((ch) => (
                      <span
                        key={ch}
                        className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-2 py-0.5 text-[10px] font-medium text-stone-500"
                      >
                        <Wifi className="h-2.5 w-2.5" />
                        {ch}
                      </span>
                    ))}
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
