import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  doc,
  getDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

const API_BASE = '/api';

async function requestBackend(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let token = null;
  if (auth.currentUser) {
    token = await auth.currentUser.getIdToken();
  }
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  };
  const response = await fetch(url, config);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Ошибка запроса');
    error.code = data?.error?.code || 'INTERNAL';
    throw error;
  }
  return data;
}

async function smartGet(path) {
  const urlObj = new URL(path, 'http://localhost');
  const basePath = urlObj.pathname;
  const searchParams = urlObj.searchParams;

  const publicRoutes = {
    '/categories': async () => {
      const q = query(
        collection(db, 'categories'),
        orderBy('sort_order', 'asc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({ categoryId: d.id, ...d.data() }));
    },

    '/bakeries': async () => {
      const q = query(collection(db, 'bakeries'), orderBy('sort_order', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({ bakeryId: d.id, ...d.data() }));
    },

    '/products': async () => {
      const categoryId = searchParams.get('category');
      const constraints = [
        where('is_active', '==', true),
        orderBy('sort_order', 'asc'),
      ];
      if (categoryId)
        constraints.push(where('category.categoryId', '==', categoryId));

      const q = query(collection(db, 'products'), ...constraints);
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({ productId: d.id, ...d.data() }));
    },

    '/products/hits': async () => {
      const limitCount = Number(searchParams.get('limit')) || 4;
      const q = query(
        collection(db, 'products'),
        where('is_active', '==', true),
        orderBy('sales_count', 'desc'),
        limit(limitCount)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({ productId: d.id, ...d.data() }));
    },
  };

  try {
    if (publicRoutes[basePath]) {
      return await publicRoutes[basePath]();
    }

    if (basePath.startsWith('/products/')) {
      const id = basePath.split('/')[2];
      const docRef = doc(db, 'products', id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists())
        throw { code: 'NOT_FOUND', message: 'Товар не найден' };
      return { id: docSnap.id, ...docSnap.data() };
    }

    const privateRoutes = {
      '/orders': 'orders',
      '/notifications': 'notifications',
    };

    if (privateRoutes[basePath]) {
      const currentUser = auth.currentUser;
      if (!currentUser)
        throw { code: 'UNAUTHORIZED', message: 'Требуется авторизация' };

      const q = query(
        collection(db, privateRoutes[basePath]),
        where('user_id', '==', currentUser.uid)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (error) {
    if (error.code && error.message) {
      throw error;
    }

    console.error('Ошибка Firestore в api.get:', error);

    if (error.code === 'permission-denied') {
      throw {
        code: 'FORBIDDEN',
        message: 'У вас нет прав на чтение этих данных.',
      };
    }
    if (error.code === 'failed-precondition') {
      throw {
        code: 'INDEX_MISSING',
        message: 'Не хватает индекса для запроса. Обратитесь к администратору.',
      };
    }

    throw { code: 'INTERNAL', message: 'Ошибка при загрузке данных.' };
  }
}

export const api = {
  get: (path) => smartGet(path),
  post: (path, body) =>
    requestBackend(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: (path, body) =>
    requestBackend(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path) => requestBackend(path, { method: 'DELETE' }),
};
