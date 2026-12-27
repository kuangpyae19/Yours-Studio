import React from 'react';
import { QrCode, ShieldCheck, Smartphone } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export const Footer: React.FC = () => {
  const { lang, setActiveView } = useMarketplace();

  return (
    <footer className="mt-16 border-t border-stone-200 bg-stone-950 text-stone-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 font-extrabold text-stone-950">
              YS
            </div>
            <span className="text-base font-extrabold text-white">YOURS STUDIO</span>
          </div>
          <p className="leading-relaxed text-stone-400">
            {lang === 'my'
              ? 'မြန်မာနိုင်ငံအတွက် ခေတ်မီ Yours Studio ဖက်ရှင်စတိုး။ MMQR Dynamic QR, KBZPay, WavePay နှင့် AI ဖက်ရှင်အကြံပေးစနစ် ပါဝင်သည်။'
              : 'Official Yours Studio Myanmar fashion store with Dynamic MMQR payments and AI styling.'}
          </p>
        </div>

        <div className="space-y-2">
          <div className="font-bold text-white uppercase">Marketplace</div>
          <button type="button" onClick={() => setActiveView('HOME')} className="block hover:text-amber-300">
            Homepage
          </button>
          <button type="button" onClick={() => setActiveView('DISCOVER')} className="block hover:text-amber-300">
            Product Discovery
          </button>
          <button type="button" onClick={() => setActiveView('COMPARE')} className="block hover:text-amber-300">
            Product Comparison
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-white uppercase">
            <QrCode className="h-3.5 w-3.5 text-amber-400" />
            <span>Myanmar Payments (MMK)</span>
          </div>
          <p className="text-stone-400">CBM Dynamic MMQR • KBZPay • WavePay</p>
          <p className="text-stone-400">
            COD Deposit: 5,000 MMK (&lt;100,000 MMK) • 10,000 MMK (100,000+ MMK)
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-white uppercase">
            <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
            <span>PWA & Security</span>
          </div>
          <p className="text-stone-400">
            HTTPS Web Push (Android & iOS 16.4+ Home Screen PWA) • Google OAuth 2.0 + Telegram OIDC
          </p>
          <div className="inline-flex items-center gap-1 text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Spring Security + JWT + PostgreSQL</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
