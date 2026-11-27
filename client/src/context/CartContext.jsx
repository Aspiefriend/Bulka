import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebaseConfig';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();

  const [cart, setCart] = useState(() => {
    const saved = JSON.parse(localStorage.getItem('guest_cart') || '[]');
    return saved;
  });
  const [loading, setLoading] = useState(!!user);
  const [error, setError] = useState(null);
  const [pendingIds, setPendingIds] = useState(new Set());

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const guestCart = JSON.parse(localStorage.getItem('guest_cart') || '[]');

    if (!user) {
      setCart(guestCart);
      setLoading(false);
      return;
    }

    if (guestCart.length > 0) {
      const itemsToMerge = guestCart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }));

      api
        .post('/cart/merge', { items: itemsToMerge })
        .then(() => {
          localStorage.removeItem('guest_cart');
        })
        .catch((err) => {
          setError(
            `Не удалось синхронизировать корзину. Ошибка: ${err.message}`
          );
        });
    }

    setLoading(true);
    const cartRef = collection(db, 'users', user.uid, 'cart');
    const q = query(cartRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setCart(items);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError('Ошибка загрузки корзины');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  function startPending(id) {
    setPendingIds((prev) => new Set(prev).add(id));
  }

  function stopPending(id) {
    setPendingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  async function addToCart(productId, productData) {
    if (!user) {
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        let newCart;
        if (existing) {
          newCart = prev.map((item) =>
            item.productId === productId
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        } else {
          newCart = [
            ...prev,
            { productId, ...productData, quantity: 1, createdAt: new Date() },
          ];
        }
        localStorage.setItem('guest_cart', JSON.stringify(newCart));
        return newCart;
      });
      return;
    }

    startPending(productId);
    setError(null);
    try {
      await api.post('/cart', { productId });
    } catch (err) {
      setError(err.message);
    } finally {
      stopPending(productId);
    }
  }

  async function updateQuantity(productId, quantity) {
    if (!user) {
      setCart((prev) => {
        const newCart = prev.map((item) =>
          item.productId === productId ? { ...item, quantity } : item
        );
        localStorage.setItem('guest_cart', JSON.stringify(newCart));
        return newCart;
      });
      return;
    }

    startPending(productId);
    setError(null);
    try {
      await api.patch(`/cart/${productId}`, { quantity });
    } catch (err) {
      setError(err.message);
    } finally {
      stopPending(productId);
    }
  }

  async function removeFromCart(productId) {
    if (!user) {
      setCart((prev) => {
        const newCart = prev.filter((item) => item.productId !== productId);
        localStorage.setItem('guest_cart', JSON.stringify(newCart));
        return newCart;
      });
      return;
    }

    startPending(productId);
    setError(null);
    try {
      await api.delete(`/cart/${productId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      stopPending(productId);
    }
  }

  function clearCart() {
    setCart([]);
    if (!user) {
      localStorage.removeItem('guest_cart');
    }
  }

  function clearError() {
    setError(null);
  }

  const value = {
    cart,
    count,
    loading,
    error,
    pendingIds,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    clearError,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
