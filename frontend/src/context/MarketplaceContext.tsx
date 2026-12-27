import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AdminAuditLog,
  CartItem,
  Category,
  Coupon,
  DeliveryAddress,
  Language,
  NotificationItem,
  NotificationPreferences,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  StoreIntegrationConfig,
  SupportTicket,
  UserAccount,
  WishlistItem,
} from '../types/marketplace';
import {
  SEED_ADDRESSES,
  SEED_AUDIT_LOGS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_TICKETS,
  SEED_USERS,
} from '../data/seedData';
import { translations } from '../i18n/translations';
import {
  calculateCodDepositMmk,
  calculateShippingFeeMmk,
  generateDynamicMmqrPayload,
} from '../utils/mmqr';

export type ActiveView =
  | 'HOME'
  | 'DISCOVER'
  | 'PRODUCT_DETAIL'
  | 'CHECKOUT'
  | 'ACCOUNT'
  | 'COMPARE'
  | 'ADMIN_DASHBOARD';

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
    Telegram?: {
      Login: {
        auth: (
          options: { bot_id: string; request_access?: string; lang?: string },
          callback: (
            data:
              | false
              | {
                  id: number;
                  first_name: string;
                  last_name?: string;
                  username?: string;
                  photo_url?: string;
                  auth_date: number;
                  hash: string;
                }
          ) => void
        ) => void;
      };
    };
  }
}

const STORAGE_KEY = 'yours_studio_prod_state_v2';

interface PersistedState {
  users: UserAccount[];
  passwords: Record<string, string>;
  currentUserId: string | null;
  categories: Category[];
  products: Product[];
  reviews: ProductReview[];
  coupons: Coupon[];
  addresses: DeliveryAddress[];
  orders: OrderRecord[];
  wishlist: WishlistItem[];
  cart: CartItem[];
  notifications: NotificationItem[];
  notifPrefs: NotificationPreferences;
  auditLogs: AdminAuditLog[];
  tickets: SupportTicket[];
  storeConfig: StoreIntegrationConfig;
}

function loadInitialState(): PersistedState {
  const defaultConfig: StoreIntegrationConfig = {
    googleClientId: (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GOOGLE_CLIENT_ID || '',
    telegramBotId: (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_TELEGRAM_BOT_ID || '',
    mmqrMerchantId: 'MM104YOURSSTUDIO001',
    mmqrMerchantName: 'YOURS STUDIO MYANMAR',
    cloudinaryCloudName:
      (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_CLOUDINARY_CLOUD_NAME || '',
    cloudinaryUploadPreset:
      (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_CLOUDINARY_UPLOAD_PRESET || '',
  };

  const defaultPasswords: Record<string, string> = {
    superadmin: 'YoursAdmin@2026',
    'owner@yoursstudio.com.mm': 'YoursAdmin@2026',
    staffadmin: 'StaffAdmin@2026',
    'staff@yoursstudio.com.mm': 'StaffAdmin@2026',
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        users: parsed.users?.length ? parsed.users : SEED_USERS,
        passwords: { ...defaultPasswords, ...(parsed.passwords || {}) },
        currentUserId: parsed.currentUserId ?? null,
        categories: parsed.categories?.length ? parsed.categories : SEED_CATEGORIES,
        products: parsed.products?.length ? parsed.products : SEED_PRODUCTS,
        reviews: parsed.reviews ?? SEED_REVIEWS,
        coupons: parsed.coupons?.length ? parsed.coupons : SEED_COUPONS,
        addresses: parsed.addresses ?? SEED_ADDRESSES,
        orders: parsed.orders ?? SEED_ORDERS,
        wishlist: parsed.wishlist ?? [],
        cart: parsed.cart ?? [],
        notifications: parsed.notifications ?? SEED_NOTIFICATIONS,
        notifPrefs: parsed.notifPrefs ?? {
          websocketEnabled: true,
          emailEnabled: true,
          webPushEnabled: false,
          orderUpdates: true,
          paymentAlerts: true,
          priceDropAlerts: true,
          promotions: true,
          lowStockAlerts: true,
        },
        auditLogs: parsed.auditLogs ?? SEED_AUDIT_LOGS,
        tickets: parsed.tickets ?? SEED_TICKETS,
        storeConfig: {
          ...defaultConfig,
          ...(parsed.storeConfig || {}),
          googleClientId: parsed.storeConfig?.googleClientId || defaultConfig.googleClientId,
          telegramBotId: parsed.storeConfig?.telegramBotId || defaultConfig.telegramBotId,
        },
      };
    }
  } catch {
    // Fallback to clean initial state
  }

  return {
    users: SEED_USERS,
    passwords: defaultPasswords,
    currentUserId: null,
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    reviews: SEED_REVIEWS,
    coupons: SEED_COUPONS,
    addresses: SEED_ADDRESSES,
    orders: SEED_ORDERS,
    wishlist: [],
    cart: [],
    notifications: SEED_NOTIFICATIONS,
    notifPrefs: {
      websocketEnabled: true,
      emailEnabled: true,
      webPushEnabled: false,
      orderUpdates: true,
      paymentAlerts: true,
      priceDropAlerts: true,
      promotions: true,
      lowStockAlerts: true,
    },
    auditLogs: SEED_AUDIT_LOGS,
    tickets: SEED_TICKETS,
    storeConfig: defaultConfig,
  };
}

interface MarketplaceContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  t: (typeof translations)['my'] | (typeof translations)['en'];
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  selectedProductSlug: string | null;
  openProduct: (slug: string) => void;

  // Store OAuth / Cloudinary / MMQR Configuration
  storeConfig: StoreIntegrationConfig;
  updateStoreConfig: (patch: Partial<StoreIntegrationConfig>) => void;

  // Real Authentication & Accounts
  currentUser: UserAccount | null;
  users: UserAccount[];
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  startRealGoogleLogin: () => Promise<{ ok: boolean; error?: string }>;
  startRealTelegramLogin: () => Promise<{ ok: boolean; error?: string }>;
  loginWithCredentials: (identifier: string, password: string) => { ok: boolean; error?: string };
  registerWithEmail: (fullName: string, email: string, password: string, phone: string) => { ok: boolean; error?: string };
  updateUserProfile: (patch: { fullName?: string; phone?: string; email?: string }) => void;
  bindEmailToAccount: (email: string) => void;
  logout: () => void;

  // Catalog, Search, Recently Viewed, Compare, Wishlist
  categories: Category[];
  products: Product[];
  reviews: ProductReview[];
  coupons: Coupon[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  recentlyViewedIds: string[];
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  wishlist: WishlistItem[];
  toggleWishlist: (productId: string) => void;
  togglePriceAlert: (productId: string) => void;
  addCustomerReview: (productId: string, rating: number, comment: string) => void;

  // Cart, Pre-MMQR Confirmation & Dynamic MMQR Checkout
  cart: CartItem[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (productId: string, variantId: string, qty?: number) => void;
  updateCartQty: (variantId: string, qty: number) => void;
  removeFromCart: (variantId: string) => void;
  userAddresses: DeliveryAddress[];
  addAddress: (addr: Omit<DeliveryAddress, 'id' | 'userId'>) => DeliveryAddress;
  userOrders: OrderRecord[];
  allOrders: OrderRecord[];
  activePaymentOrder: OrderRecord | null;
  setActivePaymentOrder: (o: OrderRecord | null) => void;
  placeOrderWithDynamicQr: (params: {
    address: DeliveryAddress;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    depositWallet: 'MMQR' | 'KBZ_PAY' | 'WAVE_PAY';
    couponCode?: string;
  }) => OrderRecord | null;
  submitCustomerPaymentReference: (orderId: string, txnRefInput: string) => void;
  adminVerifyOrderPayment: (orderId: string, gatewayRef?: string) => void;
  regenerateDynamicMmqr: (orderId: string) => void;
  requestCancelOrder: (orderId: string, reason: string) => { ok: boolean; message: string };

  // Strict Role-Scoped Notifications & PWA Web Push
  visibleNotifications: NotificationItem[];
  notifPrefs: NotificationPreferences;
  updateNotifPrefs: (prefs: Partial<NotificationPreferences>) => void;
  notifDrawerOpen: boolean;
  setNotifDrawerOpen: (open: boolean) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushPermissionState: NotificationPermission | 'unsupported';
  enableBrowserWebPush: () => Promise<void>;

  // Customer Support Ticket creation
  submitSupportMessage: (type: SupportTicket['type'], subject: string, message: string, orderNumber?: string) => void;

  // Normal Admin & Super Admin Operations
  auditLogs: AdminAuditLog[];
  tickets: SupportTicket[];
  createOrUpdateProduct: (
    product: Omit<Product, 'id' | 'createdAt' | 'ratingAvg' | 'reviewCount' | 'soldCount'>,
    existingId?: string
  ) => void;
  deleteProduct: (productId: string) => void;
  createCategory: (nameEn: string, nameMy: string) => void;
  updateVariantStock: (productId: string, variantId: string, newQty: number) => void;
  adminUpdateOrderStatus: (orderId: string, status: OrderStatus, trackingNumber?: string) => void;
  adminApproveCancelRefund: (orderId: string, approve: boolean) => void;
  createCoupon: (coupon: Omit<Coupon, 'id' | 'usedCount'>) => void;
  moderateReview: (reviewId: string, status: 'APPROVED' | 'HIDDEN') => void;
  resolveSupportTicket: (ticketId: string, reply: string) => void;
  superAdminCreateNormalAdmin: (
    fullName: string,
    username: string,
    email: string,
    password: string
  ) => { ok: boolean; error?: string };
  superAdminDeleteAdmin: (userId: string) => void;

  // Toast feedback
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);

  const [lang, setLang] = useState<Language>('my');
  const [activeView, setActiveView] = useState<ActiveView>('HOME');
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);

  const [storeConfig, setStoreConfig] = useState<StoreIntegrationConfig>(initial.storeConfig);
  const [users, setUsers] = useState<UserAccount[]>(initial.users);
  const [passwords, setPasswords] = useState<Record<string, string>>(initial.passwords);
  const [currentUserId, setCurrentUserId] = useState<string | null>(initial.currentUserId);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>(initial.categories);
  const [products, setProducts] = useState<Product[]>(initial.products);
  const [reviews, setReviews] = useState<ProductReview[]>(initial.reviews);
  const [coupons, setCoupons] = useState<Coupon[]>(initial.coupons);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(['prod-1', 'prod-4']);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>(initial.wishlist);

  const [cart, setCart] = useState<CartItem[]>(initial.cart);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(initial.addresses);
  const [orders, setOrders] = useState<OrderRecord[]>(initial.orders);
  const [activePaymentOrder, setActivePaymentOrder] = useState<OrderRecord | null>(null);

  const [notifications, setNotifications] = useState<NotificationItem[]>(initial.notifications);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(initial.notifPrefs);
  const [pushPermissionState, setPushPermissionState] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>(initial.auditLogs);
  const [tickets, setTickets] = useState<SupportTicket[]>(initial.tickets);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  // Persist production state across refreshes
  useEffect(() => {
    try {
      const snapshot: PersistedState = {
        users,
        passwords,
        currentUserId,
        categories,
        products,
        reviews,
        coupons,
        addresses,
        orders,
        wishlist,
        cart,
        notifications,
        notifPrefs,
        auditLogs,
        tickets,
        storeConfig,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Storage quota safeguard
    }
  }, [
    users,
    passwords,
    currentUserId,
    categories,
    products,
    reviews,
    coupons,
    addresses,
    orders,
    wishlist,
    cart,
    notifications,
    notifPrefs,
    auditLogs,
    tickets,
    storeConfig,
  ]);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const updateStoreConfig = (patch: Partial<StoreIntegrationConfig>) => {
    setStoreConfig((prev) => ({ ...prev, ...patch }));
    showToast(lang === 'my' ? 'ဆက်တင်များ သိမ်းဆည်းပြီးပါပြီ' : 'Store integration settings saved');
  };

  // STRICT NOTIFICATION PRIVACY:
  // - Customers ONLY ever see notifications where targetCenter === 'CUSTOMER' AND recipientUserId === currentUser.id
  // - Admins / Super Admins ONLY see targetCenter === 'ADMIN'
  const visibleNotifications = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN') {
      return notifications.filter((n) => n.targetCenter === 'ADMIN');
    }
    return notifications.filter(
      (n) => n.targetCenter === 'CUSTOMER' && n.recipientUserId === currentUser.id
    );
  }, [notifications, currentUser]);

  const userAddresses = useMemo(() => {
    if (!currentUser) return [];
    return addresses.filter((a) => !a.userId || a.userId === currentUser.id);
  }, [addresses, currentUser]);

  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    return orders.filter((o) => o.customerId === currentUser.id);
  }, [orders, currentUser]);

  const userWishlist = useMemo(() => {
    if (!currentUser) return [];
    return wishlist.filter((w) => !w.userId || w.userId === currentUser.id);
  }, [wishlist, currentUser]);

  const pushNotification = (
    item: Omit<NotificationItem, 'id' | 'isRead' | 'createdAt' | 'channelsDelivered'>
  ) => {
    const channels: ('WEBSOCKET' | 'EMAIL' | 'WEB_PUSH')[] = [];
    if (notifPrefs.websocketEnabled) channels.push('WEBSOCKET');
    if (notifPrefs.emailEnabled) channels.push('EMAIL');
    if (notifPrefs.webPushEnabled && pushPermissionState === 'granted') {
      channels.push('WEB_PUSH');
      // Only fire browser OS notification if it belongs to the currently signed-in user's role!
      const isForCurrentAdmin =
        item.targetCenter === 'ADMIN' &&
        (currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN');
      const isForCurrentCustomer =
        item.targetCenter === 'CUSTOMER' &&
        currentUser?.role === 'CUSTOMER' &&
        item.recipientUserId === currentUser.id;

      if (isForCurrentAdmin || isForCurrentCustomer) {
        try {
          new Notification(lang === 'my' ? item.titleMy : item.titleEn, {
            body: lang === 'my' ? item.bodyMy : item.bodyEn,
          });
        } catch {
          // Ignore OS push fallback error
        }
      }
    }

    const created: NotificationItem = {
      ...item,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isRead: false,
      channelsDelivered: channels.length > 0 ? channels : ['WEBSOCKET'],
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [created, ...prev]);
  };

  const recordAudit = (action: string, entityType: string, entityId: string, details: string) => {
    const actor = currentUser ?? SEED_USERS[0];
    const log: AdminAuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      actorName: actor.fullName,
      actorRole: actor.role,
      action,
      entityType,
      entityId,
      details,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [log, ...prev]);
  };

  const openProduct = (slug: string) => {
    setSelectedProductSlug(slug);
    const found = products.find((p) => p.slug === slug);
    if (found) {
      setRecentlyViewedIds((prev) => [found.id, ...prev.filter((id) => id !== found.id)].slice(0, 6));
    }
    setActiveView('PRODUCT_DETAIL');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- REAL GOOGLE OAUTH 2.0 (Google Identity Services) ---
  const startRealGoogleLogin = (): Promise<{ ok: boolean; error?: string }> => {
    return new Promise((resolve) => {
      const clientId = storeConfig.googleClientId.trim();
      if (!clientId) {
        resolve({
          ok: false,
          error:
            'Google OAuth Client ID is not configured yet. Paste your Google Cloud Web Client ID below (or in Super Admin -> Store Settings / frontend/.env).',
        });
        return;
      }
      if (!window.google?.accounts?.oauth2) {
        resolve({
          ok: false,
          error: 'Google Identity Services SDK is still loading or blocked by your network. Check internet connection.',
        });
        return;
      }

      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse.error || !tokenResponse.access_token) {
              resolve({ ok: false, error: `Google OAuth error: ${tokenResponse.error || 'Cancelled'}` });
              return;
            }
            try {
              const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
              });
              if (!res.ok) {
                resolve({ ok: false, error: 'Failed to verify Google user profile' });
                return;
              }
              const profile = (await res.json()) as {
                sub: string;
                name?: string;
                email?: string;
                picture?: string;
              };

              // Match strictly on Google's immutable 'sub' identifier
              const existing = users.find(
                (u) => u.authProvider === 'GOOGLE' && u.providerSub === profile.sub
              );
              if (existing) {
                setCurrentUserId(existing.id);
              } else {
                const created: UserAccount = {
                  id: `user-google-${Date.now()}`,
                  fullName: profile.name || profile.email?.split('@')[0] || 'Google Customer',
                  email: profile.email || '',
                  avatarUrl: profile.picture,
                  role: 'CUSTOMER',
                  authProvider: 'GOOGLE',
                  providerSub: profile.sub,
                  needsEmailBinding: !profile.email,
                  active: true,
                  createdAt: new Date().toISOString(),
                };
                setUsers((prev) => [...prev, created]);
                setCurrentUserId(created.id);
              }
              setAuthModalOpen(false);
              showToast(lang === 'my' ? 'Google အကောင့်ဖြင့် အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ' : 'Signed in with Google');
              resolve({ ok: true });
            } catch {
              resolve({ ok: false, error: 'Network error while verifying Google identity' });
            }
          },
        });
        tokenClient.requestAccessToken();
      } catch (err) {
        resolve({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to start Google OAuth popup',
        });
      }
    });
  };

  // --- REAL TELEGRAM LOGIN (Official oauth.telegram.org Popup) ---
  const startRealTelegramLogin = (): Promise<{ ok: boolean; error?: string }> => {
    return new Promise((resolve) => {
      const botId = storeConfig.telegramBotId.trim();
      if (!botId) {
        resolve({
          ok: false,
          error:
            'Telegram Bot ID is not configured yet. Paste your numeric Bot ID from @BotFather below (or in Super Admin -> Store Settings / frontend/.env).',
        });
        return;
      }
      if (!window.Telegram?.Login?.auth) {
        resolve({
          ok: false,
          error: 'Telegram Login SDK is not reachable. Check internet access to telegram.org.',
        });
        return;
      }

      try {
        window.Telegram.Login.auth(
          { bot_id: botId, request_access: 'write', lang: lang === 'my' ? 'en' : 'en' },
          (data) => {
            if (!data) {
              resolve({ ok: false, error: 'Telegram authorization was cancelled or domain is not registered in @BotFather (/setdomain).' });
              return;
            }
            const tgSub = String(data.id);
            const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ') || data.username || 'Telegram User';
            const existing = users.find((u) => u.authProvider === 'TELEGRAM' && u.providerSub === tgSub);

            if (existing) {
              setCurrentUserId(existing.id);
            } else {
              const created: UserAccount = {
                id: `user-tg-${Date.now()}`,
                fullName,
                email: '', // Telegram does not return email automatically
                avatarUrl: data.photo_url,
                role: 'CUSTOMER',
                authProvider: 'TELEGRAM',
                providerSub: tgSub,
                telegramUsername: data.username ? `@${data.username}` : undefined,
                needsEmailBinding: true,
                active: true,
                createdAt: new Date().toISOString(),
              };
              setUsers((prev) => [...prev, created]);
              setCurrentUserId(created.id);
            }
            setAuthModalOpen(false);
            showToast(lang === 'my' ? 'Telegram ဖြင့် အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ' : 'Signed in with Telegram');
            resolve({ ok: true });
          }
        );
      } catch (err) {
        resolve({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to launch Telegram Login popup',
        });
      }
    });
  };

  // --- REAL EMAIL & ADMIN USERNAME/PASSWORD AUTH ---
  const loginWithCredentials = (identifier: string, password: string) => {
    const key = identifier.trim().toLowerCase();
    if (!key || !password) {
      return { ok: false, error: 'Please enter both username/email and password' };
    }
    const user = users.find(
      (u) =>
        u.active &&
        ((u.email && u.email.toLowerCase() === key) ||
          (u.username && u.username.toLowerCase() === key))
    );
    if (!user) {
      return { ok: false, error: 'No account found with that email or username' };
    }

    const storedPwd =
      (user.username && passwords[user.username.toLowerCase()]) ||
      (user.email && passwords[user.email.toLowerCase()]);

    if (!storedPwd || password !== storedPwd) {
      return { ok: false, error: 'Incorrect password' };
    }

    setCurrentUserId(user.id);
    setAuthModalOpen(false);
    if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
      setActiveView('ADMIN_DASHBOARD');
    }
    showToast(lang === 'my' ? `ကြိုဆိုပါသည် ${user.fullName}` : `Signed in as ${user.fullName}`);
    return { ok: true };
  };

  const registerWithEmail = (fullName: string, email: string, password: string, phone: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters' };
    }
    if (users.some((u) => u.email && u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists' };
    }
    const created: UserAccount = {
      id: `user-cust-${Date.now()}`,
      fullName: fullName.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      role: 'CUSTOMER',
      authProvider: 'EMAIL',
      active: true,
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, created]);
    setPasswords((prev) => ({ ...prev, [cleanEmail]: password }));
    setCurrentUserId(created.id);
    setAuthModalOpen(false);
    showToast(lang === 'my' ? 'အကောင့်အသစ် ဖွင့်လှစ်ပြီး ဝင်ရောက်ပြီးပါပြီ' : 'Account created and signed in');
    return { ok: true };
  };

  const updateUserProfile = (patch: { fullName?: string; phone?: string; email?: string }) => {
    if (!currentUser) return;
    const updated: UserAccount = {
      ...currentUser,
      fullName: patch.fullName !== undefined ? patch.fullName : currentUser.fullName,
      phone: patch.phone !== undefined ? patch.phone : currentUser.phone,
      email: patch.email !== undefined ? patch.email.trim().toLowerCase() : currentUser.email,
      needsEmailBinding: patch.email ? false : currentUser.needsEmailBinding,
    };
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast(lang === 'my' ? 'အကောင့်အချက်အလက် သိမ်းဆည်းပြီးပါပြီ' : 'Profile updated');
  };

  const bindEmailToAccount = (email: string) => {
    updateUserProfile({ email });
  };

  const logout = () => {
    setCurrentUserId(null);
    setCart([]);
    setNotifDrawerOpen(false);
    setCartDrawerOpen(false);
    setActiveView('HOME');
    showToast(lang === 'my' ? 'အကောင့်မှ ထွက်ပြီးပါပြီ' : 'Signed out');
  };

  // --- SHOPPING ACTIONS (ENFORCE LOGIN BEFORE SHOPPING) ---
  const ensureLoggedIn = (): boolean => {
    if (!currentUser) {
      setAuthModalOpen(true);
      showToast(
        lang === 'my'
          ? 'စျေးခြင်းထဲမထည့်မီ အကောင့်အရင်ဝင်ပေးပါ'
          : 'Please sign in before adding items to bag or checking out'
      );
      return false;
    }
    return true;
  };

  const addToCart = (productId: string, variantId: string, qty = 1) => {
    if (!ensureLoggedIn()) return;
    const product = products.find((p) => p.id === productId);
    const variant = product?.variants.find((v) => v.id === variantId);
    if (!product || !variant || variant.stockQty <= 0) {
      showToast(lang === 'my' ? 'ပစ္စည်းလက်ကျန် မလုံလောက်ပါ' : 'Selected variant is out of stock');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variantId);
      if (existing) {
        const nextQty = Math.min(variant.stockQty, existing.quantity + qty);
        return prev.map((i) => (i.variantId === variantId ? { ...i, quantity: nextQty } : i));
      }
      return [...prev, { productId, variantId, quantity: Math.min(variant.stockQty, qty) }];
    });
    setCartDrawerOpen(true);
    showToast(lang === 'my' ? 'စျေးခြင်းထဲသို့ ထည့်သွင်းပြီးပါပြီ' : 'Added to shopping bag');
  };

  const updateCartQty = (variantId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(variantId);
      return;
    }
    setCart((prev) => prev.map((i) => (i.variantId === variantId ? { ...i, quantity: qty } : i)));
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId);
      if (prev.length >= 4) {
        showToast(lang === 'my' ? 'အများဆုံး ၄ မျိုးအထိ နှိုင်းယှဉ်နိုင်ပါသည်' : 'Compare up to 4 products at a time');
        return prev;
      }
      return [...prev, productId];
    });
  };

  const toggleWishlist = (productId: string) => {
    if (!ensureLoggedIn() || !currentUser) return;
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const price = prod.salePriceMmk ?? prod.basePriceMmk;
    setWishlist((prev) => {
      if (prev.some((w) => w.productId === productId && (!w.userId || w.userId === currentUser.id))) {
        return prev.filter((w) => !(w.productId === productId && (!w.userId || w.userId === currentUser.id)));
      }
      showToast(lang === 'my' ? 'Wishlist နှင့် စျေးကျသတိပေးချက် ဖွင့်ပြီးပါပြီ' : 'Saved to Wishlist with Price Alert');
      return [
        ...prev,
        {
          userId: currentUser.id,
          productId,
          savedPriceMmk: price,
          priceAlertEnabled: true,
          addedAt: new Date().toISOString(),
        },
      ];
    });
  };

  const togglePriceAlert = (productId: string) => {
    if (!currentUser) return;
    setWishlist((prev) =>
      prev.map((w) =>
        w.productId === productId && (!w.userId || w.userId === currentUser.id)
          ? { ...w, priceAlertEnabled: !w.priceAlertEnabled }
          : w
      )
    );
  };

  const addCustomerReview = (productId: string, rating: number, comment: string) => {
    if (!ensureLoggedIn() || !currentUser) return;
    const hasPurchased = orders.some(
      (o) => o.customerId === currentUser.id && o.items.some((it) => it.productId === productId)
    );
    const created: ProductReview = {
      id: `rev-${Date.now()}`,
      productId,
      customerId: currentUser.id,
      customerName: currentUser.fullName,
      rating,
      comment,
      verifiedPurchase: hasPurchased,
      moderationStatus: 'APPROVED',
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [created, ...prev]);
    showToast(lang === 'my' ? 'သုံးသပ်ချက် ရေးသားပေးသည့်အတွက် ကျေးဇူးတင်ပါသည်' : 'Review submitted');
  };

  const addAddress = (addr: Omit<DeliveryAddress, 'id' | 'userId'>): DeliveryAddress => {
    const created: DeliveryAddress = {
      ...addr,
      id: `addr-${Date.now()}`,
      userId: currentUser?.id,
    };
    setAddresses((prev) =>
      created.isDefault
        ? [created, ...prev.map((a) => (a.userId === currentUser?.id ? { ...a, isDefault: false } : a))]
        : [...prev, created]
    );
    return created;
  };

  // --- PLACE ORDER AFTER PRE-MMQR CONFIRMATION STEP ---
  const placeOrderWithDynamicQr: MarketplaceContextValue['placeOrderWithDynamicQr'] = ({
    address,
    customerPhone,
    paymentMethod,
    depositWallet,
    couponCode,
  }) => {
    if (!ensureLoggedIn() || !currentUser || cart.length === 0) return null;

    if (customerPhone && !currentUser.phone) {
      updateUserProfile({ phone: customerPhone });
    }

    const lineItems = cart
      .map((ci) => {
        const product = products.find((p) => p.id === ci.productId);
        const variant = product?.variants.find((v) => v.id === ci.variantId);
        if (!product || !variant) return null;
        const unitPrice = product.salePriceMmk ?? product.basePriceMmk;
        return {
          productId: product.id,
          variantId: variant.id,
          productNameEn: product.nameEn,
          productNameMy: product.nameMy,
          image: product.images[0],
          size: variant.size,
          colorName: variant.colorName,
          unitPriceMmk: unitPrice,
          quantity: ci.quantity,
          lineTotalMmk: unitPrice * ci.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const subtotal = lineItems.reduce((sum, li) => sum + li.lineTotalMmk, 0);

    let discount = 0;
    const matchedCoupon = couponCode
      ? coupons.find((c) => c.active && c.code.toLowerCase() === couponCode.trim().toLowerCase())
      : undefined;
    if (matchedCoupon && subtotal >= matchedCoupon.minOrderMmk) {
      const raw =
        matchedCoupon.discountType === 'PERCENTAGE'
          ? Math.round((subtotal * matchedCoupon.discountValue) / 100)
          : matchedCoupon.discountValue;
      discount = matchedCoupon.maxDiscountMmk ? Math.min(raw, matchedCoupon.maxDiscountMmk) : raw;
    }

    const shippingFee = calculateShippingFeeMmk(address.region, subtotal - discount);
    const grandTotal = Math.max(0, subtotal - discount + shippingFee);

    const isCod = paymentMethod === 'COD';
    const depositRequired = isCod ? calculateCodDepositMmk(grandTotal) : 0;
    const payableNow = isCod ? depositRequired : grandTotal;
    const codRemaining = isCod ? grandTotal - depositRequired : 0;

    const txRef = `YS-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const qrProvider = isCod ? depositWallet : paymentMethod;
    const mmqrPayload = generateDynamicMmqrPayload(payableNow, txRef, storeConfig.mmqrMerchantId);

    // Deduct stock & notify ADMIN ONLY if low stock
    setProducts((prev) =>
      prev.map((p) => {
        const orderedForProduct = lineItems.filter((li) => li.productId === p.id);
        if (orderedForProduct.length === 0) return p;
        const nextVariants = p.variants.map((v) => {
          const item = orderedForProduct.find((li) => li.variantId === v.id);
          if (!item) return v;
          const remaining = Math.max(0, v.stockQty - item.quantity);
          if (remaining <= v.lowStockThreshold) {
            pushNotification({
              targetCenter: 'ADMIN',
              category: 'LOW_STOCK',
              titleEn: `Low Stock Alert: ${p.nameEn} (${v.size})`,
              titleMy: `လက်ကျန်နည်းနေသည် - ${p.nameMy} (${v.size})`,
              bodyEn: `SKU ${v.sku} now has ${remaining} units left.`,
              bodyMy: `SKU ${v.sku} သည် လက်ကျန် ${remaining} ခုသာ ကျန်ပါတော့သည်။`,
            });
          }
          return { ...v, stockQty: remaining };
        });
        return { ...p, soldCount: p.soldCount + 1, variants: nextVariants };
      })
    );

    const orderNumber = `YS-${Math.floor(100000 + Math.random() * 899999)}`;
    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      orderNumber,
      customerId: currentUser.id,
      customerName: currentUser.fullName,
      customerEmail: currentUser.email,
      customerPhone: customerPhone || address.phone,
      status: 'AWAITING_PAYMENT',
      paymentMethod,
      couponCode: matchedCoupon?.code,
      subtotalMmk: subtotal,
      discountMmk: discount,
      shippingFeeMmk: shippingFee,
      grandTotalMmk: grandTotal,
      depositRequiredMmk: depositRequired,
      paidAmountMmk: 0,
      codRemainingMmk: codRemaining,
      address,
      items: lineItems,
      payment: {
        transactionRef: txRef,
        provider: qrProvider,
        purpose: isCod ? 'COD_DEPOSIT' : 'FULL_PREPAID',
        amountMmk: payableNow,
        mmqrPayload,
        status: 'PENDING',
        expiresAt: Date.now() + 180_000, // 3 minutes Dynamic QR validity
      },
      timeline: [
        {
          status: 'AWAITING_PAYMENT',
          labelEn: isCod
            ? `Order Confirmed — Awaiting ${depositRequired.toLocaleString()} MMK COD Deposit`
            : `Order Confirmed — Awaiting ${grandTotal.toLocaleString()} MMK Dynamic MMQR`,
          labelMy: isCod
            ? `အော်ဒါအတည်ပြုပြီး — COD စရန် ${depositRequired.toLocaleString()} ကျပ် ပေးချေရန်စောင့်ဆိုင်းနေသည်`
            : `အော်ဒါအတည်ပြုပြီး — Dynamic MMQR ${grandTotal.toLocaleString()} ကျပ် ပေးချေရန်စောင့်ဆိုင်းနေသည်`,
          timestamp: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setActivePaymentOrder(newOrder);

    // Notify Admin Center of new order awaiting payment
    pushNotification({
      targetCenter: 'ADMIN',
      category: 'ORDER',
      titleEn: `New Order Placed — ${orderNumber}`,
      titleMy: `အော်ဒါအသစ် ရောက်ရှိသည် — ${orderNumber}`,
      bodyEn: `${currentUser.fullName} (${customerPhone || address.phone}) • Total ${grandTotal.toLocaleString()} MMK via ${paymentMethod}`,
      bodyMy: `${currentUser.fullName} • စုစုပေါင်း ${grandTotal.toLocaleString()} ကျပ် (${paymentMethod})`,
    });

    return newOrder;
  };

  const submitCustomerPaymentReference = (orderId: string, txnRefInput: string) => {
    const cleanRef = txnRefInput.trim();
    if (!cleanRef) return;
    const nowIso = new Date().toISOString();

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const updated: OrderRecord = {
          ...o,
          payment: {
            ...o.payment,
            status: 'SUBMITTED_FOR_VERIFY',
            customerSubmittedRef: cleanRef,
          },
          timeline: [
            ...o.timeline,
            {
              status: 'AWAITING_PAYMENT',
              labelEn: `Payment Transaction ID submitted (${cleanRef}) — Verifying`,
              labelMy: `ငွေလွှဲအမှတ်စဉ် (${cleanRef}) ပေးပို့ပြီး — စစ်ဆေးအတည်ပြုနေပါသည်`,
              timestamp: nowIso,
            },
          ],
        };
        setActivePaymentOrder(updated);

        pushNotification({
          targetCenter: 'ADMIN',
          category: 'PAYMENT',
          titleEn: `Payment Submitted for ${o.orderNumber}`,
          titleMy: `${o.orderNumber} အတွက် ငွေလွှဲအမှတ်စဉ် ရောက်ရှိသည်`,
          bodyEn: `${o.customerName} submitted ${o.payment.provider} Txn ID: ${cleanRef} (${o.payment.amountMmk.toLocaleString()} MMK).`,
          bodyMy: `${o.customerName} မှ ${o.payment.provider} အမှတ်စဉ် ${cleanRef} (${o.payment.amountMmk.toLocaleString()} ကျပ်) ပေးပို့ထားပါသည်။`,
        });

        return updated;
      })
    );

    showToast(
      lang === 'my'
        ? 'ငွေလွှဲအမှတ်စဉ် လက်ခံရရှိပါပြီ။ အတည်ပြုပြီးသည်နှင့် Notification ပို့ပေးပါမည်။'
        : 'Transaction reference submitted! You will be notified as soon as payment is verified.'
    );
  };

  const adminVerifyOrderPayment = (orderId: string, gatewayRef?: string) => {
    const nowIso = new Date().toISOString();

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const finalRef = gatewayRef || o.payment.customerSubmittedRef || `MMQR-${Date.now().toString().slice(-8)}`;
        const updated: OrderRecord = {
          ...o,
          status: 'PAYMENT_VERIFIED',
          paidAmountMmk: o.payment.amountMmk,
          payment: {
            ...o.payment,
            status: 'VERIFIED',
            gatewayTxnId: finalRef,
            verifiedAt: nowIso,
          },
          timeline: [
            ...o.timeline,
            {
              status: 'PAYMENT_VERIFIED',
              labelEn: `Payment Verified (${finalRef}) — ${o.payment.amountMmk.toLocaleString()} MMK`,
              labelMy: `ငွေပေးချေမှု အတည်ပြုပြီး (${finalRef}) — ${o.payment.amountMmk.toLocaleString()} ကျပ်`,
              timestamp: nowIso,
            },
          ],
        };
        if (activePaymentOrder?.id === orderId) {
          setActivePaymentOrder(updated);
        }

        // Notify ONLY that specific customer!
        pushNotification({
          recipientUserId: o.customerId,
          targetCenter: 'CUSTOMER',
          category: 'PAYMENT',
          titleEn: `Payment Verified — ${o.orderNumber}`,
          titleMy: `ငွေပေးချေမှု အောင်မြင်ပါသည် — ${o.orderNumber}`,
          bodyEn: `Your payment of ${o.payment.amountMmk.toLocaleString()} MMK (${finalRef}) has been verified.`,
          bodyMy: `သင်ပေးချေသော ${o.payment.amountMmk.toLocaleString()} ကျပ် (${finalRef}) ကို အတည်ပြုပြီးပါပြီ။`,
        });

        recordAudit(
          'VERIFY_PAYMENT',
          'ORDER',
          o.orderNumber,
          `Verified ${o.payment.amountMmk.toLocaleString()} MMK via ${o.payment.provider} (${finalRef})`
        );

        return updated;
      })
    );

    showToast('Payment verified');
  };

  const regenerateDynamicMmqr = (orderId: string) => {
    const newTxRef = `YS-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const refreshed: OrderRecord = {
          ...o,
          payment: {
            ...o.payment,
            transactionRef: newTxRef,
            mmqrPayload: generateDynamicMmqrPayload(
              o.payment.amountMmk,
              newTxRef,
              storeConfig.mmqrMerchantId
            ),
            status: 'PENDING',
            expiresAt: Date.now() + 180_000,
          },
        };
        setActivePaymentOrder(refreshed);
        return refreshed;
      })
    );
  };

  // STRICT CANCELLATION RULE:
  // - COD orders CANNOT be cancelled (5,000 / 10,000 MMK deposit rule).
  // - Orders in PROCESSING (or SHIPPED / OUT_FOR_DELIVERY / DELIVERED) CANNOT be cancelled!
  // - Only Prepaid orders in AWAITING_PAYMENT or PAYMENT_VERIFIED (before PROCESSING) can request cancellation.
  const requestCancelOrder = (orderId: string, reason: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return { ok: false, message: 'Order not found' };

    if (target.paymentMethod === 'COD') {
      return {
        ok: false,
        message:
          lang === 'my'
            ? 'အော်ဒါပယ်ဖျက်ငွေပြန်အမ်းခြင်းသည် Prepaid (အပြည့်ကြိုချေ) အော်ဒါများအတွက်သာ ဖြစ်ပါသည်။ COD စရန်ငွေ (၅,၀၀၀ / ၁၀,၀၀၀ ကျပ်) အား ပြန်အမ်းမပေးပါ။'
            : 'Order cancellation is only available for Prepaid orders. COD deposits (5,000 / 10,000 MMK) are non-refundable.',
      };
    }

    if (
      target.status === 'PROCESSING' ||
      target.status === 'SHIPPED' ||
      target.status === 'OUT_FOR_DELIVERY' ||
      target.status === 'DELIVERED'
    ) {
      return {
        ok: false,
        message:
          lang === 'my'
            ? 'Processing အဆင့်သို့ ရောက်ရှိပြီးသော (သို့) ပို့ဆောင်နေသော အော်ဒါများကို ပယ်ဖျက်၍ မရနိုင်တော့ပါ။'
            : 'Orders in Processing or already dispatched can no longer be cancelled.',
      };
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'CANCEL_REQUESTED',
              cancelReason: reason,
              timeline: [
                ...o.timeline,
                {
                  status: 'CANCEL_REQUESTED',
                  labelEn: `Customer requested prepaid cancellation: ${reason}`,
                  labelMy: `ဝယ်ယူသူမှ Prepaid အော်ဒါပယ်ဖျက်ရန် တောင်းဆိုခဲ့သည် - ${reason}`,
                  timestamp: new Date().toISOString(),
                },
              ],
            }
          : o
      )
    );

    pushNotification({
      targetCenter: 'ADMIN',
      category: 'ORDER',
      titleEn: `Prepaid Cancel Request — ${target.orderNumber}`,
      titleMy: `Prepaid အော်ဒါပယ်ဖျက်ရန် တောင်းဆိုချက် — ${target.orderNumber}`,
      bodyEn: `${target.customerName} requested refund (${target.paidAmountMmk.toLocaleString()} MMK) • Reason: ${reason}`,
      bodyMy: `ပြန်အမ်းငွေ ${target.paidAmountMmk.toLocaleString()} ကျပ် • အကြောင်းပြချက် - ${reason}`,
    });

    showToast(lang === 'my' ? 'ပယ်ဖျက်ရန် တောင်းဆိုမှု ပေးပို့ပြီးပါပြီ' : 'Cancellation request submitted');
    return { ok: true, message: lang === 'my' ? 'ပယ်ဖျက်ရန် တောင်းဆိုမှု ပေးပို့ပြီးပါပြီ' : 'Cancellation request submitted' };
  };

  // --- NOTIFICATIONS & BROWSER WEB PUSH ---
  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    const isAdmin = currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN';
    setNotifications((prev) =>
      prev.map((n) => {
        if (isAdmin && n.targetCenter === 'ADMIN') return { ...n, isRead: true };
        if (!isAdmin && n.targetCenter === 'CUSTOMER' && n.recipientUserId === currentUser.id) {
          return { ...n, isRead: true };
        }
        return n;
      })
    );
  };

  const updateNotifPrefs = (prefs: Partial<NotificationPreferences>) => {
    setNotifPrefs((prev) => ({ ...prev, ...prefs }));
    showToast(lang === 'my' ? 'အသိပေးချက် ဆက်တင်များ သိမ်းဆည်းပြီးပါပြီ' : 'Notification preferences saved');
  };

  const enableBrowserWebPush = async () => {
    if (!('Notification' in window)) {
      setPushPermissionState('unsupported');
      showToast('This browser does not support Web Push notifications');
      return;
    }
    const perm = await Notification.requestPermission();
    setPushPermissionState(perm);
    if (perm === 'granted') {
      setNotifPrefs((prev) => ({ ...prev, webPushEnabled: true }));
      showToast(
        lang === 'my'
          ? 'Lock Screen / Home Screen Web Push အသိပေးချက် ဖွင့်ပြီးပါပြီ!'
          : 'Browser Web Push notifications enabled!'
      );
    } else {
      setNotifPrefs((prev) => ({ ...prev, webPushEnabled: false }));
      showToast(
        lang === 'my'
          ? 'Notification ခွင့်ပြုချက် ငြင်းပယ်ထားပါသည်'
          : 'Notification permission denied in browser settings'
      );
    }
  };

  const submitSupportMessage = (
    type: SupportTicket['type'],
    subject: string,
    message: string,
    orderNumber?: string
  ) => {
    if (!ensureLoggedIn() || !currentUser) return;
    const created: SupportTicket = {
      id: `tkt-${Date.now()}`,
      customerId: currentUser.id,
      customerName: currentUser.fullName,
      orderNumber,
      type,
      subject,
      message,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };
    setTickets((prev) => [created, ...prev]);
    pushNotification({
      targetCenter: 'ADMIN',
      category: 'SYSTEM',
      titleEn: `New ${type}: ${subject}`,
      titleMy: `ဝယ်ယူသူထံမှ ဆက်သွယ်မှုအသစ် - ${subject}`,
      bodyEn: `From ${currentUser.fullName}: ${message}`,
      bodyMy: `${currentUser.fullName}: ${message}`,
    });
    showToast(lang === 'my' ? 'သင့်မက်ဆေ့ချ်ကို Admin ထံ ပေးပို့ပြီးပါပြီ' : 'Message sent to customer support');
  };

  // --- ADMIN & SUPER ADMIN ACTIONS ---
  const createOrUpdateProduct: MarketplaceContextValue['createOrUpdateProduct'] = (input, existingId) => {
    if (existingId) {
      const oldProduct = products.find((p) => p.id === existingId);
      const oldPrice = oldProduct ? oldProduct.salePriceMmk ?? oldProduct.basePriceMmk : Infinity;
      const newPrice = input.salePriceMmk ?? input.basePriceMmk;

      setProducts((prev) => prev.map((p) => (p.id === existingId ? { ...p, ...input } : p)));
      recordAudit('UPDATE_PRODUCT', 'PRODUCT', input.slug, `Updated product ${input.nameEn} (${newPrice.toLocaleString()} MMK)`);

      // Notify ONLY customers who wishlisted this item with Price Alert enabled
      if (newPrice < oldPrice) {
        const watchers = wishlist.filter((w) => w.productId === existingId && w.priceAlertEnabled && w.userId);
        watchers.forEach((w) => {
          pushNotification({
            recipientUserId: w.userId,
            targetCenter: 'CUSTOMER',
            category: 'PRICE_DROP',
            titleEn: `Price Drop Alert: ${input.nameEn}`,
            titleMy: `စျေးနှုန်းကျဆင်းမှု သတိပေးချက် - ${input.nameMy}`,
            bodyEn: `Now ${newPrice.toLocaleString()} MMK (was ${oldPrice.toLocaleString()} MMK)!`,
            bodyMy: `ယခင် ${oldPrice.toLocaleString()} ကျပ်မှ ယခု ${newPrice.toLocaleString()} ကျပ်သို့ စျေးချထားပါသည်!`,
          });
        });
      }
      showToast('Product updated');
    } else {
      const created: Product = {
        ...input,
        id: `prod-${Date.now()}`,
        ratingAvg: 5.0,
        reviewCount: 0,
        soldCount: 0,
        createdAt: new Date().toISOString(),
      };
      setProducts((prev) => [created, ...prev]);
      recordAudit('CREATE_PRODUCT', 'PRODUCT', created.slug, `Published new product ${created.nameEn} with ${created.images.length} photo(s)`);
      showToast('New product published to Yours Studio');
    }
  };

  const deleteProduct = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    if (target) {
      recordAudit('DELETE_PRODUCT', 'PRODUCT', target.slug, `Deleted product ${target.nameEn}`);
    }
    showToast('Product deleted');
  };

  const createCategory = (nameEn: string, nameMy: string) => {
    const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created: Category = { id: `cat-${Date.now()}`, slug, nameEn, nameMy, icon: 'Tag' };
    setCategories((prev) => [...prev, created]);
    recordAudit('CREATE_CATEGORY', 'CATEGORY', slug, `Added category ${nameEn} / ${nameMy}`);
    showToast('Category added');
  };

  const updateVariantStock = (productId: string, variantId: string, newQty: number) => {
    const safeQty = Math.max(0, newQty);
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          variants: p.variants.map((v) => (v.id === variantId ? { ...v, stockQty: safeQty } : v)),
        };
      })
    );
    recordAudit('UPDATE_INVENTORY', 'VARIANT', variantId, `Adjusted stock quantity to ${safeQty}`);
    showToast('Inventory updated');
  };

  const adminUpdateOrderStatus = (orderId: string, status: OrderStatus, trackingNumber?: string) => {
    let targetCustomerId: string | null = null;
    let targetOrderNumber = orderId;

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        targetCustomerId = o.customerId;
        targetOrderNumber = o.orderNumber;
        return {
          ...o,
          status,
          trackingNumber: trackingNumber !== undefined ? trackingNumber : o.trackingNumber,
          timeline: [
            ...o.timeline,
            {
              status,
              labelEn: `Status updated to ${status}${trackingNumber ? ` (Tracking: ${trackingNumber})` : ''}`,
              labelMy: `အော်ဒါအခြေအနေ ${status} သို့ ပြောင်းလဲပြီး`,
              timestamp: new Date().toISOString(),
            },
          ],
        };
      })
    );

    recordAudit('UPDATE_ORDER_STATUS', 'ORDER', targetOrderNumber, `Changed order status to ${status}`);

    if (targetCustomerId) {
      pushNotification({
        recipientUserId: targetCustomerId,
        targetCenter: 'CUSTOMER',
        category: 'ORDER',
        titleEn: `Order ${targetOrderNumber}: ${status.replace(/_/g, ' ')}`,
        titleMy: `အော်ဒါ ${targetOrderNumber} - ${status.replace(/_/g, ' ')}`,
        bodyEn: `Your order status is now ${status.replace(/_/g, ' ')}.`,
        bodyMy: `သင့်အော်ဒါသည် ${status.replace(/_/g, ' ')} အဆင့်သို့ ရောက်ရှိနေပါပြီ။`,
      });
    }
    showToast(`Order updated to ${status}`);
  };

  const adminApproveCancelRefund = (orderId: string, approve: boolean) => {
    const nextStatus: OrderStatus = approve ? 'REFUNDED' : 'PAYMENT_VERIFIED';
    adminUpdateOrderStatus(orderId, nextStatus);
    recordAudit(
      approve ? 'APPROVE_PREPAID_REFUND' : 'REJECT_CANCEL_REQUEST',
      'ORDER',
      orderId,
      approve ? 'Approved prepaid cancellation & wallet refund' : 'Rejected cancellation request'
    );
  };

  const createCoupon = (coupon: Omit<Coupon, 'id' | 'usedCount'>) => {
    const created: Coupon = { ...coupon, id: `cpn-${Date.now()}`, usedCount: 0 };
    setCoupons((prev) => [created, ...prev]);
    recordAudit('CREATE_COUPON', 'COUPON', created.code, `Created promo code ${created.code}`);
    showToast(`Coupon ${created.code} created`);
  };

  const moderateReview = (reviewId: string, status: 'APPROVED' | 'HIDDEN') => {
    setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, moderationStatus: status } : r)));
    recordAudit('MODERATE_REVIEW', 'REVIEW', reviewId, `Set review moderation status to ${status}`);
    showToast(`Review ${status.toLowerCase()}`);
  };

  const resolveSupportTicket = (ticketId: string, reply: string) => {
    let customerId: string | undefined;
    let subject = '';
    setTickets((prev) =>
      prev.map((tk) => {
        if (tk.id !== ticketId) return tk;
        customerId = tk.customerId;
        subject = tk.subject;
        return { ...tk, status: 'RESOLVED', adminReply: reply };
      })
    );
    if (customerId) {
      pushNotification({
        recipientUserId: customerId,
        targetCenter: 'CUSTOMER',
        category: 'SYSTEM',
        titleEn: `Support Reply: ${subject}`,
        titleMy: `Yours Studio မှ အကြောင်းပြန်ကြားချက် - ${subject}`,
        bodyEn: reply,
        bodyMy: reply,
      });
    }
    recordAudit('RESOLVE_SUPPORT_TICKET', 'TICKET', ticketId, `Replied to customer ticket: ${reply.slice(0, 60)}`);
    showToast('Reply sent & ticket resolved');
  };

  const superAdminCreateNormalAdmin = (
    fullName: string,
    username: string,
    email: string,
    password: string
  ) => {
    if (currentUser?.role !== 'SUPER_ADMIN') {
      return { ok: false, error: 'Only Super Admin can create Normal Admin accounts' };
    }
    const cleanUser = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters' };
    }
    if (users.some((u) => u.username?.toLowerCase() === cleanUser)) {
      return { ok: false, error: 'Username already taken' };
    }
    const created: UserAccount = {
      id: `user-adm-${Date.now()}`,
      fullName: fullName.trim(),
      username: cleanUser,
      email: cleanEmail,
      role: 'ADMIN',
      authProvider: 'EMAIL',
      active: true,
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, created]);
    setPasswords((prev) => ({
      ...prev,
      [cleanUser]: password,
      ...(cleanEmail ? { [cleanEmail]: password } : {}),
    }));
    recordAudit(
      'CREATE_NORMAL_ADMIN',
      'ADMIN_USER',
      cleanUser,
      `Super Admin provisioned Normal Admin @${cleanUser} (${fullName})`
    );
    showToast(`Normal Admin @${cleanUser} created`);
    return { ok: true };
  };

  const superAdminDeleteAdmin = (userId: string) => {
    if (currentUser?.role !== 'SUPER_ADMIN') return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === 'SUPER_ADMIN') return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    recordAudit('REMOVE_NORMAL_ADMIN', 'ADMIN_USER', target.username || target.id, `Removed Normal Admin ${target.fullName}`);
    showToast('Normal Admin removed');
  };

  return (
    <MarketplaceContext.Provider
      value={{
        lang,
        setLang,
        t: translations[lang],
        activeView,
        setActiveView,
        selectedProductSlug,
        openProduct,
        storeConfig,
        updateStoreConfig,
        currentUser,
        users,
        authModalOpen,
        setAuthModalOpen,
        startRealGoogleLogin,
        startRealTelegramLogin,
        loginWithCredentials,
        registerWithEmail,
        updateUserProfile,
        bindEmailToAccount,
        logout,
        categories,
        products,
        reviews,
        coupons,
        searchQuery,
        setSearchQuery,
        selectedCategoryId,
        setSelectedCategoryId,
        recentlyViewedIds,
        compareIds,
        toggleCompare,
        wishlist: userWishlist,
        toggleWishlist,
        togglePriceAlert,
        addCustomerReview,
        cart,
        cartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        userAddresses,
        addAddress,
        userOrders,
        allOrders: orders,
        activePaymentOrder,
        setActivePaymentOrder,
        placeOrderWithDynamicQr,
        submitCustomerPaymentReference,
        adminVerifyOrderPayment,
        regenerateDynamicMmqr,
        requestCancelOrder,
        visibleNotifications,
        notifPrefs,
        updateNotifPrefs,
        notifDrawerOpen,
        setNotifDrawerOpen,
        markNotificationRead,
        markAllNotificationsRead,
        pushPermissionState,
        enableBrowserWebPush,
        submitSupportMessage,
        auditLogs,
        tickets,
        createOrUpdateProduct,
        deleteProduct,
        createCategory,
        updateVariantStock,
        adminUpdateOrderStatus,
        adminApproveCancelRefund,
        createCoupon,
        moderateReview,
        resolveSupportTicket,
        superAdminCreateNormalAdmin,
        superAdminDeleteAdmin,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
