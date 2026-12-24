import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { SettingsProvider } from './context/SettingsContext';
import { Layout } from './components/layout/Layout';
import { AdminLayout } from './components/admin/AdminLayout';

import { HomePage } from './pages/HomePage';
import { CollectionPage } from './pages/CollectionPage';
import { CollectionsIndexPage } from './pages/CollectionsIndexPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WishlistPage } from './pages/WishlistPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AccountPage } from './pages/AccountPage';
import { InfoPage } from './pages/InfoPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminCollectionsPage } from './pages/admin/AdminCollectionsPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

function Storefront({ children }) {
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SettingsProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <Routes>
                  {/* Customer Storefront Routes */}
                  <Route path="/" element={<Storefront><HomePage /></Storefront>} />
                  <Route path="/men" element={<Storefront><CollectionPage mode="men" /></Storefront>} />
                  <Route path="/women" element={<Storefront><CollectionPage mode="women" /></Storefront>} />
                  <Route path="/new-arrivals" element={<Storefront><CollectionPage mode="new-arrivals" /></Storefront>} />
                  <Route path="/collections" element={<Storefront><CollectionsIndexPage /></Storefront>} />
                  <Route path="/collections/:slug" element={<Storefront><CollectionPage mode="collection" /></Storefront>} />
                  <Route path="/search" element={<Storefront><CollectionPage mode="search" /></Storefront>} />
                  <Route path="/product/:slug" element={<Storefront><ProductDetailPage /></Storefront>} />
                  <Route path="/wishlist" element={<Storefront><WishlistPage /></Storefront>} />
                  <Route path="/cart" element={<Storefront><CartPage /></Storefront>} />
                  <Route path="/checkout" element={<Storefront><CheckoutPage /></Storefront>} />
                  <Route path="/order-confirmation/:orderNumber" element={<Storefront><OrderConfirmationPage /></Storefront>} />
                  <Route path="/login" element={<Storefront><LoginPage /></Storefront>} />
                  <Route path="/register" element={<Storefront><RegisterPage /></Storefront>} />
                  <Route path="/account" element={<Storefront><AccountPage /></Storefront>} />

                  {/* Informational Pages */}
                  <Route path="/about" element={<Storefront><InfoPage pageKey="about" /></Storefront>} />
                  <Route path="/contact" element={<Storefront><InfoPage pageKey="contact" /></Storefront>} />
                  <Route path="/faq" element={<Storefront><InfoPage pageKey="faq" /></Storefront>} />
                  <Route path="/shipping-policy" element={<Storefront><InfoPage pageKey="shipping" /></Storefront>} />
                  <Route path="/returns-policy" element={<Storefront><InfoPage pageKey="returns" /></Storefront>} />
                  <Route path="/privacy-policy" element={<Storefront><InfoPage pageKey="privacy" /></Storefront>} />
                  <Route path="/terms" element={<Storefront><InfoPage pageKey="terms" /></Storefront>} />

                  {/* Admin Login (Public) & Protected Admin Console */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminOverviewPage />} />
                    <Route path="products" element={<AdminProductsPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="inventory" element={<AdminInventoryPage />} />
                    <Route path="customers" element={<AdminCustomersPage />} />
                    <Route path="collections" element={<AdminCollectionsPage />} />
                    <Route path="content" element={<AdminContentPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>

                  <Route path="*" element={<Storefront><NotFoundPage /></Storefront>} />
                </Routes>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </SettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
