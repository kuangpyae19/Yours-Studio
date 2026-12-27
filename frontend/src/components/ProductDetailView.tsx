import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  GitCompareArrows,
  Heart,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMmk } from '../i18n/translations';
import { ProductCard } from './ProductCard';

export const ProductDetailView: React.FC = () => {
  const {
    lang,
    t,
    products,
    reviews,
    selectedProductSlug,
    setActiveView,
    addToCart,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
    addCustomerReview,
  } = useMarketplace();

  const product = products.find((p) => p.slug === selectedProductSlug) || products[0];
  const [selectedImage, setSelectedImage] = useState(product.images[0]);
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    setSelectedImage(product.images[0]);
    setSelectedVariantId(product.variants[0]?.id || '');
    setQty(1);
  }, [product.id]);

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const effectivePrice = product.salePriceMmk ?? product.basePriceMmk;
  const isWished = wishlist.some((w) => w.productId === product.id);
  const isCompared = compareIds.includes(product.id);

  const approvedReviews = reviews.filter(
    (r) => r.productId === product.id && r.moderationStatus === 'APPROVED'
  );
  const relatedProducts = products
    .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.brand === product.brand))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      <button
        type="button"
        onClick={() => setActiveView('DISCOVER')}
        className="inline-flex items-center gap-2 text-xs font-bold text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{lang === 'my' ? 'ပစ္စည်းများစာရင်းသို့ ပြန်သွားရန်' : 'Back to Collection'}</span>
      </button>

      {/* Main Product Section */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Multiple Product Images Gallery */}
        <div className="space-y-3">
          <div className="aspect-4/5 overflow-hidden rounded-3xl border border-stone-200 bg-stone-100">
            <img src={selectedImage} alt={product.nameEn} className="h-full w-full object-cover" />
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {product.images.map((img) => (
              <button
                key={img}
                type="button"
                onClick={() => setSelectedImage(img)}
                className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                  selectedImage === img ? 'border-stone-900' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt="Thumbnail" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Product Details & Variant Selection */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700 uppercase">
              <span>{product.brand}</span>
              <span>•</span>
              <span>YOURS STUDIO OFFICIAL</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold text-stone-900 sm:text-3xl">
              {lang === 'my' ? product.nameMy : product.nameEn}
            </h1>
            <div className="mt-2 flex items-center gap-3 text-xs text-stone-600">
              <span className="flex items-center gap-1 font-bold text-amber-600">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {product.ratingAvg} ({approvedReviews.length} verified reviews)
              </span>
              <span>•</span>
              <span>{product.soldCount} sold</span>
            </div>
          </div>

          {/* Price & Discount */}
          <div className="flex items-baseline gap-3 rounded-2xl bg-stone-100 p-4">
            <span className="text-2xl font-extrabold text-stone-900">{formatMmk(effectivePrice, lang)}</span>
            {product.salePriceMmk && (
              <>
                <span className="text-sm text-stone-400 line-through">
                  {formatMmk(product.basePriceMmk, lang)}
                </span>
                <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  SAVE {formatMmk(product.basePriceMmk - product.salePriceMmk, lang)}
                </span>
              </>
            )}
          </div>

          <p className="text-sm leading-relaxed text-stone-700">
            {lang === 'my' ? product.descriptionMy : product.descriptionEn}
          </p>

          {/* Available Sizes & Colors + Size Guide Trigger */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 uppercase">
                {lang === 'my' ? 'ဆိုဒ် နှင့် အရောင် ရွေးချယ်ရန်' : 'Select Size & Color Variant'}
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 underline"
              >
                <Ruler className="h-3.5 w-3.5" />
                <span>Size Guide</span>
              </button>
            </div>

            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {product.variants.map((v) => {
                const selected = v.id === activeVariant?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left text-xs transition ${
                      selected
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-white text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: v.colorHex }}
                        className="h-4 w-4 rounded-full border border-stone-300"
                      />
                      <div>
                        <div className="font-bold">
                          {v.size} — {v.colorName}
                        </div>
                        <div className={`text-[10px] ${selected ? 'text-stone-300' : 'text-stone-500'}`}>
                          SKU: {v.sku}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        v.stockQty === 0
                          ? 'bg-rose-100 text-rose-700'
                          : v.stockQty <= v.lowStockThreshold
                          ? 'bg-amber-400 text-stone-950'
                          : selected
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {v.stockQty > 0 ? `${v.stockQty} left` : 'Sold out'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Add to Bag + Wishlist/Compare */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-2xl border border-stone-300 bg-white">
              <button
                type="button"
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="px-3.5 py-2.5 text-sm font-bold"
              >
                -
              </button>
              <span className="px-3 text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty(Math.min(activeVariant?.stockQty || 1, qty + 1))}
                className="px-3.5 py-2.5 text-sm font-bold"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!activeVariant || activeVariant.stockQty <= 0}
              onClick={() => activeVariant && addToCart(product.id, activeVariant.id, qty)}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-stone-900 px-6 py-3.5 text-sm font-bold text-white hover:bg-stone-800 disabled:bg-stone-300"
            >
              <ShoppingBag className="h-4 w-4 text-amber-400" />
              <span>{activeVariant && activeVariant.stockQty > 0 ? t.addToCart : t.outOfStock}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`rounded-2xl border p-3.5 ${
                isWished ? 'border-rose-600 bg-rose-50 text-rose-600' : 'border-stone-300 text-stone-700'
              }`}
              title="Wishlist & Price Drop Alert"
            >
              <Heart className="h-5 w-5" fill={isWished ? 'currentColor' : 'none'} />
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              className={`rounded-2xl border p-3.5 ${
                isCompared ? 'border-stone-900 bg-stone-900 text-amber-400' : 'border-stone-300 text-stone-700'
              }`}
              title="Add to Comparison"
            >
              <GitCompareArrows className="h-5 w-5" />
            </button>
          </div>

          {/* Shipping Guarantee */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span>Shipping & Authenticity Guarantee</span>
            </div>
            <p className="mt-1">{lang === 'my' ? product.shippingGuaranteeMy : product.shippingGuaranteeEn}</p>
          </div>

          {/* Specs & Fabric Description */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <h3 className="text-xs font-bold tracking-wider text-stone-500 uppercase">
              Specifications & Craft Details
            </h3>
            <dl className="mt-2.5 divide-y divide-stone-100 text-xs">
              {Object.entries(product.specs).map(([k, v]) => (
                <div key={k} className="flex justify-between py-2">
                  <dt className="font-semibold text-stone-500">{k}</dt>
                  <dd className="font-bold text-stone-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Verified Customer Reviews & Rating */}
      <section className="grid gap-8 rounded-3xl border border-stone-200 bg-white p-6 lg:grid-cols-3">
        <div>
          <h2 className="text-lg font-extrabold text-stone-900">
            {lang === 'my' ? 'ဝယ်ယူသူများ၏ သုံးသပ်ချက်များ' : 'Verified Customer Reviews'}
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Authentic reviews from verified Yours Studio shoppers across Myanmar.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (reviewComment.trim()) {
                addCustomerReview(product.id, reviewRating, reviewComment);
                setReviewComment('');
              }
            }}
            className="mt-4 space-y-3 rounded-2xl bg-stone-50 p-4"
          >
            <div className="text-xs font-bold text-stone-800">Write a Review</div>
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
            >
              <option value={5}>★★★★★ (5/5 Excellent)</option>
              <option value={4}>★★★★☆ (4/5 Great)</option>
              <option value={3}>★★★☆☆ (3/5 Good)</option>
              <option value={2}>★★☆☆☆ (2/5 Fair)</option>
            </select>
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={lang === 'my' ? 'အသားအရည်အသွေးနှင့် ဆိုဒ်အတွေ့အကြုံ ရေးသားပါ...' : 'Share fit, fabric & delivery experience...'}
              className="w-full rounded-xl border border-stone-300 bg-white p-3 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-stone-900 py-2.5 text-xs font-bold text-white hover:bg-stone-800"
            >
              Submit Review
            </button>
          </form>
        </div>

        <div className="space-y-3 lg:col-span-2">
          {approvedReviews.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-400">No reviews yet — be the first to review!</div>
          ) : (
            approvedReviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-stone-100 bg-stone-50/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-900">{rev.customerName}</span>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-bold text-amber-500">{'★'.repeat(rev.rating)}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-stone-700">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl font-extrabold text-stone-900">
            {lang === 'my' ? 'ဆက်စပ် ပစ္စည်းများ' : 'Related Styles You May Like'}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Interactive Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-stone-900">
                Yours Studio — Myanmar & Asian Size Guide
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 font-bold text-stone-700">
                  <tr>
                    <th className="p-2.5">Size</th>
                    <th className="p-2.5">Chest / Width</th>
                    <th className="p-2.5">Waist / Depth</th>
                    <th className="p-2.5">Length / Height</th>
                    <th className="p-2.5">Fit Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {product.sizeGuide.map((row) => (
                    <tr key={row.size}>
                      <td className="p-2.5 font-bold text-stone-900">{row.size}</td>
                      <td className="p-2.5">{row.chestCm}</td>
                      <td className="p-2.5">{row.waistCm}</td>
                      <td className="p-2.5">{row.lengthCm}</td>
                      <td className="p-2.5 text-stone-500">{row.fitNote}</td>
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
