import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  ImagePlus,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Star,
  Tag,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMmk } from '../i18n/translations';
import { REVENUE_SERIES } from '../data/seedData';
import { downloadSalesReportCsv } from '../utils/mmqr';
import { processProductImageUpload } from '../utils/imageUpload';
import { OrderStatus, Product, ProductVariant } from '../types/marketplace';

type AdminTab =
  | 'OVERVIEW'
  | 'PRODUCTS'
  | 'INVENTORY'
  | 'ORDERS_PAYMENTS'
  | 'COUPONS_REVIEWS'
  | 'SUPPORT_CANCEL'
  | 'CUSTOMERS'
  | 'SUPER_ADMIN';

export const AdminDashboardView: React.FC = () => {
  const {
    lang,
    currentUser,
    setAuthModalOpen,
    storeConfig,
    updateStoreConfig,
    users,
    products,
    categories,
    allOrders,
    coupons,
    reviews,
    tickets,
    auditLogs,
    createOrUpdateProduct,
    deleteProduct,
    createCategory,
    updateVariantStock,
    adminUpdateOrderStatus,
    adminApproveCancelRefund,
    adminVerifyOrderPayment,
    createCoupon,
    moderateReview,
    resolveSupportTicket,
    superAdminCreateNormalAdmin,
    superAdminDeleteAdmin,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<AdminTab>('OVERVIEW');
  const [chartRange, setChartRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // --- PRODUCT CREATE / EDIT WITH MULTI-PHOTO UPLOAD ---
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodNameEn, setProdNameEn] = useState('');
  const [prodNameMy, setProdNameMy] = useState('');
  const [prodDescEn, setProdDescEn] = useState('');
  const [prodDescMy, setProdDescMy] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState(categories[0]?.id || 'cat-trad');
  const [prodBrand, setProdBrand] = useState('Yours Studio Signature');
  const [prodPrice, setProdPrice] = useState(75000);
  const [prodSalePrice, setProdSalePrice] = useState<string>('');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [prodFeatured, setProdFeatured] = useState(true);
  const [prodNewArrival, setProdNewArrival] = useState(true);
  const [prodVariants, setProdVariants] = useState<ProductVariant[]>([
    {
      id: `var-init-s`,
      sku: `YS-NEW-S`,
      size: 'S',
      colorName: 'Studio Ivory',
      colorHex: '#F5F0E6',
      stockQty: 10,
      lowStockThreshold: 4,
    },
    {
      id: `var-init-m`,
      sku: `YS-NEW-M`,
      size: 'M',
      colorName: 'Studio Ivory',
      colorHex: '#F5F0E6',
      stockQty: 12,
      lowStockThreshold: 4,
    },
  ]);

  // Variant draft adder
  const [varSize, setVarSize] = useState('L');
  const [varColorName, setVarColorName] = useState('Obsidian Black');
  const [varColorHex, setVarColorHex] = useState('#111827');
  const [varStock, setVarStock] = useState(10);

  // Category state
  const [catEn, setCatEn] = useState('');
  const [catMy, setCatMy] = useState('');

  // Coupon state
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'PERCENTAGE' | 'FIXED_MMK'>('PERCENTAGE');
  const [cpnValue, setCpnValue] = useState(15);
  const [cpnMinOrder, setCpnMinOrder] = useState(60000);

  // Support reply & Tracking inputs
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryLowOnly, setInventoryLowOnly] = useState(false);

  // Super Admin -> Create Normal Admin & Store Integration Config
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [adminFormErr, setAdminFormErr] = useState<string | null>(null);

  const [cfgGoogleId, setCfgGoogleId] = useState(storeConfig.googleClientId);
  const [cfgTelegramId, setCfgTelegramId] = useState(storeConfig.telegramBotId);
  const [cfgMmqrId, setCfgMmqrId] = useState(storeConfig.mmqrMerchantId);
  const [cfgCloudName, setCfgCloudName] = useState(storeConfig.cloudinaryCloudName);
  const [cfgCloudPreset, setCfgCloudPreset] = useState(storeConfig.cloudinaryUploadPreset);

  if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'SUPER_ADMIN')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Lock className="mx-auto h-10 w-10 text-stone-400" />
        <h2 className="mt-3 text-xl font-extrabold text-stone-900">Admin Authentication Required</h2>
        <p className="mt-1 text-xs text-stone-500">
          Sign in with an authorized Super Admin or Normal Admin username and password.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="mt-4 rounded-2xl bg-stone-900 px-6 py-3 text-xs font-bold text-white"
        >
          Open Admin Login
        </button>
      </div>
    );
  }

  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdNameEn('');
    setProdNameMy('');
    setProdDescEn('');
    setProdDescMy('');
    setProdCategoryId(categories[0]?.id || 'cat-trad');
    setProdBrand('Yours Studio Signature');
    setProdPrice(75000);
    setProdSalePrice('');
    setProdImages([]);
    setImageUrlDraft('');
    setProdFeatured(true);
    setProdNewArrival(true);
    setProdVariants([
      {
        id: `var-${Date.now()}-s`,
        sku: `YS-${Date.now().toString().slice(-4)}-S`,
        size: 'S',
        colorName: 'Studio Ivory',
        colorHex: '#F5F0E6',
        stockQty: 10,
        lowStockThreshold: 4,
      },
      {
        id: `var-${Date.now()}-m`,
        sku: `YS-${Date.now().toString().slice(-4)}-M`,
        size: 'M',
        colorName: 'Studio Ivory',
        colorHex: '#F5F0E6',
        stockQty: 12,
        lowStockThreshold: 4,
      },
    ]);
  };

  const loadProductForEdit = (p: Product) => {
    setEditingProductId(p.id);
    setProdNameEn(p.nameEn);
    setProdNameMy(p.nameMy);
    setProdDescEn(p.descriptionEn);
    setProdDescMy(p.descriptionMy);
    setProdCategoryId(p.categoryId);
    setProdBrand(p.brand);
    setProdPrice(p.basePriceMmk);
    setProdSalePrice(p.salePriceMmk ? String(p.salePriceMmk) : '');
    setProdImages([...p.images]);
    setProdFeatured(p.featured);
    setProdNewArrival(p.newArrival);
    setProdVariants(p.variants.map((v) => ({ ...v })));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const url = await processProductImageUpload(file, {
          cloudName: storeConfig.cloudinaryCloudName,
          uploadPreset: storeConfig.cloudinaryUploadPreset,
        });
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setProdImages((prev) => [...prev, ...uploadedUrls]);
        showToast(`${uploadedUrls.length} product photo(s) uploaded`);
      }
    } catch {
      showToast('Failed to process one or more image files');
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prodImages.length === 0) {
      showToast('Please upload at least 1 product photo from your device or paste an image URL');
      return;
    }
    if (prodVariants.length === 0) {
      showToast('Please add at least 1 size/color variant');
      return;
    }

    const parsedSale = prodSalePrice.trim() ? Number(prodSalePrice) : undefined;
    const existing = editingProductId ? products.find((p) => p.id === editingProductId) : undefined;
    const slug =
      existing?.slug ||
      `${prodNameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    createOrUpdateProduct(
      {
        slug,
        categoryId: prodCategoryId,
        brand: prodBrand.trim() || 'Yours Studio',
        nameEn: prodNameEn.trim(),
        nameMy: (prodNameMy.trim() || prodNameEn.trim()),
        descriptionEn:
          prodDescEn.trim() || 'Designed and crafted in-house by Yours Studio Myanmar.',
        descriptionMy:
          prodDescMy.trim() || 'Yours Studio မှ အရည်အသွေးမြင့် ကိုယ်ပိုင်ဒီဇိုင်းထုတ် ချုပ်လုပ်ထားပါသည်။',
        basePriceMmk: prodPrice,
        salePriceMmk: parsedSale && parsedSale > 0 && parsedSale < prodPrice ? parsedSale : undefined,
        images: prodImages,
        variants: prodVariants,
        specs: existing?.specs || { Material: 'Premium Yours Studio Fabric', Studio: 'Yangon Atelier' },
        sizeGuide: existing?.sizeGuide || [
          { size: 'S', chestCm: '88 cm', waistCm: '70 cm', lengthCm: '62 cm', fitNote: 'Slim Fit' },
          { size: 'M', chestCm: '93 cm', waistCm: '75 cm', lengthCm: '64 cm', fitNote: 'Regular Fit' },
          { size: 'L', chestCm: '98 cm', waistCm: '81 cm', lengthCm: '66 cm', fitNote: 'Relaxed Fit' },
        ],
        shippingGuaranteeEn: '100% Yours Studio Original • Yangon 1-2 Days • Nationwide 2-4 Days',
        shippingGuaranteeMy: 'Yours Studio အရည်အသွေး ၁၀၀% အာမခံ • ရန်ကုန် ၁-၂ ရက် • နယ်မြို့များ ၂-၄ ရက်',
        featured: prodFeatured,
        bestSeller: existing?.bestSeller ?? false,
        newArrival: prodNewArrival,
        active: true,
      },
      editingProductId || undefined
    );

    resetProductForm();
  };

  const totalRevenueMmk = allOrders
    .filter((o) => o.status !== 'CANCELLED' && o.status !== 'REFUNDED')
    .reduce((sum, o) => sum + o.grandTotalMmk, 0);

  const lowStockItems = products.flatMap((p) =>
    p.variants
      .filter((v) => v.stockQty <= v.lowStockThreshold)
      .map((v) => ({ product: p, variant: v }))
  );

  const bestSellingProducts = [...products].sort((a, b) => b.soldCount - a.soldCount);
  const series = REVENUE_SERIES[chartRange];
  const maxBar = Math.max(...series.map((d) => d.revenueMmk), 1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {/* Header + Export CSV */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-stone-950 p-6 text-white">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-stone-950 uppercase">
              {isSuperAdmin ? 'OWNER / SUPER ADMIN' : 'NORMAL ADMIN'}
            </span>
            <span className="text-xs text-stone-400">Signed in as {currentUser.fullName}</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold">Yours Studio Management Dashboard</h1>
        </div>

        <button
          type="button"
          onClick={() => downloadSalesReportCsv(allOrders)}
          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-emerald-500"
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Export Sales Report (Excel / CSV)</span>
          <Download className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 text-xs font-bold">
        {(
          [
            ['OVERVIEW', 'Overview & Reports'],
            ['PRODUCTS', 'Products & Photo Upload'],
            ['INVENTORY', `Inventory (${lowStockItems.length} Low)`],
            ['ORDERS_PAYMENTS', `Orders & Payments (${allOrders.length})`],
            ['COUPONS_REVIEWS', 'Coupons & Reviews'],
            ['SUPPORT_CANCEL', 'Support & Cancel Requests'],
            ['CUSTOMERS', 'Customers'],
            ['SUPER_ADMIN', isSuperAdmin ? 'Owner Settings & Admins' : 'Audit Logs'],
          ] as [AdminTab, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-xl px-3.5 py-2 transition ${
              tab === k ? 'bg-stone-900 text-amber-300' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. OVERVIEW, REVENUE CHARTS & BEST-SELLING PRODUCT REPORTS */}
      {tab === 'OVERVIEW' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-stone-200 bg-white p-5">
              <div className="text-xs font-semibold text-stone-500">Live Order Revenue</div>
              <div className="mt-1 text-2xl font-extrabold text-stone-900">
                {formatMmk(totalRevenueMmk, lang)}
              </div>
              <div className="mt-1 text-[11px] text-stone-500">
                From {allOrders.length} active store order(s)
              </div>
            </div>
            <div className="rounded-3xl border border-stone-200 bg-white p-5">
              <div className="text-xs font-semibold text-stone-500">Published Products</div>
              <div className="mt-1 text-2xl font-extrabold text-stone-900">{products.length}</div>
              <button
                type="button"
                onClick={() => setTab('PRODUCTS')}
                className="mt-1 text-[11px] font-bold text-amber-700 underline"
              >
                + Add Product with Photos →
              </button>
            </div>
            <div className="rounded-3xl border border-stone-200 bg-white p-5">
              <div className="text-xs font-semibold text-stone-500">Registered Customers</div>
              <div className="mt-1 text-2xl font-extrabold text-stone-900">
                {users.filter((u) => u.role === 'CUSTOMER').length}
              </div>
              <div className="mt-1 text-[11px] text-stone-500">Google, Telegram & Email</div>
            </div>
            <div className="rounded-3xl border border-amber-300 bg-amber-50 p-5">
              <div className="text-xs font-semibold text-amber-900">Low-Stock Alerts</div>
              <div className="mt-1 text-2xl font-extrabold text-amber-950">{lowStockItems.length} SKUs</div>
              <button
                type="button"
                onClick={() => setTab('INVENTORY')}
                className="mt-1 text-[11px] font-bold text-amber-800 underline"
              >
                Restock Inventory →
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-3xl border border-stone-200 bg-white p-6 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
                  <BarChart3 className="h-4 w-4 text-amber-600" />
                  <span>Store Revenue Analytics (MMK)</span>
                </div>
                <div className="flex gap-1 rounded-xl bg-stone-100 p-1 text-xs font-bold">
                  {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setChartRange(r)}
                      className={`rounded-lg px-3 py-1 capitalize ${
                        chartRange === r ? 'bg-stone-900 text-white' : 'text-stone-600'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex h-56 items-end gap-3 border-b border-stone-200 pb-2">
                {series.map((point) => {
                  const heightPct = Math.max(12, Math.round((point.revenueMmk / maxBar) * 100));
                  return (
                    <div key={point.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-[10px] font-bold text-stone-600">
                        {(point.revenueMmk / 1_000_000).toFixed(1)}M
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        title={`${point.revenueMmk.toLocaleString()} MMK (${point.orders} orders)`}
                        className="w-full max-w-12 rounded-t-2xl bg-gradient-to-t from-stone-900 to-amber-500 transition-all"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex gap-3 text-center text-[11px] font-bold text-stone-500">
                {series.map((point) => (
                  <div key={point.label} className="flex-1">
                    <div>{point.label}</div>
                    <div className="text-[10px] font-normal text-stone-400">{point.orders} ord</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-6">
              <h3 className="text-sm font-extrabold text-stone-900">Best-Selling Products</h3>
              <div className="mt-4 divide-y divide-stone-100 text-xs">
                {bestSellingProducts.slice(0, 5).map((p, idx) => {
                  const unit = p.salePriceMmk ?? p.basePriceMmk;
                  return (
                    <div key={p.id} className="flex items-center justify-between py-2.5">
                      <div className="min-w-0 pr-2">
                        <div className="truncate font-bold text-stone-900">
                          #{idx + 1} {p.nameEn}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {p.brand} • {p.soldCount} sold
                        </div>
                      </div>
                      <span className="shrink-0 font-extrabold text-stone-900">
                        {formatMmk(unit, lang)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCT MANAGEMENT WITH MULTI-PHOTO FILE UPLOAD & VARIANT BUILDER */}
      {tab === 'PRODUCTS' && (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Create / Edit Product Form with Multi-Image File Upload */}
            <form
              onSubmit={handleProductSubmit}
              className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 lg:col-span-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-stone-900">
                  {editingProductId ? 'Edit Product & Photos' : 'Add New Product to Yours Studio'}
                </h3>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-bold text-rose-600 underline"
                  >
                    Cancel Editing
                  </button>
                )}
              </div>

              {/* MULTI-PHOTO UPLOAD ZONE */}
              <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-stone-900">
                      <ImagePlus className="h-4 w-4 text-amber-600" />
                      <span>Product Photos ({prodImages.length} uploaded) *</span>
                    </div>
                    <p className="text-[11px] text-stone-500">
                      Select one or multiple JPG, PNG, or WEBP photos from your computer/phone.
                    </p>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleFilesSelected(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhotos}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-stone-800 disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingPhotos ? 'Processing...' : 'Upload Photos from Device'}</span>
                  </button>
                </div>

                {/* Optional Paste Image URL */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlDraft}
                    onChange={(e) => setImageUrlDraft(e.target.value)}
                    placeholder="Or paste an image URL (https://...)"
                    className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrlDraft.trim()) {
                        setProdImages((prev) => [...prev, imageUrlDraft.trim()]);
                        setImageUrlDraft('');
                      }
                    }}
                    className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-100"
                  >
                    + Add URL
                  </button>
                </div>

                {/* Uploaded Photo Gallery Preview */}
                {prodImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 pt-1">
                    {prodImages.map((img, idx) => (
                      <div
                        key={`${idx}-${img.slice(0, 24)}`}
                        className="group relative aspect-4/5 overflow-hidden rounded-2xl border border-stone-200 bg-white"
                      >
                        <img src={img} alt={`Photo ${idx + 1}`} className="h-full w-full object-cover" />
                        {idx === 0 ? (
                          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-stone-900/90 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setProdImages((prev) => [
                                prev[idx],
                                ...prev.filter((_, i) => i !== idx),
                              ])
                            }
                            title="Make Cover Photo"
                            className="absolute bottom-1.5 left-1.5 rounded-md bg-white/90 px-1.5 py-0.5 text-[9px] font-bold text-stone-900 shadow-xs"
                          >
                            <Star className="inline h-2.5 w-2.5" /> Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setProdImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1.5 right-1.5 rounded-full bg-rose-600 p-1 text-white shadow-xs"
                          title="Remove Photo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Names & Category */}
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <label className="block font-bold text-stone-700">Product Name (English) *</label>
                  <input
                    required
                    value={prodNameEn}
                    onChange={(e) => setProdNameEn(e.target.value)}
                    placeholder="e.g. Inya Silk Wrap Blouse"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700">Product Name (မြန်မာ) *</label>
                  <input
                    required
                    value={prodNameMy}
                    onChange={(e) => setProdNameMy(e.target.value)}
                    placeholder="ဥပမာ - အင်းယား ပိုးသားအင်္ကျီ"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700">Category</label>
                  <select
                    value={prodCategoryId}
                    onChange={(e) => setProdCategoryId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-semibold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEn} ({c.nameMy})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-stone-700">Collection / Line</label>
                  <input
                    required
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    placeholder="Yours Studio Signature"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700">Regular Price (MMK) *</label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={500}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700">Discount Sale Price (MMK, Optional)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={prodSalePrice}
                    onChange={(e) => setProdSalePrice(e.target.value)}
                    placeholder="Leave blank if no discount"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-700">Description (English)</label>
                  <textarea
                    rows={2}
                    value={prodDescEn}
                    onChange={(e) => setProdDescEn(e.target.value)}
                    placeholder="Fabric details, fit, and styling notes..."
                    className="mt-1 w-full rounded-xl border border-stone-300 p-2.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-700">Description (မြန်မာ)</label>
                  <textarea
                    rows={2}
                    value={prodDescMy}
                    onChange={(e) => setProdDescMy(e.target.value)}
                    placeholder="အသားအရည်အသွေးနှင့် ဒီဇိုင်းအကြောင်းအရာ..."
                    className="mt-1 w-full rounded-xl border border-stone-300 p-2.5"
                  />
                </div>
              </div>

              {/* Size & Color Variants Builder */}
              <div className="rounded-2xl border border-stone-200 p-4 space-y-3 text-xs">
                <div className="font-extrabold text-stone-900">Sizes, Colors & Stock Quantities</div>
                <div className="space-y-1.5">
                  {prodVariants.map((v, i) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          style={{ backgroundColor: v.colorHex }}
                          className="h-4 w-4 rounded-full border border-stone-300"
                        />
                        <span className="font-bold">
                          Size {v.size} — {v.colorName}
                        </span>
                        <span className="font-mono text-[11px] text-stone-400">({v.sku})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Stock:</span>
                        <input
                          type="number"
                          min={0}
                          value={v.stockQty}
                          onChange={(e) => {
                            const qty = Math.max(0, Number(e.target.value));
                            setProdVariants((prev) =>
                              prev.map((item, idx) => (idx === i ? { ...item, stockQty: qty } : item))
                            );
                          }}
                          className="w-16 rounded-lg border border-stone-300 bg-white px-2 py-1 font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => setProdVariants((prev) => prev.filter((_, idx) => idx !== i))}
                          className="text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-5">
                  <input
                    value={varSize}
                    onChange={(e) => setVarSize(e.target.value)}
                    placeholder="Size (S/M/L)"
                    className="rounded-xl border border-stone-300 px-2.5 py-1.5"
                  />
                  <input
                    value={varColorName}
                    onChange={(e) => setVarColorName(e.target.value)}
                    placeholder="Color Name"
                    className="rounded-xl border border-stone-300 px-2.5 py-1.5 sm:col-span-2"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={varColorHex}
                      onChange={(e) => setVarColorHex(e.target.value)}
                      className="h-8 w-8 cursor-pointer rounded-lg border border-stone-300"
                    />
                    <input
                      type="number"
                      min={0}
                      value={varStock}
                      onChange={(e) => setVarStock(Number(e.target.value))}
                      placeholder="Stock"
                      className="w-16 rounded-xl border border-stone-300 px-2 py-1.5"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!varSize.trim() || !varColorName.trim()) return;
                      setProdVariants((prev) => [
                        ...prev,
                        {
                          id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                          sku: `YS-${Date.now().toString().slice(-4)}-${varSize.trim().toUpperCase()}`,
                          size: varSize.trim(),
                          colorName: varColorName.trim(),
                          colorHex: varColorHex,
                          stockQty: Math.max(0, varStock),
                          lowStockThreshold: 4,
                        },
                      ]);
                    }}
                    className="rounded-xl bg-stone-900 px-3 py-1.5 font-bold text-white"
                  >
                    + Add Variant
                  </button>
                </div>
              </div>

              {/* Placement Flags */}
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-stone-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodFeatured}
                    onChange={(e) => setProdFeatured(e.target.checked)}
                    className="accent-stone-900"
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodNewArrival}
                    onChange={(e) => setProdNewArrival(e.target.checked)}
                    className="accent-stone-900"
                  />
                  <span>New Arrival Badge</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-stone-900 py-3 text-sm font-extrabold text-amber-300 hover:bg-stone-800"
              >
                {editingProductId ? 'Save Product Changes' : 'Publish Product to Storefront'}
              </button>
            </form>

            {/* Right Column: Category Manager & Existing Catalog */}
            <div className="space-y-6 lg:col-span-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (catEn.trim() && catMy.trim()) {
                    createCategory(catEn, catMy);
                    setCatEn('');
                    setCatMy('');
                  }
                }}
                className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5"
              >
                <h3 className="text-sm font-extrabold text-stone-900">Category Management</h3>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-700"
                    >
                      {c.nameEn} / {c.nameMy}
                    </span>
                  ))}
                </div>
                <input
                  required
                  value={catEn}
                  onChange={(e) => setCatEn(e.target.value)}
                  placeholder="New Category (EN)"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  value={catMy}
                  onChange={(e) => setCatMy(e.target.value)}
                  placeholder="New Category (မြန်မာ)"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl border border-stone-900 py-2 text-xs font-bold text-stone-900 hover:bg-stone-900 hover:text-white"
                >
                  + Add Category
                </button>
              </form>

              <div className="rounded-3xl border border-stone-200 bg-white p-5">
                <h3 className="mb-3 text-sm font-extrabold text-stone-900">
                  Store Catalog ({products.length} Items)
                </h3>
                <div className="max-h-[540px] divide-y divide-stone-100 overflow-y-auto text-xs">
                  {products.map((p) => {
                    const currentPrice = p.salePriceMmk ?? p.basePriceMmk;
                    return (
                      <div key={p.id} className="flex items-center justify-between gap-2 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={p.images[0]}
                            alt={p.nameEn}
                            className="h-14 w-12 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0">
                            <div className="truncate font-bold text-stone-900">{p.nameEn}</div>
                            <div className="text-stone-500">
                              {formatMmk(currentPrice, lang)} • {p.images.length} photo(s)
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => loadProductForEdit(p)}
                            className="rounded-xl border border-stone-200 p-2 text-stone-700 hover:bg-stone-100"
                            title="Edit Product & Photos"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(p.id)}
                            className="rounded-xl p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete Product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. INVENTORY & LOW-STOCK NOTIFICATIONS */}
      {tab === 'INVENTORY' && (() => {
        const q = inventorySearch.trim().toLowerCase();
        const filteredInventoryProducts = products
          .map((p) => {
            const matchingVariants = p.variants.filter((v) => {
              const matchesLow = !inventoryLowOnly || v.stockQty <= v.lowStockThreshold;
              if (!matchesLow) return false;
              if (!q) return true;
              return (
                p.nameEn.toLowerCase().includes(q) ||
                p.nameMy.includes(inventorySearch.trim()) ||
                p.brand.toLowerCase().includes(q) ||
                v.sku.toLowerCase().includes(q) ||
                v.size.toLowerCase().includes(q) ||
                v.colorName.toLowerCase().includes(q)
              );
            });
            return { product: p, variants: matchingVariants };
          })
          .filter((entry) => entry.variants.length > 0);

        return (
          <div className="space-y-4">
            {/* Search & Low-Stock Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-200 bg-white p-5">
              <div>
                <h3 className="text-sm font-extrabold text-stone-900">
                  {lang === 'my' ? 'ပစ္စည်းလက်ကျန် စီမံခန့်ခွဲမှု (Inventory)' : 'Live Inventory Management'}
                </h3>
                <p className="text-[11px] text-stone-500">
                  {lang === 'my'
                    ? 'ပစ္စည်းပုံ၊ ဆိုဒ်၊ အရောင်အလိုက် လက်ကျန်အရေအတွက်ကို -1 / +1 သို့မဟုတ် တိုက်ရိုက်ရိုက်ထည့်၍ ပြင်ဆင်နိုင်ပါသည်။'
                    : 'View each item with its photo, size, and color, and adjust stock with -1, +1, or direct input.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder={lang === 'my' ? 'အမည်၊ SKU၊ ဆိုဒ် ရှာရန်...' : 'Search item, SKU, size...'}
                    className="w-52 rounded-xl border border-stone-300 bg-stone-50 py-2 pr-3 pl-8 text-xs focus:border-stone-900 focus:bg-white focus:outline-hidden"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setInventoryLowOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    inventoryLowOnly
                      ? 'bg-amber-400 text-stone-950'
                      : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Low Stock Only ({lowStockItems.length})</span>
                </button>
              </div>
            </div>

            {filteredInventoryProducts.length === 0 ? (
              <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center text-xs text-stone-400">
                {lang === 'my' ? 'ကိုက်ညီသော ပစ္စည်းမတွေ့ရှိပါ။' : 'No matching inventory items found.'}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInventoryProducts.map(({ product: p, variants }) => {
                  const totalProductStock = p.variants.reduce((sum, item) => sum + item.stockQty, 0);
                  const currentPrice = p.salePriceMmk ?? p.basePriceMmk;
                  return (
                    <div
                      key={p.id}
                      className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xs"
                    >
                      {/* Product Header with Clear Photo & Name */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-stone-50/80 px-5 py-3.5">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={p.images[0]}
                            alt={p.nameEn}
                            className="h-16 w-14 shrink-0 rounded-2xl border border-stone-200 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold text-stone-900">
                              {p.nameEn}
                            </div>
                            <div className="text-xs text-stone-600">{p.nameMy}</div>
                            <div className="mt-0.5 text-[11px] font-semibold text-stone-500">
                              {p.brand} • {formatMmk(currentPrice, lang)}
                            </div>
                          </div>
                        </div>
                        <div className="rounded-2xl bg-white px-3.5 py-2 text-right ring-1 ring-stone-200">
                          <div className="text-[10px] font-bold tracking-wider text-stone-400 uppercase">
                            Total Stock
                          </div>
                          <div className="text-base font-extrabold text-stone-900">
                            {totalProductStock} {lang === 'my' ? 'ခု' : 'units'}
                          </div>
                        </div>
                      </div>

                      {/* Variant Rows with Clear Color Swatch, Size, Status & -1 / +1 Controls */}
                      <div className="divide-y divide-stone-100">
                        {variants.map((v) => {
                          const isOut = v.stockQty === 0;
                          const isLow = !isOut && v.stockQty <= v.lowStockThreshold;
                          return (
                            <div
                              key={v.id}
                              className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs ${
                                isOut
                                  ? 'bg-rose-50/50'
                                  : isLow
                                  ? 'bg-amber-50/50'
                                  : 'bg-white'
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-3">
                                <span
                                  style={{ backgroundColor: v.colorHex }}
                                  className="h-5 w-5 shrink-0 rounded-full border border-stone-300 shadow-2xs"
                                  title={v.colorName}
                                />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="rounded-md bg-stone-100 px-2 py-0.5 font-extrabold text-stone-900">
                                      Size {v.size}
                                    </span>
                                    <span className="font-bold text-stone-800">{v.colorName}</span>
                                  </div>
                                  <div className="mt-0.5 font-mono text-[11px] text-stone-400">
                                    SKU: {v.sku}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                {isOut ? (
                                  <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                                    OUT OF STOCK
                                  </span>
                                ) : isLow ? (
                                  <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-stone-950">
                                    LOW STOCK (&le;{v.lowStockThreshold})
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                    Healthy
                                  </span>
                                )}

                                <div className="flex items-center gap-1.5 rounded-2xl border border-stone-200 bg-white p-1">
                                  <button
                                    type="button"
                                    onClick={() => updateVariantStock(p.id, v.id, Math.max(0, v.stockQty - 1))}
                                    className="h-8 w-8 rounded-xl bg-stone-100 text-sm font-extrabold text-stone-800 transition hover:bg-stone-200"
                                    title="Decrease by 1"
                                  >
                                    -1
                                  </button>
                                  <input
                                    type="number"
                                    min={0}
                                    aria-label={`Stock quantity for ${p.nameEn} ${v.size} ${v.colorName}`}
                                    value={v.stockQty}
                                    onChange={(e) =>
                                      updateVariantStock(p.id, v.id, Math.max(0, Number(e.target.value) || 0))
                                    }
                                    className="h-8 w-14 rounded-xl border border-stone-200 text-center text-sm font-extrabold text-stone-900 focus:border-stone-900 focus:outline-hidden"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => updateVariantStock(p.id, v.id, v.stockQty + 1)}
                                    className="h-8 w-8 rounded-xl bg-stone-900 text-sm font-extrabold text-amber-300 transition hover:bg-stone-800"
                                    title="Increase by 1"
                                  >
                                    +1
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. ORDER & PAYMENT VERIFICATION MANAGEMENT */}
      {tab === 'ORDERS_PAYMENTS' && (
        <div className="space-y-4">
          {allOrders.length === 0 ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center text-xs text-stone-400">
              No customer orders have been placed yet.
            </div>
          ) : (
            allOrders.map((o) => (
              <div key={o.id} className="rounded-3xl border border-stone-200 bg-white p-5 text-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-sm font-extrabold text-stone-900">{o.orderNumber}</span>
                    <span className="ml-2 font-semibold text-stone-700">
                      {o.customerName} ({o.customerPhone})
                    </span>
                    <div className="mt-0.5 text-stone-500">
                      Deliver to: {o.address.recipientName} • {o.address.streetAddress}, {o.address.township},{' '}
                      {o.address.region}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 font-bold">
                      {o.paymentMethod} ({o.payment.status})
                    </span>
                    <select
                      value={o.status}
                      onChange={(e) =>
                        adminUpdateOrderStatus(
                          o.id,
                          e.target.value as OrderStatus,
                          trackingDrafts[o.id] || o.trackingNumber
                        )
                      }
                      className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 font-bold text-stone-900"
                    >
                      {(
                        [
                          'AWAITING_PAYMENT',
                          'PAYMENT_VERIFIED',
                          'PROCESSING',
                          'SHIPPED',
                          'OUT_FOR_DELIVERY',
                          'DELIVERED',
                          'CANCEL_REQUESTED',
                          'CANCELLED',
                          'REFUNDED',
                        ] as OrderStatus[]
                      ).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Ordered Products Breakdown */}
                <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                  <div className="mb-2 text-[11px] font-extrabold tracking-wide text-stone-600 uppercase">
                    {lang === 'my' ? 'မှာယူထားသော ပစ္စည်းများ' : 'Ordered Products'} ({o.items.reduce((sum, it) => sum + it.quantity, 0)}{' '}
                    {lang === 'my' ? 'ခု' : 'item(s)'})
                  </div>
                  <div className="divide-y divide-stone-200/70">
                    {o.items.map((it) => (
                      <div key={it.variantId} className="flex items-center justify-between gap-3 py-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={it.image}
                            alt={it.productNameEn}
                            className="h-14 w-12 shrink-0 rounded-xl border border-stone-200 bg-white object-cover"
                          />
                          <div className="min-w-0">
                            <div className="truncate font-bold text-stone-900">
                              {lang === 'my' ? it.productNameMy : it.productNameEn}
                            </div>
                            <div className="text-[11px] text-stone-500">
                              Size: <strong className="text-stone-700">{it.size}</strong> • Color:{' '}
                              <strong className="text-stone-700">{it.colorName}</strong> •{' '}
                              {formatMmk(it.unitPriceMmk, lang)} ×{' '}
                              <strong className="text-stone-900">{it.quantity}</strong>
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 font-extrabold text-stone-900">
                          {formatMmk(it.lineTotalMmk, lang)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 text-stone-600">
                  <div>
                    Grand Total: <strong>{formatMmk(o.grandTotalMmk, lang)}</strong> • Paid/Deposit:{' '}
                    <strong>{formatMmk(o.paidAmountMmk, lang)}</strong> • COD Remaining:{' '}
                    <strong>{formatMmk(o.codRemainingMmk, lang)}</strong>
                    {o.payment.customerSubmittedRef && (
                      <span className="ml-2 rounded-lg bg-amber-100 px-2 py-0.5 font-mono font-bold text-amber-950">
                        Customer Txn ID: {o.payment.customerSubmittedRef}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      value={trackingDrafts[o.id] ?? o.trackingNumber ?? ''}
                      onChange={(e) => setTrackingDrafts({ ...trackingDrafts, [o.id]: e.target.value })}
                      placeholder="Courier Tracking #"
                      className="rounded-xl border border-stone-300 px-2.5 py-1 font-mono text-xs"
                    />
                    {o.payment.status !== 'VERIFIED' && o.payment.status !== 'REFUNDED' && (
                      <button
                        type="button"
                        onClick={() => adminVerifyOrderPayment(o.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 font-bold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Verify Payment ({formatMmk(o.payment.amountMmk, lang)})</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 5. COUPON & REVIEW MODERATION */}
      {tab === 'COUPONS_REVIEWS' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
              <Tag className="h-4 w-4 text-amber-600" />
              <span>Coupon Management</span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cpnCode.trim()) return;
                createCoupon({
                  code: cpnCode.trim().toUpperCase(),
                  descriptionEn: `${cpnValue}${cpnType === 'PERCENTAGE' ? '%' : ' MMK'} promotional code`,
                  descriptionMy: 'ပရိုမိုးရှင်း အထူးလျှော့ဈေးကုဒ်',
                  discountType: cpnType,
                  discountValue: cpnValue,
                  minOrderMmk: cpnMinOrder,
                  active: true,
                  expiresAt: '2027-12-31T23:59:59Z',
                });
                setCpnCode('');
              }}
              className="grid gap-2.5 rounded-2xl bg-stone-50 p-4 sm:grid-cols-2 text-xs"
            >
              <input
                required
                value={cpnCode}
                onChange={(e) => setCpnCode(e.target.value)}
                placeholder="CODE (e.g. THINGYAN15)"
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 font-bold uppercase"
              />
              <select
                value={cpnType}
                onChange={(e) => setCpnType(e.target.value as typeof cpnType)}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 font-semibold"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_MMK">Fixed Amount (MMK)</option>
              </select>
              <input
                type="number"
                value={cpnValue}
                onChange={(e) => setCpnValue(Number(e.target.value))}
                placeholder="Discount Value"
                className="rounded-xl border border-stone-300 bg-white px-3 py-2"
              />
              <input
                type="number"
                value={cpnMinOrder}
                onChange={(e) => setCpnMinOrder(Number(e.target.value))}
                placeholder="Min Order MMK"
                className="rounded-xl border border-stone-300 bg-white px-3 py-2"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-stone-900 py-2 font-bold text-white sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Promotional Code
              </button>
            </form>

            <div className="divide-y divide-stone-100 text-xs">
              {coupons.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-mono font-extrabold text-stone-900">{c.code}</span>
                    <div className="text-stone-500">{c.descriptionEn}</div>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    Active
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-stone-900">Customer Review Moderation</h3>
            <div className="space-y-3 text-xs">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-stone-100 bg-stone-50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">
                      {r.customerName} ({'★'.repeat(r.rating)})
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold">
                      {r.moderationStatus}
                    </span>
                  </div>
                  <p className="text-stone-700">{r.comment}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => moderateReview(r.id, 'APPROVED')}
                      className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateReview(r.id, 'HIDDEN')}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700"
                    >
                      Hide
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. LIVE CHAT, COMPLAINTS & PREPAID CANCEL/REFUND REQUESTS */}
      {tab === 'SUPPORT_CANCEL' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
              <MessageSquare className="h-4 w-4 text-amber-600" />
              <span>Customer Inquiries & Complaints</span>
            </div>
            {tickets.length === 0 ? (
              <p className="text-xs text-stone-400">No open customer tickets.</p>
            ) : (
              tickets.map((tk) => (
                <div key={tk.id} className="rounded-2xl border border-stone-200 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">
                      [{tk.type}] {tk.subject} — {tk.customerName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        tk.status === 'OPEN' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {tk.status}
                    </span>
                  </div>
                  <p className="text-stone-700">{tk.message}</p>
                  {tk.adminReply ? (
                    <div className="rounded-xl bg-stone-100 p-2.5 text-stone-700">
                      <strong>Admin Reply:</strong> {tk.adminReply}
                    </div>
                  ) : (
                    <div className="flex gap-2 pt-1">
                      <input
                        value={replyDrafts[tk.id] || ''}
                        onChange={(e) => setReplyDrafts({ ...replyDrafts, [tk.id]: e.target.value })}
                        placeholder="Write reply to customer..."
                        className="flex-1 rounded-xl border border-stone-300 px-3 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (replyDrafts[tk.id]?.trim()) {
                            resolveSupportTicket(tk.id, replyDrafts[tk.id]);
                          }
                        }}
                        className="rounded-xl bg-stone-900 px-3.5 py-1.5 font-bold text-white"
                      >
                        Send
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-stone-900">
              Prepaid Cancel & Refund Requests (Before Processing)
            </h3>
            {allOrders.filter((o) => o.status === 'CANCEL_REQUESTED').length === 0 ? (
              <p className="text-xs text-stone-400">No pending prepaid cancellation requests.</p>
            ) : (
              allOrders
                .filter((o) => o.status === 'CANCEL_REQUESTED')
                .map((o) => (
                  <div key={o.id} className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 text-xs space-y-2">
                    <div className="font-bold text-stone-900">
                      {o.orderNumber} — {o.customerName} ({formatMmk(o.paidAmountMmk, lang)} Paid)
                    </div>
                    <div className="text-stone-600">Reason: {o.cancelReason || 'Customer requested cancel'}</div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => adminApproveCancelRefund(o.id, true)}
                        className="rounded-xl bg-emerald-700 px-3 py-1.5 font-bold text-white"
                      >
                        Approve Refund
                      </button>
                      <button
                        type="button"
                        onClick={() => adminApproveCancelRefund(o.id, false)}
                        className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* 7. CUSTOMER ACCOUNTS */}
      {tab === 'CUSTOMERS' && (
        <div className="rounded-3xl border border-stone-200 bg-white p-6">
          <h3 className="mb-4 text-sm font-extrabold text-stone-900">Accounts & Identities</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 font-bold text-stone-600">
                <tr>
                  <th className="p-3">Full Name</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Auth Method</th>
                  <th className="p-3">Email / Username</th>
                  <th className="p-3">Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-bold text-stone-900">{u.fullName}</td>
                    <td className="p-3">
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3 font-semibold">{u.authProvider}</td>
                    <td className="p-3">{u.email || u.username || u.telegramUsername || '—'}</td>
                    <td className="p-3 font-mono text-stone-500">{u.phone || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. OWNER / SUPER ADMIN: CREATE NORMAL ADMINS, STORE OAUTH/CLOUDINARY KEYS & AUDIT LOGS */}
      {tab === 'SUPER_ADMIN' && (
        <div className="space-y-6">
          {isSuperAdmin ? (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Create & Manage Normal Admin Staff */}
              <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
                  <UserPlus className="h-4 w-4 text-amber-600" />
                  <span>Create Normal Admin Account (Username & Password)</span>
                </div>
                {adminFormErr && (
                  <div className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">
                    {adminFormErr}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setAdminFormErr(null);
                    const res = superAdminCreateNormalAdmin(
                      newAdminName,
                      newAdminUser,
                      newAdminEmail,
                      newAdminPass
                    );
                    if (!res.ok) {
                      setAdminFormErr(res.error || 'Error');
                    } else {
                      setNewAdminName('');
                      setNewAdminUser('');
                      setNewAdminEmail('');
                      setNewAdminPass('');
                    }
                  }}
                  className="space-y-2.5 text-xs"
                >
                  <input
                    required
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="Staff Full Name"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                  <input
                    required
                    value={newAdminUser}
                    onChange={(e) => setNewAdminUser(e.target.value)}
                    placeholder="Login Username (e.g. htet_admin)"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
                  />
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Staff Email"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newAdminPass}
                    onChange={(e) => setNewAdminPass(e.target.value)}
                    placeholder="Assign Password (min 6 chars)"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-stone-900 py-2.5 font-bold text-amber-300 hover:bg-stone-800"
                  >
                    Create Normal Admin Account
                  </button>
                </form>

                {/* Active Normal Admins List */}
                <div className="border-t border-stone-100 pt-3 space-y-2 text-xs">
                  <div className="font-bold text-stone-600">Current Normal Admin Accounts</div>
                  {users
                    .filter((u) => u.role === 'ADMIN')
                    .map((adm) => (
                      <div
                        key={adm.id}
                        className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2"
                      >
                        <div>
                          <span className="font-bold text-stone-900">{adm.fullName}</span>{' '}
                          <span className="font-mono text-stone-500">(@{adm.username})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => superAdminDeleteAdmin(adm.id)}
                          className="text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Real OAuth, Cloudinary & MMQR Merchant Configuration */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateStoreConfig({
                    googleClientId: cfgGoogleId.trim(),
                    telegramBotId: cfgTelegramId.trim(),
                    mmqrMerchantId: cfgMmqrId.trim() || 'MM104YOURSSTUDIO001',
                    cloudinaryCloudName: cfgCloudName.trim(),
                    cloudinaryUploadPreset: cfgCloudPreset.trim(),
                  });
                }}
                className="rounded-3xl border border-stone-200 bg-white p-6 space-y-3 text-xs"
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
                  <Settings className="h-4 w-4 text-amber-600" />
                  <span>OAuth, MMQR Merchant & Cloudinary Settings</span>
                </div>
                <div>
                  <label className="block font-bold text-stone-700">Google OAuth 2.0 Web Client ID</label>
                  <input
                    value={cfgGoogleId}
                    onChange={(e) => setCfgGoogleId(e.target.value)}
                    placeholder="xxxx.apps.googleusercontent.com"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700">Telegram Bot ID (@BotFather)</label>
                  <input
                    value={cfgTelegramId}
                    onChange={(e) => setCfgTelegramId(e.target.value)}
                    placeholder="e.g. 7123456789"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700">CBM MMQR Merchant ID</label>
                  <input
                    value={cfgMmqrId}
                    onChange={(e) => setCfgMmqrId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-stone-700">Cloudinary Cloud Name</label>
                    <input
                      value={cfgCloudName}
                      onChange={(e) => setCfgCloudName(e.target.value)}
                      placeholder="Optional CDN"
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700">Unsigned Upload Preset</label>
                    <input
                      value={cfgCloudPreset}
                      onChange={(e) => setCfgCloudPreset(e.target.value)}
                      placeholder="Optional preset"
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-stone-900 py-2.5 font-bold text-white hover:bg-stone-800"
                >
                  Save Store Integration Keys
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-3xl border border-amber-300 bg-amber-50 p-5 text-xs text-amber-950">
              <Lock className="h-5 w-5 shrink-0 text-amber-700" />
              <span>
                You are signed in as a <strong>Normal Admin</strong>. Provisioning new Admin accounts and editing
                OAuth / MMQR Merchant keys are restricted to the <strong>Super Admin (Owner)</strong>.
              </span>
            </div>
          )}

          {/* Admin Activity Audit Logs */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6">
            <div className="mb-4 flex items-center gap-2 text-sm font-extrabold text-stone-900">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <span>Admin Activity Audit Logs (Track Who Changed What)</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 font-bold text-stone-600">
                  <tr>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Actor & Role</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Entity</th>
                    <th className="p-3">Change Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="p-3 text-stone-500">{new Date(log.createdAt).toLocaleString()}</td>
                      <td className="p-3 font-bold text-stone-900">
                        {log.actorName}{' '}
                        <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px]">{log.actorRole}</span>
                      </td>
                      <td className="p-3 font-mono font-bold text-amber-800">{log.action}</td>
                      <td className="p-3">
                        {log.entityType}: <code className="font-mono">{log.entityId}</code>
                      </td>
                      <td className="p-3 text-stone-700">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
