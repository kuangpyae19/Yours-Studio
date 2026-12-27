import React from 'react';
import { ShoppingBag, Star, Trash2 } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMmk } from '../i18n/translations';

export const CompareView: React.FC = () => {
  const { lang, products, compareIds, toggleCompare, openProduct, addToCart, setActiveView } =
    useMarketplace();

  const compared = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">
            {lang === 'my' ? 'ပစ္စည်းများ နှိုင်းယှဉ်ကြည့်ရှုရန်' : 'Side-by-Side Product Comparison'}
          </h1>
          <p className="text-xs text-stone-500">Compare fabric, price in MMK, seller rating, and live stock.</p>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('DISCOVER')}
          className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-bold text-stone-800 hover:bg-stone-100"
        >
          + Add More Items
        </button>
      </div>

      {compared.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center text-sm text-stone-500">
          Select the compare icon on any product card to compare up to 4 styles side by side.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-xs">
          <table className="w-full min-w-[680px] text-left text-xs">
            <tbody className="divide-y divide-stone-100">
              <tr>
                <th className="w-44 bg-stone-50 p-4 font-bold text-stone-600">Product</th>
                {compared.map((p) => (
                  <td key={p.id} className="p-4 align-top">
                    <img
                      src={p.images[0]}
                      alt={p.nameEn}
                      onClick={() => openProduct(p.slug)}
                      className="h-44 w-36 cursor-pointer rounded-2xl object-cover"
                    />
                    <div className="mt-2 font-bold text-stone-900">
                      {lang === 'my' ? p.nameMy : p.nameEn}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompare(p.id)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-stone-50 p-4 font-bold text-stone-600">Price (MMK)</th>
                {compared.map((p) => (
                  <td key={p.id} className="p-4 font-extrabold text-stone-900">
                    {formatMmk(p.salePriceMmk ?? p.basePriceMmk, lang)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-stone-50 p-4 font-bold text-stone-600">Collection / Brand</th>
                {compared.map((p) => (
                  <td key={p.id} className="p-4 text-stone-700">
                    <div className="font-bold">{p.brand}</div>
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-stone-50 p-4 font-bold text-stone-600">Rating & Sales</th>
                {compared.map((p) => (
                  <td key={p.id} className="p-4">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {p.ratingAvg}
                    </span>{' '}
                    <span className="text-stone-500">({p.soldCount} sold)</span>
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-stone-50 p-4 font-bold text-stone-600">Available Sizes</th>
                {compared.map((p) => (
                  <td key={p.id} className="p-4 font-semibold text-stone-800">
                    {Array.from(new Set(p.variants.map((v) => v.size))).join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-stone-50 p-4 font-bold text-stone-600">Material & Care</th>
                {compared.map((p) => (
                  <td key={p.id} className="p-4 text-stone-600">
                    {Object.entries(p.specs)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' • ')}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-stone-50 p-4 font-bold text-stone-600">Action</th>
                {compared.map((p) => {
                  const firstVar = p.variants.find((v) => v.stockQty > 0);
                  return (
                    <td key={p.id} className="p-4">
                      <button
                        type="button"
                        disabled={!firstVar}
                        onClick={() => firstVar && addToCart(p.id, firstVar.id, 1)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 font-bold text-white hover:bg-stone-800 disabled:bg-stone-300"
                      >
                        <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
                        <span>Add to Bag</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
