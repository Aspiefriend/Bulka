import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebaseConfig';

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { user } = useAuth();

  const [favorites, setFavorites] = useState(() => {
    const saved = JSON.parse(localStorage.getItem('guest_favorites') || '[]');
    return saved;
  });

  const [loading, setLoading] = useState(!!user);
  const [error, setError] = useState(null);
  const [pendingIds, setPendingIds] = useState(new Set());

  useEffect(() => {
    const localFavs = JSON.parse(
      localStorage.getItem('guest_favorites') || '[]'
    );

    if (!user) {
      setFavorites(localFavs);
      setLoading(false);
      return;
    }

    setLoading(true);

    if (localFavs.length > 0) {
      const ids = localFavs.map((p) => p.productId);
      api
        .post('/favorites/merge', { productIds: ids })
        .then(() => {
          localStorage.removeItem('guest_favorites');
        })
        .catch((err) =>
          setError(`Не удалось синхронизировать избранное: ${err.message}`)
        );
    }

    const favRef = collection(db, 'users', user.uid, 'favorites');
    const favQuery = query(favRef, orderBy('addedAt', 'desc'));

    const unsubscribe = onSnapshot(
      favQuery,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setFavorites(items);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError('Ошибка загрузки избранного');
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

  function isFavorite(id_product) {
    return favorites.some((item) => item.productId === id_product);
  }

  async function toggleFavorite(product) {
    const id = product.productId;
    const alreadyInFavorites = isFavorite(id);
    startPending(id);

    if (!user) {
      let newFavs;
      if (alreadyInFavorites) {
        newFavs = favorites.filter((item) => item.productId !== id);
      } else {
        newFavs = [...favorites, { productId: id, ...product }];
      }
      setFavorites(newFavs);
      localStorage.setItem('guest_favorites', JSON.stringify(newFavs));
      stopPending(id);
      return;
    }

    setError(null);
    try {
      if (alreadyInFavorites) {
        await api.delete(`/favorites/${id}`);
      } else {
        await api.post(`/favorites/${id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      stopPending(id);
    }
  }

  function clearError() {
    setError(null);
  }

  const value = {
    favorites,
    loading,
    pendingIds,
    isFavorite,
    toggleFavorite,
    clearError,
    error,
  };

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  return useContext(FavoritesContext);
}
