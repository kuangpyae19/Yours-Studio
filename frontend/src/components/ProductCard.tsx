import React from 'react';
import { GitCompareArrows, Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '../types/marketplace';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMmk } from '../i18n/translations';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { lang, t, openProduct, addToCart, wishlist, toggleWishlist, compareIds, toggleCompare } =
    useMarketplace();

  const totalStock = product.variants.reduce((sum, v) => sum + v.stockQty, 0);
  const firstInStockVariant = product.variants.find((v) => v.stockQty > 0) || product.variants[0];
  const effectivePrice = product.salePriceMmk ?? product.basePriceMmk;
  const discountPct = product.salePriceMmk
    ? Math.round(((product.basePriceMmk - product.salePriceMmk) / product.basePriceMmk) * 100)
    : 0;

  const isWished = wishlist.some((w) => w.productId === product.id);
  const isCompared = compareIds.includes(product.id);

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg">
      {/* Image */}
      <div className="relative aspect-4/5 overflow-hidden bg-stone-100">
        <img
          src={product.images[0]}
          alt={product.nameEn}
          onClick={() => openProduct(product.slug)}
          className="h-full w-full cursor-pointer object-cover transition duration-500 group-hover:scale-105"
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
              -{discountPct}%
            </span>
          )}
          {product.newArrival && (
            <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 uppercase">
              New
            </span>
          )}
          {totalStock > 0 && totalStock <= 5 && (
            <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-stone-950">
              {t.lowStock} ({totalStock})
            </span>
          )}
        </div>

        {/* Floating Actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            title="Wishlist & Price Alert"
            className={`rounded-full p-2 shadow-xs backdrop-blur-md transition ${
              isWished ? 'bg-rose-600 text-white' : 'bg-white/90 text-stone-700 hover:bg-white'
            }`}
          >
            <Heart className="h-4 w-4" fill={isWished ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            title="Compare Product"
            className={`rounded-full p-2 shadow-xs backdrop-blur-md transition ${
              isCompared ? 'bg-stone-900 text-amber-400' : 'bg-white/90 text-stone-700 hover:bg-white'
            }`}
          >
            <GitCompareArrows className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-[11px] font-semibold text-stone-500">
          <span>{product.brand}</span>
          <span className="flex items-center gap-0.5 text-amber-600">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {product.ratingAvg}
          </span>
        </div>

        <button
          type="button"
          onClick={() => openProduct(product.slug)}
          className="mt-1 line-clamp-2 text-left text-sm font-bold text-stone-900 hover:text-amber-700"
        >
          {lang === 'my' ? product.nameMy : product.nameEn}
        </button>

        {/* Color swatches */}
        <div className="mt-2 flex items-center gap-1.5">
          {Array.from(new Map(product.variants.map((v) => [v.colorName, v.colorHex])).entries()).map(
            ([cName, cHex]) => (
              <span
                key={cName}
                title={cName}
                style={{ backgroundColor: cHex }}
                className="h-3.5 w-3.5 rounded-full border border-stone-300"
              />
            )
          )}
          <span className="ml-1 text-[11px] text-stone-400">
            {Array.from(new Set(product.variants.map((v) => v.size))).join(' / ')}
          </span>
        </div>

        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-stone-900">{formatMmk(effectivePrice, lang)}</span>
            {product.salePriceMmk && (
              <span className="text-xs text-stone-400 line-through">
                {formatMmk(product.basePriceMmk, lang)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={totalStock <= 0}
            onClick={() => firstInStockVariant && addToCart(product.id, firstInStockVariant.id, 1)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-900 py-2.5 text-xs font-bold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
            <span>{totalStock > 0 ? t.addToCart : t.outOfStock}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
