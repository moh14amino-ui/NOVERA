import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SellerAuthGate } from './components/seller/SellerAuthGate';
import { CatalogProvider } from './context/CatalogContext';
import './index.css';
import { SellerDashboardPage } from './pages/SellerDashboardPage';

createRoot(document.getElementById('seller-root')!).render(
  <ErrorBoundary>
    <SellerAuthGate>
      {({ user, onSignOut }) => (
        <CatalogProvider>
          <SellerDashboardPage sellerEmail={user.email} onSignOut={onSignOut} />
        </CatalogProvider>
      )}
    </SellerAuthGate>
  </ErrorBoundary>,
);
