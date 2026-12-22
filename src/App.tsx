import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer, InfoModal } from './components/Footer';
import { MenuDrawer } from './components/MenuDrawer';
import { OutfitDetailModal } from './components/OutfitDetailModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SpotlightCanvas } from './components/SpotlightCanvas';
import { SubpageHeader } from './components/SubpageHeader';
import { CartProvider } from './context/CartContext';
import { CatalogProvider } from './context/CatalogContext';
import { BestSellersPage } from './pages/BestSellersPage';
import { CartPage } from './pages/CartPage';
import { CollectionPage } from './pages/CollectionPage';
import { HomePage } from './pages/HomePage';
import { NewArrivalsPage } from './pages/NewArrivalsPage';
import { OutfitPage } from './pages/OutfitPage';
import type { CollectionFilter, InfoModalKey, Outfit, Product, RoutePath } from './types';

const VALID_ROUTES: RoutePath[] = [
  '/',
  '/collection',
  '/collection/all',
  '/collection/jackets',
  '/collection/hoodies',
  '/collection/shirts',
  '/collection/bottoms',
  '/outfit',
  '/new-arrivals',
  '/best-sellers',
  '/cart',
];

function parseHashRoute(): RoutePath {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  if (VALID_ROUTES.includes(raw as RoutePath)) {
    return raw === '/collection' ? '/collection/all' : (raw as RoutePath);
  }
  return '/';
}

function getCollectionCategory(route: RoutePath): CollectionFilter {
  if (route === '/collection/jackets') return 'jackets';
  if (route === '/collection/hoodies') return 'hoodies';
  if (route === '/collection/shirts') return 'shirts';
  if (route === '/collection/bottoms') return 'bottoms';
  return 'all';
}

function StorefrontShell() {
  const [initialRoute] = useState<RoutePath>(parseHashRoute);
  const [route, setRoute] = useState<RoutePath>(initialRoute);
  const [playHeroIntro, setPlayHeroIntro] = useState(() => initialRoute === '/');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOutfit, setSelectedOutfit] = useState<Outfit | null>(null);
  const [infoKey, setInfoKey] = useState<InfoModalKey>(null);

  const handleHeroIntroComplete = useCallback(() => {
    setPlayHeroIntro(false);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const handleHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const handleBeforeUnload = () => {
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const navigate = useCallback((nextRoute: RoutePath) => {
    const target = nextRoute === '/collection' ? '/collection/all' : nextRoute;
    if (window.location.hash !== `#${target}`) {
      window.location.hash = `#${target}`;
    }
    setRoute(target);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleBack = useCallback(() => {
    if (route === '/cart') {
      navigate('/collection/all');
      return;
    }
    navigate('/');
  }, [route, navigate]);

  const isHome = route === '/';
  const isCollection = route.startsWith('/collection');

  return (
    <div className="min-h-screen relative bg-dark-surface text-dark-on-surface">
      <SpotlightCanvas mode={isHome ? 'reactive' : 'ambient'} />

      <div
        className={`min-h-screen flex flex-col relative z-10 overflow-x-hidden ${
          isHome ? 'w-full' : 'max-w-md md:max-w-3xl lg:max-w-6xl xl:max-w-7xl mx-auto'
        }`}
      >
        {!isHome && (
          <SubpageHeader
            onBack={handleBack}
            onNavigate={navigate}
            onOpenCart={() => navigate('/cart')}
            isCartPage={route === '/cart'}
          />
        )}

        <div key={route} className="novera-page-enter flex-1 flex flex-col">
          {isHome && (
            <HomePage
              onOpenMenu={() => setMenuOpen(true)}
              onOpenCart={() => navigate('/cart')}
              onNavigate={navigate}
              onSelectProduct={setSelectedProduct}
              playHeroIntro={playHeroIntro}
              onHeroIntroComplete={handleHeroIntroComplete}
            />
          )}

          {isCollection && (
            <CollectionPage
              activeCategory={getCollectionCategory(route)}
              onNavigate={navigate}
              onSelectProduct={setSelectedProduct}
            />
          )}

          {route === '/outfit' && <OutfitPage onSelectOutfit={setSelectedOutfit} />}

          {route === '/new-arrivals' && (
            <NewArrivalsPage onSelectProduct={setSelectedProduct} />
          )}

          {route === '/best-sellers' && (
            <BestSellersPage onSelectProduct={setSelectedProduct} />
          )}

          {route === '/cart' && <CartPage onNavigate={navigate} />}

          <Footer
            variant={isHome ? 'home' : 'compact'}
            currentRoute={route}
            onNavigate={navigate}
            onOpenInfo={setInfoKey}
          />
        </div>
      </div>

      <MenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={navigate}
        onSelectProduct={setSelectedProduct}
      />

      <ProductDetailModal
        key={selectedProduct ? `prod-${selectedProduct.docId || selectedProduct.id}` : 'prod-none'}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />

      <OutfitDetailModal
        key={selectedOutfit ? `outfit-${selectedOutfit.id}` : 'outfit-none'}
        outfit={selectedOutfit}
        onClose={() => setSelectedOutfit(null)}
      />

      <InfoModal infoKey={infoKey} onClose={() => setInfoKey(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CatalogProvider>
        <CartProvider>
          <StorefrontShell />
        </CartProvider>
      </CatalogProvider>
    </ErrorBoundary>
  );
}
