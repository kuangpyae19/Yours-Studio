import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Send,
  Tag,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMmk } from '../i18n/translations';
import { calculateCodDepositMmk, calculateShippingFeeMmk } from '../utils/mmqr';
import { DeliveryAddress, PaymentMethod } from '../types/marketplace';

export const CartDrawer: React.FC = () => {
  const {
    lang,
    t,
    cart,
    products,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    setActiveView,
  } = useMarketplace();

  if (!cartDrawerOpen) return null;

  const detailed = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      const variant = product?.variants.find((v) => v.id === ci.variantId);
      if (!product || !variant) return null;
      const unitPrice = product.salePriceMmk ?? product.basePriceMmk;
      return { ...ci, product, variant, unitPrice, lineTotal: unitPrice * ci.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailed.reduce((sum, item) => sum + item.lineTotal, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h3 className="text-base font-extrabold text-stone-900">{t.cartTitle}</h3>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 divide-y divide-stone-100 overflow-y-auto p-5">
          {detailed.length === 0 ? (
            <div className="py-16 text-center text-sm text-stone-400">
              {lang === 'my' ? 'စျေးခြင်းတောင်းထဲတွင် ပစ္စည်းမရှိသေးပါ' : 'Your shopping bag is empty.'}
            </div>
          ) : (
            detailed.map((item) => (
              <div key={item.variantId} className="flex gap-3 py-4">
                <img
                  src={item.product.images[0]}
                  alt={item.product.nameEn}
                  className="h-20 w-16 rounded-2xl object-cover"
                />
                <div className="flex-1">
                  <div className="text-xs font-bold text-stone-900">
                    {lang === 'my' ? item.product.nameMy : item.product.nameEn}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">
                    {item.variant.size} • {item.variant.colorName}
                  </div>
                  <div className="mt-1 text-xs font-extrabold text-stone-900">
                    {formatMmk(item.lineTotal, lang)}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-xl border border-stone-200">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                        className="px-2.5 py-0.5 text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="px-2 text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.variantId, Math.min(item.variant.stockQty, item.quantity + 1))
                        }
                        className="px-2.5 py-0.5 text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {detailed.length > 0 && (
          <div className="space-y-3 border-t border-stone-200 bg-stone-50 p-5">
            <div className="flex items-center justify-between text-sm font-extrabold text-stone-900">
              <span>Subtotal</span>
              <span>{formatMmk(subtotal, lang)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                setActiveView('CHECKOUT');
              }}
              className="w-full rounded-2xl bg-stone-900 py-3.5 text-sm font-bold text-white hover:bg-stone-800"
            >
              {lang === 'my' ? 'အော်ဒါအချက်အလက် ဖြည့်သွင်းရန် ဆက်သွားမည်' : 'Proceed to Checkout'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const CheckoutView: React.FC = () => {
  const {
    lang,
    t,
    currentUser,
    setAuthModalOpen,
    cart,
    products,
    coupons,
    userAddresses,
    addAddress,
    placeOrderWithDynamicQr,
    activePaymentOrder,
    setActivePaymentOrder,
    submitCustomerPaymentReference,
    regenerateDynamicMmqr,
    setActiveView,
  } = useMarketplace();

  // Step 1: DETAILS -> Step 2: CONFIRM_BEFORE_MMQR -> Step 3: MMQR_PAYMENT (activePaymentOrder)
  const [checkoutStep, setCheckoutStep] = useState<'DETAILS' | 'CONFIRM_BEFORE_MMQR'>('DETAILS');

  const [selectedAddressId, setSelectedAddressId] = useState(userAddresses[0]?.id || '');
  const [showNewAddr, setShowNewAddr] = useState(userAddresses.length === 0);
  const [customerPhone, setCustomerPhone] = useState(
    currentUser?.phone || userAddresses[0]?.phone || ''
  );

  const [newRecipient, setNewRecipient] = useState(currentUser?.fullName || '');
  const [newPhone, setNewPhone] = useState(currentUser?.phone || '');
  const [newRegion, setNewRegion] = useState<DeliveryAddress['region']>('Yangon');
  const [newTownship, setNewTownship] = useState('');
  const [newStreet, setNewStreet] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MMQR');
  const [depositWallet, setDepositWallet] = useState<'MMQR' | 'KBZ_PAY' | 'WAVE_PAY'>('MMQR');

  const [secondsLeft, setSecondsLeft] = useState(180);
  const [txnRefInput, setTxnRefInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (userAddresses.length > 0 && !selectedAddressId) {
      setSelectedAddressId(userAddresses[0].id);
      if (!customerPhone) setCustomerPhone(userAddresses[0].phone);
      setShowNewAddr(false);
    }
  }, [userAddresses, selectedAddressId, customerPhone]);

  // Live countdown timer for Dynamic MMQR single-use code
  useEffect(() => {
    if (!activePaymentOrder || activePaymentOrder.payment.status === 'VERIFIED') return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((activePaymentOrder.payment.expiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activePaymentOrder]);

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h2 className="text-xl font-extrabold text-stone-900">{t.loginRequiredBanner}</h2>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="mt-4 rounded-2xl bg-stone-900 px-6 py-3 text-xs font-bold text-white"
        >
          {t.signIn}
        </button>
      </div>
    );
  }

  // ============================================================================
  // STEP 3: DYNAMIC MMQR PAYMENT SCREEN (Shown ONLY AFTER Customer Confirms Step 2)
  // ============================================================================
  if (activePaymentOrder) {
    const isVerified = activePaymentOrder.payment.status === 'VERIFIED';
    const isSubmitted = activePaymentOrder.payment.status === 'SUBMITTED_FOR_VERIFY';
    const isExpired = !isVerified && !isSubmitted && secondsLeft <= 0;
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');

    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        {/* Stepper Indicator */}
        <div className="mb-6 grid grid-cols-3 gap-2 text-center text-xs font-bold">
          <div className="rounded-xl bg-emerald-100 py-2 text-emerald-800">1. Delivery & Payment</div>
          <div className="rounded-xl bg-emerald-100 py-2 text-emerald-800">2. Confirmed Details</div>
          <div className="rounded-xl bg-stone-900 py-2 text-amber-300">3. Scan Dynamic MMQR</div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl">
          <div className="bg-stone-900 px-6 py-5 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-amber-400" />
                <span className="text-sm font-extrabold tracking-wide uppercase">
                  Dynamic MMQR • {activePaymentOrder.payment.provider}
                </span>
              </div>
              <span className="rounded-full bg-stone-800 px-3 py-1 font-mono text-xs text-amber-300">
                {activePaymentOrder.orderNumber}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-stone-300">{t.mmqrScanInstruction}</p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Confirmed Customer & Delivery Summary */}
            <div className="grid gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs sm:grid-cols-2">
              <div>
                <div className="font-bold text-stone-500 uppercase">Customer</div>
                <div className="mt-0.5 font-extrabold text-stone-900">{activePaymentOrder.customerName}</div>
                <div className="font-mono text-stone-600">{activePaymentOrder.customerPhone}</div>
              </div>
              <div>
                <div className="font-bold text-stone-500 uppercase">Deliver To</div>
                <div className="mt-0.5 font-bold text-stone-900">
                  {activePaymentOrder.address.township}, {activePaymentOrder.address.region}
                </div>
                <div className="text-stone-600">{activePaymentOrder.address.streetAddress}</div>
              </div>
            </div>

            {isVerified ? (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h2 className="text-2xl font-extrabold text-stone-900">
                  {lang === 'my' ? 'ငွေပေးချေမှု အတည်ပြုပြီးပါပြီ!' : 'Payment Verified!'}
                </h2>
                <p className="text-xs text-stone-600">
                  Reference: <code className="font-mono font-bold">{activePaymentOrder.payment.gatewayTxnId}</code> •
                  Paid: <strong>{formatMmk(activePaymentOrder.paidAmountMmk, lang)}</strong>
                </p>
                {activePaymentOrder.codRemainingMmk > 0 && (
                  <div className="rounded-2xl bg-amber-50 p-3 text-xs font-semibold text-amber-950">
                    COD Remaining Balance on Delivery: {formatMmk(activePaymentOrder.codRemainingMmk, lang)}
                  </div>
                )}
                <div className="flex justify-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePaymentOrder(null);
                      setActiveView('ACCOUNT');
                    }}
                    className="rounded-2xl bg-stone-900 px-6 py-3 text-xs font-bold text-white hover:bg-stone-800"
                  >
                    {lang === 'my' ? 'အော်ဒါ Tracking ကြည့်ရန်' : 'View My Orders'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePaymentOrder(null);
                      setActiveView('HOME');
                    }}
                    className="rounded-2xl border border-stone-300 px-5 py-3 text-xs font-bold text-stone-700"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Exact Locked Amount Banner */}
                <div className="rounded-2xl bg-stone-100 p-4 text-center">
                  <div className="text-xs font-bold text-stone-500 uppercase">
                    {activePaymentOrder.payment.purpose === 'COD_DEPOSIT'
                      ? lang === 'my'
                        ? 'COD စရန်ငွေ (ပမာဏအတိအကျ ထည့်သွင်းပြီး)'
                        : 'Mandatory COD Upfront Deposit (Exact Locked Amount)'
                      : lang === 'my'
                      ? 'ပေးချေရမည့် စုစုပေါင်းပမာဏ (အတိအကျပါဝင်ပြီး)'
                      : 'Exact Dynamic MMQR Amount Due'}
                  </div>
                  <div className="mt-1 text-3xl font-extrabold text-stone-900">
                    {formatMmk(activePaymentOrder.payment.amountMmk, lang)}
                  </div>
                  {activePaymentOrder.codRemainingMmk > 0 && (
                    <div className="mt-1 text-xs font-semibold text-amber-800">
                      Order Grand Total: {formatMmk(activePaymentOrder.grandTotalMmk, lang)} • Cash on Delivery Balance:{' '}
                      {formatMmk(activePaymentOrder.codRemainingMmk, lang)}
                    </div>
                  )}
                </div>

                {/* Scannable EMVCo Dynamic MMQR SVG */}
                <div className="flex flex-col items-center">
                  <div className="relative rounded-3xl border-2 border-stone-900 bg-white p-5 shadow-md">
                    <QRCodeSVG
                      value={activePaymentOrder.payment.mmqrPayload}
                      size={215}
                      level="M"
                      includeMargin={false}
                    />
                    {isExpired && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-white/95 p-4 text-center">
                        <span className="text-xs font-extrabold text-rose-600">Dynamic QR Expired</span>
                        <button
                          type="button"
                          onClick={() => regenerateDynamicMmqr(activePaymentOrder.id)}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Generate Fresh Dynamic QR
                        </button>
                      </div>
                    )}
                  </div>

                  {!isSubmitted && (
                    <div className="mt-3 flex items-center gap-2 text-xs font-bold text-stone-600">
                      <Clock className="h-4 w-4 text-amber-600" />
                      <span>
                        QR valid for{' '}
                        <span className="font-mono text-stone-900">
                          {mm}:{ss}
                        </span>
                      </span>
                    </div>
                  )}
                  <div className="mt-1 font-mono text-[11px] text-stone-400">
                    Merchant Ref: {activePaymentOrder.payment.transactionRef}
                  </div>
                </div>

                {/* Submit KBZPay / WavePay / MMQR Transaction ID for Verification */}
                {isSubmitted ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center space-y-2">
                    <div className="text-sm font-extrabold text-emerald-950">
                      {lang === 'my'
                        ? 'ငွေလွှဲအမှတ်စဉ် ပေးပို့ပြီးပါပြီ — စစ်ဆေးအတည်ပြုနေပါသည်'
                        : 'Payment Reference Submitted — Verification in Progress'}
                    </div>
                    <p className="text-xs text-emerald-800">
                      Transaction ID:{' '}
                      <code className="font-mono font-bold">
                        {activePaymentOrder.payment.customerSubmittedRef}
                      </code>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePaymentOrder(null);
                        setActiveView('ACCOUNT');
                      }}
                      className="mt-2 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white"
                    >
                      {lang === 'my' ? 'ကျွန်ုပ်၏ အော်ဒါစာရင်းသို့ သွားမည်' : 'Go to My Orders'}
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (txnRefInput.trim()) {
                        submitCustomerPaymentReference(activePaymentOrder.id, txnRefInput);
                        setTxnRefInput('');
                      }
                    }}
                    className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-2.5"
                  >
                    <label className="block text-xs font-extrabold text-stone-900">
                      {lang === 'my'
                        ? 'ငွေလွှဲပြီးပါက KBZPay / WavePay / ဘဏ် Transaction No. ထည့်သွင်းအတည်ပြုပါ'
                        : 'Completed scan? Enter your KBZPay / WavePay / Bank Transaction ID'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        minLength={4}
                        value={txnRefInput}
                        onChange={(e) => setTxnRefInput(e.target.value)}
                        placeholder="e.g. 01003948271625"
                        className="flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-extrabold text-amber-300 hover:bg-stone-800"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{lang === 'my' ? 'အတည်ပြုရန်ပို့မည်' : 'Confirm Payment'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Compute Cart Lines & Pricing
  const detailed = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      const variant = product?.variants.find((v) => v.id === ci.variantId);
      if (!product || !variant) return null;
      const unitPrice = product.salePriceMmk ?? product.basePriceMmk;
      return { ...ci, product, variant, unitPrice, lineTotal: unitPrice * ci.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (detailed.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-sm text-stone-500">Your shopping bag is empty.</p>
        <button
          type="button"
          onClick={() => setActiveView('DISCOVER')}
          className="mt-4 rounded-2xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white"
        >
          Browse Products
        </button>
      </div>
    );
  }

  const activeAddress = userAddresses.find((a) => a.id === selectedAddressId) || userAddresses[0];
  const effectiveRegion = activeAddress?.region || newRegion;
  const subtotal = detailed.reduce((sum, item) => sum + item.lineTotal, 0);

  const matchedCoupon = couponInput.trim()
    ? coupons.find((c) => c.active && c.code.toLowerCase() === couponInput.trim().toLowerCase())
    : undefined;
  let discount = 0;
  if (matchedCoupon && subtotal >= matchedCoupon.minOrderMmk) {
    const raw =
      matchedCoupon.discountType === 'PERCENTAGE'
        ? Math.round((subtotal * matchedCoupon.discountValue) / 100)
        : matchedCoupon.discountValue;
    discount = matchedCoupon.maxDiscountMmk ? Math.min(raw, matchedCoupon.maxDiscountMmk) : raw;
  }

  const shippingFee = calculateShippingFeeMmk(effectiveRegion, subtotal - discount);
  const grandTotal = Math.max(0, subtotal - discount + shippingFee);
  const codDeposit = calculateCodDepositMmk(grandTotal);
  const mmqrPayableNow = paymentMethod === 'COD' ? codDeposit : grandTotal;

  const handleProceedToReview = () => {
    setFormError(null);
    let targetAddr = activeAddress;

    if (showNewAddr || !targetAddr) {
      if (!newRecipient.trim() || !newPhone.trim() || !newTownship.trim() || !newStreet.trim()) {
        setFormError(
          lang === 'my'
            ? 'ပို့ဆောင်ရမည့် အမည်၊ ဖုန်းနံပါတ်၊ မြို့နယ် နှင့် လိပ်စာအပြည့်အစုံ ဖြည့်သွင်းပေးပါ။'
            : 'Please complete your recipient name, phone number, township, and street address.'
        );
        return;
      }
      targetAddr = addAddress({
        label: newRegion,
        recipientName: newRecipient.trim(),
        phone: newPhone.trim(),
        region: newRegion,
        township: newTownship.trim(),
        streetAddress: newStreet.trim(),
        isDefault: userAddresses.length === 0,
      });
      setSelectedAddressId(targetAddr.id);
      if (!customerPhone.trim()) setCustomerPhone(newPhone.trim());
      setShowNewAddr(false);
    }

    const finalPhone = customerPhone.trim() || targetAddr.phone;
    if (!finalPhone) {
      setFormError(
        lang === 'my' ? 'ဆက်သွယ်ရန် ဖုန်းနံပါတ် ထည့်သွင်းပေးပါ။' : 'Please enter your contact phone number.'
      );
      return;
    }
    setCustomerPhone(finalPhone);
    setCheckoutStep('CONFIRM_BEFORE_MMQR');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* 3-Step Visual Checkout Progress */}
      <div className="mb-8 max-w-3xl">
        <h1 className="text-2xl font-extrabold text-stone-900">{t.checkoutTitle}</h1>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-bold">
          <div
            className={`rounded-xl py-2.5 ${
              checkoutStep === 'DETAILS' ? 'bg-stone-900 text-amber-300' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            1. {lang === 'my' ? 'လိပ်စာ နှင့် ငွေချေစနစ်' : 'Address & Payment'}
          </div>
          <div
            className={`rounded-xl py-2.5 ${
              checkoutStep === 'CONFIRM_BEFORE_MMQR'
                ? 'bg-stone-900 text-amber-300'
                : 'bg-stone-200 text-stone-500'
            }`}
          >
            2. {lang === 'my' ? 'အချက်အလက် စစ်ဆေးအတည်ပြုရန်' : 'Confirm Details'}
          </div>
          <div className="rounded-xl bg-stone-200 py-2.5 text-stone-500">
            3. {lang === 'my' ? 'Dynamic MMQR ငွေပေးချေရန်' : 'Dynamic MMQR'}
          </div>
        </div>
      </div>

      {formError && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {formError}
        </div>
      )}

      {/* ========================================================================
          STEP 2: PRE-MMQR CUSTOMER, ADDRESS & PRICE CONFIRMATION SCREEN
         ======================================================================== */}
      {checkoutStep === 'CONFIRM_BEFORE_MMQR' && activeAddress ? (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="overflow-hidden rounded-3xl border-2 border-stone-900 bg-white shadow-lg">
            <div className="flex items-center gap-2.5 bg-stone-900 px-6 py-4 text-white">
              <ClipboardCheck className="h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-base font-extrabold">
                  {lang === 'my'
                    ? 'MMQR မထုတ်မီ သင့်အချက်အလက်နှင့် ကျသင့်ငွေကို စစ်ဆေးအတည်ပြုပါ'
                    : 'Confirm Your Customer, Address & Price Details Before Generating MMQR'}
                </h2>
                <p className="text-[11px] text-stone-300">
                  {lang === 'my'
                    ? 'အချက်အလက်များ မှန်ကန်ပါက အောက်ပါခလုတ်ကိုနှိပ်ပြီး ပမာဏအတိအကျပါ Dynamic MMQR ထုတ်ယူပါ။'
                    : 'Verify your contact details, delivery address, and exact MMK total below.'}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-6 text-xs">
              {/* 1. Customer Account & Phone Information */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-extrabold text-stone-900 uppercase">
                    <User className="h-4 w-4 text-amber-600" />
                    <span>{lang === 'my' ? 'ဝယ်ယူသူ အချက်အလက်' : 'Customer Information'}</span>
                  </div>
                  <div>
                    <span className="text-stone-500">Customer Name: </span>
                    <strong className="text-stone-900">{currentUser.fullName}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500">Phone Number: </span>
                    <strong className="font-mono text-stone-900">{customerPhone}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500">Account: </span>
                    <span className="text-stone-800">
                      {currentUser.email || currentUser.telegramUsername || currentUser.authProvider}
                    </span>
                  </div>
                </div>

                {/* 2. Delivery Address Information */}
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-extrabold text-stone-900 uppercase">
                    <MapPin className="h-4 w-4 text-amber-600" />
                    <span>{lang === 'my' ? 'ပို့ဆောင်ရမည့် လိပ်စာ' : 'Delivery Address'}</span>
                  </div>
                  <div>
                    <span className="text-stone-500">Recipient: </span>
                    <strong className="text-stone-900">{activeAddress.recipientName}</strong> (
                    <span className="font-mono">{activeAddress.phone}</span>)
                  </div>
                  <div>
                    <span className="text-stone-500">Township & Region: </span>
                    <strong className="text-stone-900">
                      {activeAddress.township}, {activeAddress.region}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500">Street Address: </span>
                    <span className="text-stone-800">{activeAddress.streetAddress}</span>
                  </div>
                </div>
              </div>

              {/* 3. Ordered Items Breakdown */}
              <div className="rounded-2xl border border-stone-200 p-4">
                <div className="mb-2 font-extrabold text-stone-900 uppercase">
                  {lang === 'my' ? 'မှာယူထားသော ပစ္စည်းစာရင်း' : 'Order Items'} ({detailed.length})
                </div>
                <div className="divide-y divide-stone-100">
                  {detailed.map((item) => (
                    <div key={item.variantId} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.product.images[0]}
                          alt={item.product.nameEn}
                          className="h-14 w-12 rounded-xl object-cover"
                        />
                        <div>
                          <div className="font-bold text-stone-900">
                            {lang === 'my' ? item.product.nameMy : item.product.nameEn}
                          </div>
                          <div className="text-stone-500">
                            Size: {item.variant.size} • Color: {item.variant.colorName} •{' '}
                            {formatMmk(item.unitPrice, lang)} × {item.quantity}
                          </div>
                        </div>
                      </div>
                      <span className="font-extrabold text-stone-900">
                        {formatMmk(item.lineTotal, lang)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Full Price & Payment Breakdown */}
              <div className="rounded-2xl bg-stone-900 p-5 text-white space-y-2.5">
                <div className="flex justify-between text-stone-300">
                  <span>Items Subtotal</span>
                  <span>{formatMmk(subtotal, lang)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Coupon Discount ({matchedCoupon?.code})</span>
                    <span>-{formatMmk(discount, lang)}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-300">
                  <span>Delivery Fee ({activeAddress.region})</span>
                  <span>{shippingFee === 0 ? 'FREE' : formatMmk(shippingFee, lang)}</span>
                </div>
                <div className="flex justify-between border-t border-stone-700 pt-2.5 text-base font-extrabold">
                  <span>Order Grand Total</span>
                  <span>{formatMmk(grandTotal, lang)}</span>
                </div>

                <div className="border-t border-stone-700 pt-2.5 flex items-center justify-between text-amber-300">
                  <div>
                    <div className="font-extrabold">
                      Selected Payment: {paymentMethod}
                      {paymentMethod === 'COD' ? ` (Deposit via ${depositWallet})` : ''}
                    </div>
                    {paymentMethod === 'COD' && (
                      <div className="text-[11px] text-stone-300">
                        Remaining Cash Payable on Delivery: {formatMmk(grandTotal - codDeposit, lang)}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-stone-400">Dynamic QR Amount Now</div>
                    <div className="text-xl font-extrabold text-amber-400">
                      {formatMmk(mmqrPayableNow, lang)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Policy Reminder */}
              <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-950">
                <strong>Policy:</strong> {t.cancelPolicyNote}
              </div>

              {/* Action Buttons: Edit vs Confirm & Generate Dynamic MMQR */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('DETAILS')}
                  className="inline-flex items-center gap-2 rounded-2xl border border-stone-300 px-5 py-3 text-xs font-bold text-stone-700 hover:bg-stone-100"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{lang === 'my' ? 'လိပ်စာ / အချက်အလက် ပြန်ပြင်မည်' : 'Edit Customer & Address Info'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    placeOrderWithDynamicQr({
                      address: activeAddress,
                      customerPhone,
                      paymentMethod,
                      depositWallet,
                      couponCode: couponInput,
                    })
                  }
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-stone-950 shadow-md transition hover:bg-amber-300 sm:flex-none"
                >
                  <QrCode className="h-4 w-4" />
                  <span>
                    {lang === 'my'
                      ? `အတည်ပြုပြီး ${formatMmk(mmqrPayableNow, lang)} MMQR ထုတ်မည်`
                      : `Confirm & Generate ${formatMmk(mmqrPayableNow, lang)} Dynamic MMQR`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================================
           STEP 1: ENTER CUSTOMER PHONE, DELIVERY ADDRESS & SELECT PAYMENT METHOD
           ======================================================================== */
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Customer Contact Card */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
                <Phone className="h-4 w-4 text-amber-600" />
                <span>1. Customer Account & Contact Phone</span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <label className="block font-bold text-stone-600">Customer Name</label>
                  <input
                    type="text"
                    disabled
                    value={currentUser.fullName}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-100 px-3 py-2.5 font-bold text-stone-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-600">Active Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="09-xxxxxxxxx"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
                  <MapPin className="h-4 w-4 text-amber-600" />
                  <span>2. Delivery Address</span>
                </div>
                {userAddresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowNewAddr(!showNewAddr)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {showNewAddr ? 'Select Saved Address' : 'Add New Address'}
                  </button>
                )}
              </div>

              {!showNewAddr && userAddresses.length > 0 && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {userAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        if (!customerPhone) setCustomerPhone(addr.phone);
                      }}
                      className={`rounded-2xl border p-4 text-left text-xs transition ${
                        selectedAddressId === addr.id
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <div className="font-bold">
                        {addr.label} — {addr.recipientName}
                      </div>
                      <div
                        className={`mt-1 ${
                          selectedAddressId === addr.id ? 'text-stone-300' : 'text-stone-500'
                        }`}
                      >
                        {addr.streetAddress}, {addr.township}, {addr.region}
                      </div>
                      <div className="mt-1 font-mono">{addr.phone}</div>
                    </button>
                  ))}
                </div>
              )}

              {(showNewAddr || userAddresses.length === 0) && (
                <div className="mt-4 grid gap-3 rounded-2xl bg-stone-50 p-4 sm:grid-cols-2 text-xs">
                  <input
                    required
                    value={newRecipient}
                    onChange={(e) => setNewRecipient(e.target.value)}
                    placeholder="Recipient Full Name *"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2.5"
                  />
                  <input
                    required
                    value={newPhone}
                    onChange={(e) => {
                      setNewPhone(e.target.value);
                      if (!customerPhone) setCustomerPhone(e.target.value);
                    }}
                    placeholder="Delivery Phone (09-xxxxxxxxx) *"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 font-mono"
                  />
                  <select
                    value={newRegion}
                    onChange={(e) => setNewRegion(e.target.value as DeliveryAddress['region'])}
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 font-semibold"
                  >
                    <option value="Yangon">Yangon (2,500 Ks)</option>
                    <option value="Mandalay">Mandalay (3,500 Ks)</option>
                    <option value="Naypyidaw">Naypyidaw (4,500 Ks)</option>
                    <option value="Bago">Bago (4,500 Ks)</option>
                    <option value="Shan State">Shan State (4,500 Ks)</option>
                    <option value="Other Regions">Other Regions (4,500 Ks)</option>
                  </select>
                  <input
                    required
                    value={newTownship}
                    onChange={(e) => setNewTownship(e.target.value)}
                    placeholder="Township (e.g. Sanchaung / Kamayut) *"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2.5"
                  />
                  <input
                    required
                    value={newStreet}
                    onChange={(e) => setNewStreet(e.target.value)}
                    placeholder="House No., Street, Ward & Floor *"
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 sm:col-span-2"
                  />
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
                <Wallet className="h-4 w-4 text-amber-600" />
                <span>3. Select Payment System</span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ['MMQR', 'MMQR Dynamic QR (Recommended)', 'Exact locked MMK amount • Works with all banking apps'],
                    ['KBZ_PAY', 'KBZPay', 'Pay exact amount via KBZPay Dynamic QR'],
                    ['WAVE_PAY', 'WavePay', 'Pay exact amount via WavePay QR'],
                    ['COD', 'Cash on Delivery (COD)', `Requires ${formatMmk(codDeposit, lang)} upfront deposit`],
                  ] as [PaymentMethod, string, string][]
                ).map(([method, title, subtitle]) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      paymentMethod === method
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{title}</div>
                    <div
                      className={`mt-1 text-[11px] ${
                        paymentMethod === method ? 'text-amber-300' : 'text-stone-500'
                      }`}
                    >
                      {subtitle}
                    </div>
                  </button>
                ))}
              </div>

              {paymentMethod === 'COD' && (
                <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div className="space-y-2">
                      <div className="font-bold">
                        {grandTotal < 100_000 ? t.codDepositNoticeUnder100k : t.codDepositNoticeOver100k}
                      </div>
                      <p className="text-[11px] text-amber-900">{t.cancelPolicyNote}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="font-bold">Pay Deposit Via:</span>
                        {(['MMQR', 'KBZ_PAY', 'WAVE_PAY'] as const).map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setDepositWallet(w)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              depositWallet === w ? 'bg-stone-900 text-amber-300' : 'bg-white text-stone-700'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="h-fit space-y-4 rounded-3xl border border-stone-200 bg-white p-6">
            <h3 className="text-base font-extrabold text-stone-900">Order Summary</h3>

            <div className="divide-y divide-stone-100 text-xs">
              {detailed.map((item) => (
                <div key={item.variantId} className="flex justify-between py-2.5">
                  <div>
                    <div className="font-bold text-stone-800">
                      {item.quantity}× {lang === 'my' ? item.product.nameMy : item.product.nameEn}
                    </div>
                    <div className="text-stone-400">
                      {item.variant.size} • {item.variant.colorName}
                    </div>
                  </div>
                  <span className="font-bold text-stone-900">{formatMmk(item.lineTotal, lang)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-stone-50 p-3">
              <label className="flex items-center gap-1 text-[11px] font-bold text-stone-600 uppercase">
                <Tag className="h-3 w-3" />
                Discount Coupon (Optional)
              </label>
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter promo code"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold uppercase"
              />
              {discount > 0 && (
                <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                  Coupon applied: -{formatMmk(discount, lang)}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-stone-200 pt-3 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span>{formatMmk(subtotal, lang)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatMmk(discount, lang)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Shipping ({effectiveRegion})</span>
                <span>{shippingFee === 0 ? 'FREE' : formatMmk(shippingFee, lang)}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-extrabold text-stone-900">
                <span>Grand Total</span>
                <span>{formatMmk(grandTotal, lang)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleProceedToReview}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-900 py-3.5 text-sm font-extrabold text-amber-300 shadow-md transition hover:bg-stone-800"
            >
              <span>
                {lang === 'my' ? 'အချက်အလက် စစ်ဆေးအတည်ပြုရန် →' : 'Review Order & Customer Info'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
