import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { bagApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const LOCAL_WISHLIST_KEY = 'aavre_guest_wishlist';
const WishlistContext = createContext(null);

function readLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_WISHLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);

  const loadWishlist = useCallback(async () => {
    if (authLoading) return;
    if (isAuthenticated) {
      try {
        const data = await bagApi.getWishlist();
        setProducts(data.products || []);
      } catch {
        setProducts(readLocal());
      }
    } else {
      setProducts(readLocal());
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const isWishlisted = (productId) => products.some((p) => p._id === productId);

  const toggleWishlist = async (product) => {
    if (!product?._id) return;
    if (isAuthenticated) {
      try {
        const data = await bagApi.toggleWishlist(product._id);
        setProducts(data.products || []);
        showToast(data.added ? 'Saved to your wishlist.' : 'Removed from wishlist.');
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    const exists = products.some((p) => p._id === product._id);
    const next = exists ? products.filter((p) => p._id !== product._id) : [product, ...products];
    setProducts(next);
    localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(next));
    showToast(exists ? 'Removed from wishlist.' : 'Saved to your wishlist.');
  };

  return (
    <WishlistContext.Provider
      value={{
        products,
        count: products.length,
        isWishlisted,
        toggleWishlist,
        refreshWishlist: loadWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
