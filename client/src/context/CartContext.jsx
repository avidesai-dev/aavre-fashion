import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { bagApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const LOCAL_CART_KEY = 'aavre_guest_cart';
const CartContext = createContext(null);

function readLocalCart() {
  try {
    const raw = localStorage.getItem(LOCAL_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalCart(items) {
  try {
    localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadCart = useCallback(async () => {
    if (authLoading) return;
    if (isAuthenticated) {
      setLoading(true);
      try {
        const local = readLocalCart();
        if (local.length > 0) {
          const payload = local.map((i) => ({
            productId: i.product?._id || i.productId,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
          }));
          const synced = await bagApi.syncCart(payload);
          writeLocalCart([]);
          setItems(synced.items || []);
        } else {
          const data = await bagApi.getCart();
          setItems(data.items || []);
        }
      } catch {
        setItems(readLocalCart());
      } finally {
        setLoading(false);
      }
    } else {
      setItems(readLocalCart());
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addItem = async (product, size, color, quantity = 1) => {
    if (!size || !color) {
      showToast('Please select both size and colour.', 'error');
      return false;
    }

    if (isAuthenticated) {
      try {
        const data = await bagApi.addToCart({
          productId: product._id,
          size,
          color,
          quantity,
        });
        setItems(data.items || []);
        showToast(`${product.name} added to your bag.`);
        return true;
      } catch (err) {
        showToast(err.message, 'error');
        return false;
      }
    }

    const next = [...items];
    const idx = next.findIndex(
      (i) =>
        (i.product?._id || i.productId) === product._id &&
        i.size === size &&
        i.color.toLowerCase() === color.toLowerCase()
    );
    if (idx >= 0) {
      next[idx] = { ...next[idx], quantity: Math.min(20, next[idx].quantity + quantity) };
    } else {
      next.push({
        _id: `${product._id}-${size}-${color}`,
        productId: product._id,
        product: {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          originalPrice: product.originalPrice,
          images: product.images,
          sku: product.sku,
          stock: product.stock,
        },
        size,
        color,
        quantity,
      });
    }
    setItems(next);
    writeLocalCart(next);
    showToast(`${product.name} added to your bag.`);
    return true;
  };

  const updateQuantity = async (itemId, quantity) => {
    if (quantity < 1) return removeItem(itemId);
    if (isAuthenticated) {
      try {
        const data = await bagApi.updateCartItem(itemId, quantity);
        setItems(data.items || []);
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }
    const next = items.map((i) => (i._id === itemId ? { ...i, quantity: Math.min(20, quantity) } : i));
    setItems(next);
    writeLocalCart(next);
  };

  const removeItem = async (itemId) => {
    if (isAuthenticated) {
      try {
        const data = await bagApi.removeCartItem(itemId);
        setItems(data.items || []);
        showToast('Item removed from bag.');
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }
    const next = items.filter((i) => i._id !== itemId);
    setItems(next);
    writeLocalCart(next);
    showToast('Item removed from bag.');
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        await bagApi.clearCart();
      } catch {
        // ignore
      }
    }
    setItems([]);
    writeLocalCart([]);
  };

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
    const subtotal = items.reduce(
      (sum, i) => sum + Number(i.product?.price || 0) * Number(i.quantity || 0),
      0
    );
    return { itemCount, subtotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        itemCount: summary.itemCount,
        subtotal: summary.subtotal,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart: loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
