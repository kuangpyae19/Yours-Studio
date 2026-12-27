import React, { useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMmk } from '../i18n/translations';
import { Product } from '../types/marketplace';

interface ChatMessage {
  id: string;
  sender: 'AI' | 'USER';
  text: string;
  suggestions?: Product[];
}

export const AiStylistAssistant: React.FC<{
  open: boolean;
  setOpen: (v: boolean) => void;
}> = ({ open, setOpen }) => {
  const { lang, products, openProduct } = useMarketplace();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'AI',
      text:
        lang === 'my'
          ? 'မင်္ဂလာပါ! Yours Studio AI ဖက်ရှင်အကြံပေး ဖြစ်ပါတယ်။ ပွဲတက်ဝတ်စုံ၊ ရုံးတက်ဖက်ရှင်၊ ဘတ်ဂျက် (ဥပမာ ၈၀,၀၀၀ ကျပ်အောက်) သို့မဟုတ် MMQR / COD စရန် စည်းကမ်းများကို မေးမြန်းနိုင်ပါတယ်။'
          : 'Mingalaba! I am your Yours Studio AI Stylist. Ask me for outfit ideas, gifts under 80,000 MMK, sizing advice, or how Dynamic MMQR & COD deposits work!',
      suggestions: products.slice(0, 2),
    },
  ]);

  const handleAsk = (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'USER', text: query };
    const q = query.toLowerCase();

    let replyText = '';
    let matched: Product[] = [];

    if (q.includes('cod') || q.includes('deposit') || q.includes('mmqr') || q.includes('စရန်') || q.includes('cancel')) {
      replyText =
        lang === 'my'
          ? 'MMQR Dynamic QR, KBZPay, WavePay တို့ဖြင့် ပမာဏအတိအကျပါ QR ကို Scan ဖတ်ပြီး အလိုအလျောက် အတည်ပြုနိုင်ပါသည်။ COD အတွက် ၁၀၀,၀၀၀ ကျပ်အောက် အော်ဒါတွင် စရန် ၅,၀၀၀ ကျပ် နှင့် ၁၀၀,၀၀၀ ကျပ်အထက်တွင် စရန် ၁၀,၀၀၀ ကျပ် ကြိုချေရပါမည်။ အော်ဒါပယ်ဖျက်ငွေပြန်အမ်းခြင်းကို Prepaid အော်ဒါများတွင်သာ ခွင့်ပြုပါသည်။'
          : 'Dynamic MMQR embeds the exact MMK amount and verifies automatically via webhook! For Cash on Delivery (COD), orders under 100,000 MMK require a 5,000 MMK deposit, and orders 100,000 MMK+ require a 10,000 MMK deposit. Full-refund cancellation applies to Prepaid orders before dispatch.';
    } else if (q.includes('80000') || q.includes('80,000') || q.includes('budget') || q.includes('သက်သာ')) {
      matched = products.filter((p) => (p.salePriceMmk ?? p.basePriceMmk) <= 80000).slice(0, 3);
      replyText =
        lang === 'my'
          ? '၈၀,၀၀၀ ကျပ်အောက် အရောင်းရဆုံး Yours Studio ဖက်ရှင်များကို ရွေးချယ်ပေးထားပါသည် -'
          : 'Here are our top-rated pieces under 80,000 MMK:';
    } else if (q.includes('wedding') || q.includes('traditional') || q.includes('ပွဲတက်') || q.includes('မြန်မာ')) {
      matched = products.filter((p) => p.categoryId === 'cat-trad' || p.categoryId === 'cat-bags').slice(0, 3);
      replyText =
        lang === 'my'
          ? 'ပွဲတက်နှင့် မြန်မာ့ရိုးရာခေတ်မီ စတိုင်အတွက် အမရပူရ ပိုးချည်စပ် ရင်စေ့ဝတ်စုံနှင့် ပုဂံသားရေအိတ်တွဲဖက်မှုကို အကြံပြုလိုပါတယ် -'
          : 'For weddings and formal Myanmar occasions, I recommend pairing our Amarapura Silk-Cotton Yinzi Set with Bagan full-grain leather craft:';
    } else {
      matched = products
        .filter(
          (p) =>
            p.nameEn.toLowerCase().includes(q) ||
            p.nameMy.includes(query) ||
            p.brand.toLowerCase().includes(q)
        )
        .slice(0, 3);
      if (matched.length === 0) matched = products.filter((p) => p.featured).slice(0, 3);
      replyText =
        lang === 'my'
          ? 'သင့်မေးမြန်းမှုနှင့် အလိုက်ဖက်ဆုံး ပစ္စည်းများကို AI မှ ရွေးချယ်ပေးထားပါသည် -'
          : 'Here are personalized styles curated from our live Myanmar ateliers:';
    }

    const aiMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'AI',
      text: replyText,
      suggestions: matched.length > 0 ? matched : undefined,
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
  };

  return (
    <>
      {/* Floating Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-stone-900 px-4 py-3 text-xs font-extrabold text-white shadow-2xl ring-2 ring-amber-400 transition hover:scale-105"
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>{lang === 'my' ? 'AI ဖက်ရှင်အကြံပေး' : 'AI Stylist'}</span>
        </button>
      )}

      {/* Assistant Panel */}
      {open && (
        <div className="fixed right-4 bottom-4 z-50 flex h-[520px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-stone-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-stone-950">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold">Yours AI Fashion Stylist</div>
                <div className="text-[10px] text-amber-300">Myanmar & English Shopping Assistant</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 text-stone-400 hover:bg-stone-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-stone-100 bg-stone-50 px-3 py-2">
            {[
              'ပွဲတက် မြန်မာဝတ်စုံ',
              'Under 80,000 MMK',
              'COD Deposit & MMQR Rule',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleAsk(chip)}
                className="shrink-0 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[10px] font-bold text-stone-700 hover:border-stone-900"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
            {messages.map((m) => (
              <div key={m.id} className={m.sender === 'USER' ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.sender === 'USER'
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-800'
                  }`}
                >
                  {m.text}
                </div>
                {m.suggestions && (
                  <div className="mt-2 space-y-1.5">
                    {m.suggestions.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          openProduct(p.slug);
                          setOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-2xl border border-stone-200 bg-white p-2 text-left hover:border-stone-900"
                      >
                        <img src={p.images[0]} alt={p.nameEn} className="h-12 w-10 rounded-xl object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[11px] font-bold text-stone-900">
                            {lang === 'my' ? p.nameMy : p.nameEn}
                          </div>
                          <div className="text-[11px] font-extrabold text-amber-700">
                            {formatMmk(p.salePriceMmk ?? p.basePriceMmk, lang)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex items-center gap-2 border-t border-stone-200 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === 'my' ? 'ဖက်ရှင်အကြံဉာဏ် မေးမြန်းပါ...' : 'Ask about styles, budget, COD...'}
              className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs focus:border-stone-900 focus:outline-hidden"
            />
            <button
              type="submit"
              className="rounded-xl bg-stone-900 p-2.5 text-amber-400 hover:bg-stone-800"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
