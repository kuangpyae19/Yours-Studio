import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCard } from './ProductCard';
import { formatMmk } from '../i18n/translations';

export const DiscoverView: React.FC = () => {
  const {
    lang,
    t,
    products,
    categories,
    searchQuery,
    setSearchQuery,
    selectedCategoryId,
    setSelectedCategoryId,
  } = useMarketplace();

  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [maxPriceMmk, setMaxPriceMmk] = useState<number>(200000);
  const [minPriceMmk, setMinPriceMmk] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'popularity' | 'newest' | 'price_asc' | 'price_desc'>('popularity');

  const brands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))),
    [products]
  );

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => p.active)
      .filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          p.nameEn.toLowerCase().includes(q) ||
          p.nameMy.includes(searchQuery) ||
          p.brand.toLowerCase().includes(q)
        );
      })
      .filter((p) => selectedCategoryId === 'ALL' || p.categoryId === selectedCategoryId)
      .filter((p) => selectedBrand === 'ALL' || p.brand === selectedBrand)
      .filter((p) => {
        const price = p.salePriceMmk ?? p.basePriceMmk;
        return price >= minPriceMmk && price <= maxPriceMmk;
      })
      .filter((p) => !inStockOnly || p.variants.some((v) => v.stockQty > 0))
      .sort((a, b) => {
        const priceA = a.salePriceMmk ?? a.basePriceMmk;
        const priceB = b.salePriceMmk ?? b.basePriceMmk;
        if (sortBy === 'price_asc') return priceA - priceB;
        if (sortBy === 'price_desc') return priceB - priceA;
        if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return b.soldCount - a.soldCount;
      });
  }, [products, searchQuery, selectedCategoryId, selectedBrand, minPriceMmk, maxPriceMmk, inStockOnly, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId('ALL');
    setSelectedBrand('ALL');
    setMinPriceMmk(0);
    setMaxPriceMmk(200000);
    setInStockOnly(false);
    setSortBy('popularity');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">
            {lang === 'my' ? 'ဖက်ရှင်ပစ္စည်းများ ရှာဖွေရန်' : 'Discover Myanmar Fashion'}
          </h1>
          <p className="text-xs text-stone-500">
            {filteredProducts.length} {lang === 'my' ? 'မျိုး တွေ့ရှိပါသည်' : 'styles available'}
          </p>
        </div>

        {/* Sort Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-stone-500">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-800"
          >
            <option value="popularity">{lang === 'my' ? 'ရေပန်းအစားဆုံး' : 'Most Popular'}</option>
            <option value="newest">{lang === 'my' ? 'အသစ်ရောက်ဆုံး' : 'Newest Arrivals'}</option>
            <option value="price_asc">{lang === 'my' ? 'စျေးနှုန်း အနည်းမှ အများ' : 'Price: Low to High'}</option>
            <option value="price_desc">{lang === 'my' ? 'စျေးနှုန်း အများမှ အနည်း' : 'Price: High to Low'}</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Filter Sidebar */}
        <aside className="space-y-5 rounded-3xl border border-stone-200 bg-white p-5 lg:col-span-1 h-fit">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters</span>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Keyword Search */}
          <div>
            <label className="block text-xs font-bold text-stone-600 uppercase">Search</label>
            <div className="relative mt-1.5">
              <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-stone-300 py-2 pr-3 pl-8 text-xs"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-xs font-bold text-stone-600 uppercase">Category</label>
            <div className="mt-2 space-y-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={`block w-full rounded-xl px-3 py-1.5 text-left text-xs font-semibold ${
                  selectedCategoryId === 'ALL' ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {lang === 'my' ? 'အမျိုးအစား အားလုံး' : 'All Categories'}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`block w-full rounded-xl px-3 py-1.5 text-left text-xs font-semibold ${
                    selectedCategoryId === cat.id ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {lang === 'my' ? cat.nameMy : cat.nameEn}
                </button>
              ))}
            </div>
          </div>

          {/* Brand Filter */}
          <div>
            <label className="block text-xs font-bold text-stone-600 uppercase">Brand</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold"
            >
              <option value="ALL">All Brands</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range Filter (MMK) */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span>PRICE RANGE</span>
              <span className="text-stone-900">{formatMmk(maxPriceMmk, lang)}</span>
            </div>
            <input
              type="range"
              min={20000}
              max={200000}
              step={5000}
              value={maxPriceMmk}
              onChange={(e) => setMaxPriceMmk(Number(e.target.value))}
              className="mt-2 w-full accent-stone-900"
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                step={5000}
                value={minPriceMmk}
                onChange={(e) => setMinPriceMmk(Number(e.target.value))}
                placeholder="Min MMK"
                className="rounded-lg border border-stone-300 px-2 py-1 text-xs"
              />
              <input
                type="number"
                min={10000}
                step={5000}
                value={maxPriceMmk}
                onChange={(e) => setMaxPriceMmk(Number(e.target.value))}
                placeholder="Max MMK"
                className="rounded-lg border border-stone-300 px-2 py-1 text-xs"
              />
            </div>
          </div>

          {/* Product Availability */}
          <label className="flex items-center justify-between rounded-2xl bg-stone-50 p-3 text-xs font-bold text-stone-800">
            <span>{lang === 'my' ? 'လက်ကျန်ရှိသော ပစ္စည်းသာပြရန်' : 'In-Stock Items Only'}</span>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-4 w-4 accent-stone-900"
            />
          </label>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center">
              <p className="text-sm font-semibold text-stone-600">
                {lang === 'my'
                  ? 'ရှာဖွေမှုနှင့် ကိုက်ညီသော ပစ္စည်းမတွေ့ရှိပါ။'
                  : 'No products matched your current filters.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
