import React, { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Heart,
  Lock,
  MapPin,
  MessageSquare,
  Shield,
  Truck,
  XCircle,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMmk } from '../i18n/translations';
import { DeliveryAddress, OrderStatus } from '../types/marketplace';

const TRACKING_STEPS: OrderStatus[] = [
  'AWAITING_PAYMENT',
  'PAYMENT_VERIFIED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
];

export const CustomerAccountView: React.FC = () => {
  const {
    lang,
    t,
    currentUser,
    setAuthModalOpen,
    updateUserProfile,
    userAddresses,
    addAddress,
    userOrders,
    setActivePaymentOrder,
    setActiveView,
    requestCancelOrder,
    wishlist,
    products,
    toggleWishlist,
    togglePriceAlert,
    openProduct,
    submitSupportMessage,
    tickets,
  } = useMarketplace();

  const [tab, setTab] = useState<'ORDERS' | 'WISHLIST' | 'ADDRESSES' | 'SUPPORT' | 'PROFILE'>('ORDERS');
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('Changed size / style preference');
  const [cancelFeedback, setCancelFeedback] = useState<string | null>(null);

  const [profileName, setProfileName] = useState(currentUser?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phone || '');
  const [profileEmail, setProfileEmail] = useState(currentUser?.email || '');

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(currentUser?.fullName || '');
  const [addrPhone, setAddrPhone] = useState(currentUser?.phone || '');
  const [addrRegion, setAddrRegion] = useState<DeliveryAddress['region']>('Yangon');
  const [addrTownship, setAddrTownship] = useState('');
  const [addrStreet, setAddrStreet] = useState('');

  const [supportType, setSupportType] = useState<'LIVE_CHAT' | 'COMPLAINT' | 'REFUND_REQUEST'>('LIVE_CHAT');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');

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

  const myTickets = tickets.filter((tk) => tk.customerId === currentUser.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {/* Account Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-stone-900 p-6 text-white">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-stone-950 uppercase">
              {currentUser.authProvider} ACCOUNT
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold">{currentUser.fullName}</h1>
          <p className="text-xs text-stone-300">
            {currentUser.email || currentUser.telegramUsername || 'No email linked yet'}{' '}
            {currentUser.phone ? `• ${currentUser.phone}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['ORDERS', 'WISHLIST', 'ADDRESSES', 'SUPPORT', 'PROFILE'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
                tab === k ? 'bg-amber-400 text-stone-950' : 'bg-stone-800 text-stone-300 hover:text-white'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {cancelFeedback && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">
          <span>{cancelFeedback}</span>
          <button type="button" onClick={() => setCancelFeedback(null)} className="font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: ORDER HISTORY, VISUAL TRACKING & STRICT NON-PROCESSING CANCEL RULE */}
      {tab === 'ORDERS' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 text-xs text-stone-600">
            <strong className="text-stone-900">Order Cancellation Rule:</strong> {t.cancelPolicyNote}
          </div>

          {userOrders.length === 0 ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center text-sm text-stone-400">
              {lang === 'my' ? 'သင့်တွင် မှာယူထားသော အော်ဒါ မရှိသေးပါ။' : 'You have not placed any orders yet.'}
            </div>
          ) : (
            userOrders.map((ord) => {
              const stepIdx = TRACKING_STEPS.indexOf(ord.status);
              const isCod = ord.paymentMethod === 'COD';
              // Customer CANNOT cancel once status reaches PROCESSING (or SHIPPED / OUT_FOR_DELIVERY / DELIVERED)
              const canCancelPrepaid =
                !isCod && (ord.status === 'AWAITING_PAYMENT' || ord.status === 'PAYMENT_VERIFIED');
              const isLockedInProcessingOrLater =
                ord.status === 'PROCESSING' ||
                ord.status === 'SHIPPED' ||
                ord.status === 'OUT_FOR_DELIVERY' ||
                ord.status === 'DELIVERED';

              return (
                <div
                  key={ord.id}
                  className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-stone-900">
                          {ord.orderNumber}
                        </span>
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-800">
                          {ord.paymentMethod}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          {ord.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-stone-500">
                        Placed {new Date(ord.createdAt).toLocaleString()} • {ord.address.recipientName} (
                        {ord.customerPhone}) • {ord.address.township}, {ord.address.region}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-base font-extrabold text-stone-900">
                        {formatMmk(ord.grandTotalMmk, lang)}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        Paid: {formatMmk(ord.paidAmountMmk, lang)}
                        {ord.codRemainingMmk > 0 &&
                          ` • COD Balance: ${formatMmk(ord.codRemainingMmk, lang)}`}
                      </div>
                    </div>
                  </div>

                  {!['CANCEL_REQUESTED', 'CANCELLED', 'REFUNDED'].includes(ord.status) && (
                    <div className="grid grid-cols-5 gap-2 pt-1">
                      {TRACKING_STEPS.map((st, idx) => {
                        const reached = stepIdx >= idx;
                        return (
                          <div key={st} className="text-center">
                            <div
                              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                                reached ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-400'
                              }`}
                            >
                              {reached ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                            </div>
                            <div className="mt-1 text-[10px] font-semibold text-stone-600">
                              {st.replace(/_/g, ' ')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {ord.trackingNumber && (
                    <div className="inline-flex items-center gap-2 rounded-xl bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700">
                      <Truck className="h-4 w-4 text-emerald-600" />
                      <span>Courier Tracking: {ord.trackingNumber}</span>
                    </div>
                  )}

                  <div className="divide-y divide-stone-100">
                    {ord.items.map((it) => (
                      <div key={it.variantId} className="flex items-center gap-3 py-2.5 text-xs">
                        <img src={it.image} alt={it.productNameEn} className="h-14 w-12 rounded-xl object-cover" />
                        <div className="flex-1">
                          <div className="font-bold text-stone-900">
                            {lang === 'my' ? it.productNameMy : it.productNameEn}
                          </div>
                          <div className="text-stone-500">
                            {it.size} • {it.colorName} • Qty {it.quantity}
                          </div>
                        </div>
                        <div className="font-bold text-stone-900">{formatMmk(it.lineTotalMmk, lang)}</div>
                      </div>
                    ))}
                  </div>

                  {/* Order Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                    {ord.payment.status === 'PENDING' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePaymentOrder(ord);
                          setActiveView('CHECKOUT');
                        }}
                        className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-stone-950"
                      >
                        Open Dynamic MMQR to Pay ({formatMmk(ord.payment.amountMmk, lang)})
                      </button>
                    ) : (
                      <span className="text-[11px] text-stone-400">
                        Payment Ref:{' '}
                        {ord.payment.gatewayTxnId ||
                          ord.payment.customerSubmittedRef ||
                          ord.payment.transactionRef}
                      </span>
                    )}

                    {canCancelPrepaid ? (
                      <button
                        type="button"
                        onClick={() => setCancelOrderId(ord.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Request Prepaid Order Cancellation</span>
                      </button>
                    ) : isLockedInProcessingOrLater ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500">
                        <Lock className="h-3.5 w-3.5" />
                        {lang === 'my'
                          ? 'Processing အဆင့်ရောက်ရှိနေပြီဖြစ်သဖြင့် ပယ်ဖျက်၍မရနိုင်ပါ'
                          : 'Order is in Processing / Fulfillment — cancellation locked'}
                      </span>
                    ) : isCod ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        COD Order ({formatMmk(ord.depositRequiredMmk, lang)} deposit non-refundable)
                      </span>
                    ) : null}
                  </div>

                  {cancelOrderId === ord.id && (
                    <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                      <div className="text-xs font-bold text-rose-950">
                        Submit Prepaid Order Cancel Request
                      </div>
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        className="w-full rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const res = requestCancelOrder(ord.id, cancelReason);
                            setCancelFeedback(res.message);
                            setCancelOrderId(null);
                          }}
                          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
                        >
                          Confirm Cancel Request
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelOrderId(null)}
                          className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold"
                        >
                          Keep Order
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: WISHLIST & PRICE ALERTS */}
      {tab === 'WISHLIST' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.length === 0 ? (
            <div className="col-span-full rounded-3xl border border-stone-200 bg-white p-12 text-center text-sm text-stone-400">
              No saved wishlist items yet.
            </div>
          ) : (
            wishlist.map((w) => {
              const prod = products.find((p) => p.id === w.productId);
              if (!prod) return null;
              const currentPrice = prod.salePriceMmk ?? prod.basePriceMmk;
              return (
                <div key={w.productId} className="space-y-3 rounded-3xl border border-stone-200 bg-white p-4">
                  <div className="flex gap-3">
                    <img
                      src={prod.images[0]}
                      alt={prod.nameEn}
                      onClick={() => openProduct(prod.slug)}
                      className="h-24 w-20 cursor-pointer rounded-2xl object-cover"
                    />
                    <div className="flex-1">
                      <div className="text-xs font-bold text-stone-900">
                        {lang === 'my' ? prod.nameMy : prod.nameEn}
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-stone-900">
                        {formatMmk(currentPrice, lang)}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        Saved at: {formatMmk(w.savedPriceMmk, lang)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-stone-100 pt-2.5 text-xs">
                    <label className="inline-flex items-center gap-1.5 font-semibold text-stone-700">
                      <input
                        type="checkbox"
                        checked={w.priceAlertEnabled}
                        onChange={() => togglePriceAlert(w.productId)}
                        className="accent-stone-900"
                      />
                      <BellRing className="h-3.5 w-3.5 text-amber-600" />
                      <span>Price Drop Alert</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(w.productId)}
                      className="inline-flex items-center gap-1 font-bold text-rose-600"
                    >
                      <Heart className="h-3.5 w-3.5 fill-current" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: MULTIPLE DELIVERY ADDRESSES */}
      {tab === 'ADDRESSES' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            {userAddresses.length === 0 ? (
              <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-400">
                No delivery addresses saved yet. Add your first address on the right.
              </div>
            ) : (
              userAddresses.map((a) => (
                <div key={a.id} className="rounded-3xl border border-stone-200 bg-white p-5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-stone-900">
                      <MapPin className="h-4 w-4 text-amber-600" />
                      {a.label} — {a.recipientName}
                    </span>
                    {a.isDefault && (
                      <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-stone-600">
                    {a.streetAddress}, {a.township}, {a.region}
                  </p>
                  <p className="mt-1 font-mono text-stone-500">{a.phone}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addAddress({
                label: addrLabel,
                recipientName: addrName,
                phone: addrPhone,
                region: addrRegion,
                township: addrTownship,
                streetAddress: addrStreet,
                isDefault: userAddresses.length === 0,
              });
              setAddrTownship('');
              setAddrStreet('');
            }}
            className="space-y-3 rounded-3xl border border-stone-200 bg-white p-6"
          >
            <h3 className="text-sm font-extrabold text-stone-900">Add New Delivery Address</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home / Office)"
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
              <input
                required
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder="Recipient Full Name"
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
              <input
                required
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="Phone (09-xxxxxxxxx)"
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
              <select
                value={addrRegion}
                onChange={(e) => setAddrRegion(e.target.value as DeliveryAddress['region'])}
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold"
              >
                <option value="Yangon">Yangon</option>
                <option value="Mandalay">Mandalay</option>
                <option value="Naypyidaw">Naypyidaw</option>
                <option value="Bago">Bago</option>
                <option value="Shan State">Shan State</option>
                <option value="Other Regions">Other Regions</option>
              </select>
              <input
                required
                value={addrTownship}
                onChange={(e) => setAddrTownship(e.target.value)}
                placeholder="Township"
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                required
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="Street Address & Floor"
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs sm:col-span-2"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-stone-900 py-2.5 text-xs font-bold text-white"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: CUSTOMER LIVE SUPPORT / COMPLAINTS */}
      {tab === 'SUPPORT' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (supportSubject.trim() && supportMsg.trim()) {
                submitSupportMessage(supportType, supportSubject, supportMsg);
                setSupportSubject('');
                setSupportMsg('');
              }
            }}
            className="space-y-3 rounded-3xl border border-stone-200 bg-white p-6 text-xs"
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
              <MessageSquare className="h-4 w-4 text-amber-600" />
              <span>Contact Yours Studio Support</span>
            </div>
            <select
              value={supportType}
              onChange={(e) => setSupportType(e.target.value as typeof supportType)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 font-semibold"
            >
              <option value="LIVE_CHAT">Live Inquiry / Size Exchange</option>
              <option value="COMPLAINT">Order Complaint</option>
              <option value="REFUND_REQUEST">Payment / Refund Question</option>
            </select>
            <input
              required
              value={supportSubject}
              onChange={(e) => setSupportSubject(e.target.value)}
              placeholder="Subject (e.g. Order YS-123456 inquiry)"
              className="w-full rounded-xl border border-stone-300 px-3 py-2"
            />
            <textarea
              required
              rows={4}
              value={supportMsg}
              onChange={(e) => setSupportMsg(e.target.value)}
              placeholder="Write your message..."
              className="w-full rounded-xl border border-stone-300 p-3"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-stone-900 py-2.5 font-bold text-white"
            >
              Send Message
            </button>
          </form>

          <div className="space-y-3">
            {myTickets.length === 0 ? (
              <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-400">
                No support conversations yet.
              </div>
            ) : (
              myTickets.map((tk) => (
                <div key={tk.id} className="rounded-3xl border border-stone-200 bg-white p-5 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">{tk.subject}</span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold">
                      {tk.status}
                    </span>
                  </div>
                  <p className="text-stone-600">{tk.message}</p>
                  {tk.adminReply && (
                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-950">
                      <strong>Yours Studio Reply:</strong> {tk.adminReply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: PROFILE MANAGEMENT */}
      {tab === 'PROFILE' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateUserProfile({
              fullName: profileName,
              phone: profilePhone,
              email: profileEmail,
            });
          }}
          className="max-w-xl space-y-4 rounded-3xl border border-stone-200 bg-white p-6 text-xs"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
            <Shield className="h-4 w-4 text-emerald-600" />
            <span>Profile & Contact Settings</span>
          </div>
          <div>
            <label className="block font-bold text-stone-700">Full Name</label>
            <input
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700">Phone Number</label>
            <input
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              placeholder="09-xxxxxxxxx"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700">Email Address</label>
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-stone-900 px-5 py-2.5 font-bold text-white"
          >
            Save Profile Changes
          </button>
        </form>
      )}
    </div>
  );
};
