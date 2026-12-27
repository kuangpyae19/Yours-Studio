import React, { useState } from 'react';
import { KeyRound, Lock, Mail, Send, Settings, ShieldCheck, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    lang,
    t,
    storeConfig,
    updateStoreConfig,
    startRealGoogleLogin,
    startRealTelegramLogin,
    loginWithCredentials,
    registerWithEmail,
  } = useMarketplace();

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'OAUTH_SETUP'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<'GOOGLE' | 'TELEGRAM' | null>(null);

  const [googleIdInput, setGoogleIdInput] = useState(storeConfig.googleClientId);
  const [telegramIdInput, setTelegramIdInput] = useState(storeConfig.telegramBotId);

  if (!authModalOpen) return null;

  const handleGoogleClick = async () => {
    setError(null);
    if (!storeConfig.googleClientId.trim()) {
      setMode('OAUTH_SETUP');
      setError(
        'To enable real Google Login on your domain/localhost, paste your Google OAuth 2.0 Web Client ID below.'
      );
      return;
    }
    setLoadingProvider('GOOGLE');
    const res = await startRealGoogleLogin();
    setLoadingProvider(null);
    if (!res.ok && res.error) setError(res.error);
  };

  const handleTelegramClick = async () => {
    setError(null);
    if (!storeConfig.telegramBotId.trim()) {
      setMode('OAUTH_SETUP');
      setError(
        'To enable real Telegram Login, paste your numeric Telegram Bot ID from @BotFather below.'
      );
      return;
    }
    setLoadingProvider('TELEGRAM');
    const res = await startRealTelegramLogin();
    setLoadingProvider(null);
    if (!res.ok && res.error) setError(res.error);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginWithCredentials(identifier, password);
    if (!res.ok) setError(res.error || 'Login failed');
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = registerWithEmail(fullName, identifier, password, phone);
    if (!res.ok) setError(res.error || 'Registration failed');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-stone-200 max-h-[92vh] overflow-y-auto">
        <div className="bg-stone-900 px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold tracking-widest text-amber-400 uppercase">
                YOURS STUDIO • ACCOUNT
              </span>
              <h2 className="mt-1 text-xl font-bold">
                {mode === 'REGISTER'
                  ? lang === 'my'
                    ? 'အကောင့်အသစ် မှတ်ပုံတင်ရန်'
                    : 'Create Customer Account'
                  : mode === 'OAUTH_SETUP'
                  ? 'Connect Google & Telegram OAuth Keys'
                  : lang === 'my'
                  ? 'အကောင့်ဝင်ရန်'
                  : 'Sign In to Yours Studio'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="rounded-full p-1.5 text-stone-400 hover:bg-stone-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-2 text-xs text-stone-300">
            {lang === 'my'
              ? 'စျေးခြင်းထဲထည့်ရန်နှင့် အော်ဒါတင်ရန် အကောင့်ဝင်ရောက်ထားရန် လိုအပ်ပါသည်။'
              : 'Sign in as a Customer (Google, Telegram, or Email) or Staff Admin.'}
          </p>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {mode === 'OAUTH_SETUP' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateStoreConfig({
                  googleClientId: googleIdInput.trim(),
                  telegramBotId: telegramIdInput.trim(),
                });
                setError(null);
                setMode('LOGIN');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-bold text-stone-800">
                  Google OAuth 2.0 Web Client ID
                </label>
                <p className="text-[11px] text-stone-500">
                  From Google Cloud Console &rarr; Credentials (add{' '}
                  <code className="font-mono">http://localhost:5173</code> to Authorized JavaScript origins).
                </p>
                <input
                  type="text"
                  value={googleIdInput}
                  onChange={(e) => setGoogleIdInput(e.target.value)}
                  placeholder="1234567890-abc.apps.googleusercontent.com"
                  className="mt-1.5 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-800">
                  Telegram Bot ID (from @BotFather)
                </label>
                <p className="text-[11px] text-stone-500">
                  Numeric prefix before <code className="font-mono">:</code> in your bot token (configure your domain via{' '}
                  <code className="font-mono">/setdomain</code> in @BotFather).
                </p>
                <input
                  type="text"
                  value={telegramIdInput}
                  onChange={(e) => setTelegramIdInput(e.target.value)}
                  placeholder="e.g. 7123456789"
                  className="mt-1.5 w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-stone-900 py-2.5 font-bold text-amber-300 hover:bg-stone-800"
                >
                  Save OAuth Keys
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('LOGIN');
                  }}
                  className="rounded-xl border border-stone-300 px-4 py-2.5 font-bold text-stone-700"
                >
                  Back
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Real Google OAuth 2.0 & Telegram Login Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={loadingProvider !== null}
                  onClick={handleGoogleClick}
                  className="flex w-full items-center justify-center gap-3 rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-900 shadow-2xs transition hover:bg-stone-50 disabled:opacity-60"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"
                    />
                    <path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-4.01v3.14C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-4.01C.725 8.24.255 10.06.255 12s.47 3.76 1.27 5.38l4.01-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.565 0 3.515 2.7 1.525 6.62l4.01 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>
                    {loadingProvider === 'GOOGLE' ? 'Opening Google...' : t.continueGoogle}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loadingProvider !== null}
                  onClick={handleTelegramClick}
                  className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#24A1DE] px-4 py-3 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#1d8ec5] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {loadingProvider === 'TELEGRAM' ? 'Opening Telegram...' : t.continueTelegram}
                  </span>
                </button>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setGoogleIdInput(storeConfig.googleClientId);
                      setTelegramIdInput(storeConfig.telegramBotId);
                      setError(null);
                      setMode('OAUTH_SETUP');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-stone-900"
                  >
                    <Settings className="h-3 w-3" />
                    <span>Configure Google / Telegram OAuth Client IDs</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-stone-200" />
                <span className="text-[11px] font-semibold text-stone-400 uppercase">
                  {lang === 'my' ? 'သို့မဟုတ် Email / Admin အကောင့်' : 'Or Email / Admin Login'}
                </span>
                <div className="h-px flex-1 bg-stone-200" />
              </div>

              {mode === 'LOGIN' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700">
                      Email or Admin Username
                    </label>
                    <div className="relative mt-1">
                      <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="you@example.com or superadmin"
                        className="w-full rounded-xl border border-stone-300 py-2.5 pr-3.5 pl-9 text-sm focus:border-stone-900 focus:outline-hidden"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700">Password</label>
                    <div className="relative mt-1">
                      <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full rounded-xl border border-stone-300 py-2.5 pr-3.5 pl-9 text-sm focus:border-stone-900 focus:outline-hidden"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-3 text-sm font-bold text-white hover:bg-stone-800"
                  >
                    <Lock className="h-4 w-4 text-amber-400" />
                    <span>{lang === 'my' ? 'အကောင့်ဝင်မည်' : 'Sign In'}</span>
                  </button>
                  <div className="pt-1 text-center text-xs text-stone-600">
                    {lang === 'my' ? 'အကောင့်မရှိသေးပါသလား? ' : "Don't have an account? "}
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setMode('REGISTER');
                      }}
                      className="font-extrabold text-stone-900 underline"
                    >
                      {lang === 'my' ? 'အကောင့်အသစ် ဖွင့်ရန်' : 'Register with Email'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number (09-xxxxxxxxx)"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create Password (min 6 characters)"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-stone-900 py-3 text-sm font-bold text-white hover:bg-stone-800"
                  >
                    {lang === 'my' ? 'အကောင့်သစ် မှတ်ပုံတင်မည်' : 'Create Account'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('LOGIN');
                    }}
                    className="w-full text-center text-xs font-bold text-stone-600 underline"
                  >
                    {lang === 'my' ? 'အကောင့်ဝင်ရန် စာမျက်နှာသို့ ပြန်သွားမည်' : 'Already have an account? Sign In'}
                  </button>
                </form>
              )}
            </>
          )}

          <div className="rounded-2xl bg-stone-50 p-3 text-[11px] text-stone-500">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Secured with OAuth 2.0 / OpenID Connect identity verification and role-isolated account sessions.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
