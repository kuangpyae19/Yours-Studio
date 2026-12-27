import React, { useState } from 'react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { CartDrawer, CheckoutView } from './components/CartDrawerAndCheckout';
import { HomeView } from './components/HomeView';
import { DiscoverView } from './components/DiscoverView';
import { ProductDetailView } from './components/ProductDetailView';
import { CompareView } from './components/CompareView';
import { CustomerAccountView } from './components/CustomerAccountView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AiStylistAssistant } from './components/AiStylistAssistant';
import { Footer } from './components/Footer';

const MarketplaceShell: React.FC = () => {
  const { activeView, toastMessage } = useMarketplace();
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-900">
      <Navbar />

      <main className="flex-1">
        {activeView === 'HOME' && <HomeView onOpenAiStylist={() => setAiOpen(true)} />}
        {activeView === 'DISCOVER' && <DiscoverView />}
        {activeView === 'PRODUCT_DETAIL' && <ProductDetailView />}
        {activeView === 'COMPARE' && <CompareView />}
        {activeView === 'CHECKOUT' && <CheckoutView />}
        {activeView === 'ACCOUNT' && <CustomerAccountView />}
        {activeView === 'ADMIN_DASHBOARD' && <AdminDashboardView />}
      </main>

      <Footer />

      {/* Overlays, Drawers & AI Shopping Assistant */}
      <AuthModal />
      <CartDrawer />
      <NotificationDrawer />
      <AiStylistAssistant open={aiOpen} setOpen={setAiOpen} />

      {/* Live Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-stone-900 px-5 py-3 text-xs font-bold text-amber-300 shadow-2xl ring-1 ring-white/15">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <MarketplaceProvider>
    <MarketplaceShell />
  </MarketplaceProvider>
);

export default App;
