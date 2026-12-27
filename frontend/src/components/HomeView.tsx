import React from 'react';
import { ArrowRight, QrCode, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCard } from './ProductCard';

export const HomeView: React.FC<{ onOpenAiStylist: () => void }> = ({ onOpenAiStylist }) => {
  const {
    lang,
    t,
    categories,
    products,
    recentlyViewedIds,
    setActiveView,
    setSelectedCategoryId,
  } = useMarketplace();

  const activeProducts = products.filter((p) => p.active);
  const featured = activeProducts.filter((p) => p.featured).slice(0, 4);
  const bestSellers = [...activeProducts].sort((a, b) => b.soldCount - a.soldCount).slice(0, 4);
  const newArrivals = activeProducts.filter((p) => p.newArrival).slice(0, 4);
  const aiRecommended = [...activeProducts]
    .sort((a, b) => b.ratingAvg * 20 + b.soldCount * 0.2 - (a.ratingAvg * 20 + a.soldCount * 0.2))
    .slice(0, 4);
  const recentlyViewed = recentlyViewedIds
    .map((id) => activeProducts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="space-y-12 pb-16">
      {/* Modern Hero & Promotional Banners */}
      <section className="mx-auto max-w-7xl px-4 pt-6">
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Primary Editorial Hero */}
          <div className="relative overflow-hidden rounded-3xl bg-stone-950 p-8 text-white lg:col-span-2 lg:p-12">
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=80"
              alt="Yours Studio Hero"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="relative z-10 max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3.5 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40">
                <Sparkles className="h-3.5 w-3.5" />
                {t.heroBadge}
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                {t.heroTitle}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-stone-200 sm:text-base">{t.heroSub}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveView('DISCOVER')}
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-stone-950 shadow-lg transition hover:bg-amber-300"
                >
                  <span>{t.shopNow}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenAiStylist}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <span>{t.askAiStylist}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Secondary Promo Banners */}
          <div className="flex flex-col gap-4">
            <div className="flex-1 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-100 p-6">
              <span className="rounded-full bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-amber-300 uppercase">
                PROMO CODE: MINGALABA10
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-stone-900">
                {lang === 'my' ? 'ပထမဆုံး အော်ဒါ ၁၀% လျှော့ဈေး' : '10% Welcome Discount'}
              </h3>
              <p className="mt-1 text-xs text-stone-700">
                {lang === 'my'
                  ? '၅၀,၀၀၀ ကျပ်အထက် ဝယ်ယူမှုတိုင်းတွင် MINGALABA10 ကုဒ်သုံးပြီး ၂၀,၀၀၀ ကျပ်အထိ လျှော့ဈေးရယူပါ။'
                  : 'Apply MINGALABA10 at checkout on orders above 50,000 MMK.'}
              </p>
            </div>

            <div className="flex-1 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-950 to-stone-900 p-6 text-white">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <QrCode className="h-4 w-4" />
                <span>CBM DYNAMIC MMQR + AUTO VERIFY</span>
              </div>
              <h3 className="mt-2 text-lg font-extrabold">
                {lang === 'my' ? 'ပမာဏအတိအကျပါ Dynamic QR' : 'Zero-Screenshot Instant MMQR'}
              </h3>
              <p className="mt-1 text-xs text-stone-300">
                {lang === 'my'
                  ? 'KBZPay, WavePay နှင့် ဘဏ် App အားလုံးဖြင့် Scan ဖတ်ပြီး စက္ကန့်ပိုင်းအတွင်း အလိုအလျောက် အတည်ပြုပေးပါသည်။'
                  : 'Single-use locked MMK QR verified automatically via signed gateway webhook.'}
              </p>
            </div>
          </div>
        </div>

        {/* Trust Pillars */}
        <div className="mt-5 grid gap-3 rounded-3xl border border-stone-200 bg-white p-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 px-2">
            <QrCode className="h-8 w-8 shrink-0 text-amber-600" />
            <div>
              <div className="text-xs font-bold text-stone-900">MMQR • KBZPay • WavePay • COD</div>
              <div className="text-[11px] text-stone-500">COD Deposit: 5,000 Ks (&lt;100k) / 10,000 Ks (100k+)</div>
            </div>
          </div>
          <div className="flex items-center gap-3 px-2">
            <Truck className="h-8 w-8 shrink-0 text-emerald-600" />
            <div>
              <div className="text-xs font-bold text-stone-900">
                {lang === 'my' ? '၁၂၀,၀၀၀ ကျပ်အထက် အခမဲ့ပို့ဆောင်မှု' : 'Free Nationwide Shipping 120,000+ MMK'}
              </div>
              <div className="text-[11px] text-stone-500">Yangon 1-2 Days • Mandalay & Regions 2-4 Days</div>
            </div>
          </div>
          <div className="flex items-center gap-3 px-2">
            <ShieldCheck className="h-8 w-8 shrink-0 text-sky-600" />
            <div>
              <div className="text-xs font-bold text-stone-900">100% Authentic Yours Studio Craft</div>
              <div className="text-[11px] text-stone-500">7-Day Size Exchange & Direct Atelier Quality</div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="flex flex-wrap gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategoryId(cat.id);
                setActiveView('DISCOVER');
              }}
              className="rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-800 shadow-2xs transition hover:border-stone-900 hover:bg-stone-900 hover:text-white"
            >
              {lang === 'my' ? cat.nameMy : cat.nameEn}
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-stone-900">{t.featuredProducts}</h2>
          <button
            type="button"
            onClick={() => setActiveView('DISCOVER')}
            className="text-xs font-bold text-amber-700 hover:underline"
          >
            View all →
          </button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-stone-900">{t.bestSellers}</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* AI Recommended Products */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-r from-stone-900 via-stone-900 to-stone-800 p-6 text-white sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                <Sparkles className="h-4 w-4" />
                YOURS AI PERSONALIZATION ENGINE
              </span>
              <h2 className="mt-1 text-xl font-extrabold">{t.aiRecommended}</h2>
            </div>
            <button
              type="button"
              onClick={onOpenAiStylist}
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-300"
            >
              {lang === 'my' ? 'AI နှင့် စတိုင်ရွေးမည်' : 'Ask AI Stylist'}
            </button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {aiRecommended.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4">
        <h2 className="mb-5 text-xl font-extrabold text-stone-900">{t.newArrivals}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Recently Viewed Products */}
      {recentlyViewed.length > 0 && (
        <section className="mx-auto max-w-7xl px-4">
          <h2 className="mb-5 text-xl font-extrabold text-stone-900">{t.recentlyViewed}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
