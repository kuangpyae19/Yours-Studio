export type Language = 'my' | 'en';

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';

export type AuthProvider = 'GOOGLE' | 'TELEGRAM' | 'EMAIL';

export type PaymentMethod = 'MMQR' | 'KBZ_PAY' | 'WAVE_PAY' | 'COD';

export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'PAYMENT_VERIFIED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCEL_REQUESTED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface StoreIntegrationConfig {
  googleClientId: string;
  telegramBotId: string;
  mmqrMerchantId: string;
  mmqrMerchantName: string;
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  username?: string;
  phone?: string;
  avatarUrl?: string;
  role: UserRole;
  authProvider: AuthProvider;
  providerSub?: string; // Unique Google 'sub' or Telegram User ID
  telegramUsername?: string;
  needsEmailBinding?: boolean;
  active: boolean;
  createdAt: string;
}

export interface DeliveryAddress {
  id: string;
  userId?: string;
  label: string;
  recipientName: string;
  phone: string;
  region: 'Yangon' | 'Mandalay' | 'Naypyidaw' | 'Bago' | 'Shan State' | 'Other Regions';
  township: string;
  streetAddress: string;
  isDefault: boolean;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameMy: string;
  icon: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  stockQty: number;
  lowStockThreshold: number;
}

export interface SizeGuideRow {
  size: string;
  chestCm: string;
  waistCm: string;
  lengthCm: string;
  fitNote: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  customerId?: string;
  customerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  moderationStatus: 'PENDING' | 'APPROVED' | 'HIDDEN';
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  brand: string;
  nameEn: string;
  nameMy: string;
  descriptionEn: string;
  descriptionMy: string;
  basePriceMmk: number;
  salePriceMmk?: number;
  images: string[];
  variants: ProductVariant[];
  specs: Record<string, string>;
  sizeGuide: SizeGuideRow[];
  shippingGuaranteeEn: string;
  shippingGuaranteeMy: string;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  active: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface WishlistItem {
  userId?: string;
  productId: string;
  savedPriceMmk: number;
  priceAlertEnabled: boolean;
  addedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  descriptionEn: string;
  descriptionMy: string;
  discountType: 'PERCENTAGE' | 'FIXED_MMK';
  discountValue: number;
  minOrderMmk: number;
  maxDiscountMmk?: number;
  usedCount: number;
  active: boolean;
  expiresAt: string;
}

export interface OrderLineItem {
  productId: string;
  variantId: string;
  productNameEn: string;
  productNameMy: string;
  image: string;
  size: string;
  colorName: string;
  unitPriceMmk: number;
  quantity: number;
  lineTotalMmk: number;
}

export interface DynamicPaymentRecord {
  transactionRef: string;
  provider: 'MMQR' | 'KBZ_PAY' | 'WAVE_PAY';
  purpose: 'FULL_PREPAID' | 'COD_DEPOSIT';
  amountMmk: number;
  mmqrPayload: string;
  status: 'PENDING' | 'SUBMITTED_FOR_VERIFY' | 'VERIFIED' | 'EXPIRED' | 'REFUNDED';
  customerSubmittedRef?: string;
  gatewayTxnId?: string;
  expiresAt: number; // epoch ms
  verifiedAt?: string;
}

export interface OrderTimelineStep {
  status: OrderStatus;
  labelEn: string;
  labelMy: string;
  timestamp: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  subtotalMmk: number;
  discountMmk: number;
  shippingFeeMmk: number;
  grandTotalMmk: number;
  depositRequiredMmk: number;
  paidAmountMmk: number;
  codRemainingMmk: number;
  address: DeliveryAddress;
  items: OrderLineItem[];
  payment: DynamicPaymentRecord;
  timeline: OrderTimelineStep[];
  trackingNumber?: string;
  cancelReason?: string;
  createdAt: string;
}

export type NotificationCenterTarget = 'CUSTOMER' | 'ADMIN';

export interface NotificationItem {
  id: string;
  recipientUserId?: string; // Strictly scopes customer notifications to that user
  targetCenter: NotificationCenterTarget;
  category: 'ORDER' | 'PAYMENT' | 'LOW_STOCK' | 'PRICE_DROP' | 'PROMO' | 'SYSTEM';
  titleEn: string;
  titleMy: string;
  bodyEn: string;
  bodyMy: string;
  isRead: boolean;
  channelsDelivered: ('WEBSOCKET' | 'EMAIL' | 'WEB_PUSH')[];
  createdAt: string;
}

export interface NotificationPreferences {
  websocketEnabled: boolean;
  emailEnabled: boolean;
  webPushEnabled: boolean;
  orderUpdates: boolean;
  paymentAlerts: boolean;
  priceDropAlerts: boolean;
  promotions: boolean;
  lowStockAlerts: boolean;
}

export interface AdminAuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  customerId?: string;
  customerName: string;
  orderNumber?: string;
  type: 'LIVE_CHAT' | 'COMPLAINT' | 'REFUND_REQUEST';
  subject: string;
  message: string;
  status: 'OPEN' | 'RESOLVED';
  adminReply?: string;
  createdAt: string;
}
