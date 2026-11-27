import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  where,
} from 'firebase/firestore';
import { db } from '../firebaseConfig';
import './OrdersPage.css';
import CountdownTimer from '../components/CountdownTimer';

const ACTIVE_STATUSES = ['new', 'accepted', 'cooking', 'delivering'];
const HISTORY_STATUSES = ['done', 'cancelled'];

const STATUS_LABELS = {
  new: 'Новый',
  accepted: 'Принят',
  cooking: 'Готовится',
  delivering: 'Доставляется',
  done: 'Выполнен',
  cancelled: 'Отменён',
};

function formatDate(dateValue) {
  if (!dateValue) return '';
  let date =
    typeof dateValue.toDate === 'function'
      ? dateValue.toDate()
      : new Date(dateValue);

  const months = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ];
  const year = date.getFullYear();
  const day = date.getDate();
  const month = months[date.getMonth()];
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

function OrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('active');

  const [lastVisible, setLastVisible] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchOrders = async (isFirstLoad = false) => {
    if (!user) return;
    if (loadingMore) return;

    if (isFirstLoad) {
      setLoading(true);
      setOrders([]);
    } else {
      setLoadingMore(true);
    }
    setError(null);

    try {
      const statusesToFetch =
        tab === 'active' ? ACTIVE_STATUSES : HISTORY_STATUSES;

      const constraints = [
        where('userId', '==', user.uid),
        where('status', 'in', statusesToFetch),
        orderBy('createdAt', 'desc'),
        limit(10),
      ];

      if (!isFirstLoad && lastVisible) {
        constraints.push(startAfter(lastVisible));
      }

      const q = query(collection(db, 'orders'), ...constraints);
      const snapshot = await getDocs(q);

      const newOrders = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      if (isFirstLoad) {
        setOrders(newOrders);
      } else {
        setOrders((prev) => [...prev, ...newOrders]);
      }

      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === 10);
    } catch (err) {
      console.error('Ошибка загрузки заказов:', err);
      setError(err.message || 'Не удалось загрузить заказы');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setLastVisible(null);
    setHasMore(false);
    fetchOrders(true);
  }, [user, tab]);

  if (!user) {
    return (
      <>
        <title>Мои заказы — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="max-w-3xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold tracking-tight mb-6">Мои заказы</h1>
          <p className="text-center text-text-muted py-10">
            Войдите, чтобы увидеть заказы.{' '}
            <Link
              to="/login"
              className="text-primary font-medium hover:underline"
            >
              Войти
            </Link>
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <title>Мои заказы — Булка</title>
      <meta name="robots" content="noindex" />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Мои заказы</h1>

        <div className="flex gap-2 border-b border-border mb-6">
          <button
            type="button"
            className={`px-4 py-3 text-[15px] font-medium border-b-2 -mb-px transition-colors ${tab === 'active' ? 'text-primary border-primary' : 'text-text-muted border-transparent hover:text-text'}`}
            onClick={() => setTab('active')}
          >
            Активные
          </button>
          <button
            type="button"
            className={`px-4 py-3 text-[15px] font-medium border-b-2 -mb-px transition-colors ${tab === 'history' ? 'text-primary border-primary' : 'text-text-muted border-transparent hover:text-text'}`}
            onClick={() => setTab('history')}
          >
            История
          </button>
        </div>

        {loading ? (
          <p className="text-center text-text-muted py-10">Загрузка...</p>
        ) : error ? (
          <div className="text-center py-10">
            <p className="text-[#c0392b] mb-4">{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <p className="text-center text-text-muted py-10 text-[15px]">
            {tab === 'active'
              ? 'Активных заказов нет'
              : 'История заказов пуста'}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li
                key={order.id}
                className="card card-hover cursor-pointer"
                onClick={() => navigate(`/orders/${order.id}`)}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-base font-semibold text-text">
                    Заказ №{order.id.slice(-6).toUpperCase()}
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className={`status-badge status-badge--${order.status}`}
                    >
                      {STATUS_LABELS[order.status]}
                    </span>

                    {order.paymentStatus === 'pending' &&
                      order.paymentDeadline && (
                        <CountdownTimer deadline={order.paymentDeadline} />
                      )}
                  </div>
                </div>
                <div className="flex justify-between items-baseline text-sm text-text-muted">
                  <span>{formatDate(order.createdAt)}</span>

                  <span>{order.items?.length || 0} тов.</span>

                  <span className="text-base font-bold text-primary">
                    {order.total} ₽
                  </span>
                </div>
              </li>
            ))}

            {hasMore && (
              <button
                type="button"
                className="btn btn-outline block mx-auto mt-4 w-full max-w-xs"
                onClick={() => fetchOrders(false)}
                disabled={loadingMore}
              >
                {loadingMore ? 'Загрузка...' : 'Показать еще'}
              </button>
            )}
          </ul>
        )}
      </div>
    </>
  );
}

export default OrdersPage;
