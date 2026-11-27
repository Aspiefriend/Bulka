import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import './OrderDetailPage.css';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CountdownTimer from '../components/CountdownTimer';
import OrderSkeleton from '../components/OrderSkeleton.jsx';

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

function OrderDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);

    const fetchOrder = async () => {
      try {
        const docRef = doc(db, 'orders', id);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
          throw { code: 'NOT_FOUND', message: 'Заказ не найден' };
        }

        const data = docSnap.data();

        if (data.userId !== user.uid) {
          throw { code: 'FORBIDDEN', message: 'Доступ запрещен' };
        }

        setOrder({ id: docSnap.id, ...data });
      } catch (err) {
        setLoadError({ message: err.message, code: err.code });
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id, user]);

  useEffect(() => {
    if (order && order.paymentStatus === 'pending') {
      const timer = setTimeout(async () => {
        try {
          await api.post(`/payments/sync/${order.id}`);

          const docSnap = await getDoc(doc(db, 'orders', id));
          if (docSnap.exists()) {
            setOrder({ id: docSnap.id, ...docSnap.data() });
          }
        } catch (err) {
          console.log('Синхронизация не удалась:', err.message);
        }
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [id, order?.paymentStatus]);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) setPaying(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  async function handlePay() {
    setPaying(true);
    setActionError(null);

    try {
      const res = await api.post('/payments/create', { orderId: order.id });

      if (res.data?.confirmation_url) {
        window.location.href = res.data.confirmation_url;
      } else {
        throw new Error('Не удалось получить ссылку на оплату');
      }
    } catch (err) {
      setActionError(err.message || 'Ошибка при создании платежа');
      setPaying(false);
    }
  }

  async function handleCancel() {
    setConfirmOpen(false);
    setCancelling(true);
    setActionError(null);

    try {
      await api.patch(`/orders/${order.id}/cancel`);
      navigate('/orders');
    } catch (err) {
      setActionError(err.message);
      setCancelling(false);
    }
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-4">Заказ</h1>
        <p className="text-text-muted">
          Войдите, чтобы увидеть заказ.{' '}
          <Link to="/login" className="text-primary hover:underline">
            Войти
          </Link>
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <>
        <title>Загрузка - Булка</title>
        <OrderSkeleton />
      </>
    );
  }

  if (loadError) {
    return (
      <>
        <title>Ошибка - Булка</title>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-4">Заказ</h1>
          {loadError.code === 'NOT_FOUND' ? (
            <p className="text-text-muted">Заказ не найден</p>
          ) : (
            <p className="text-[#c0392b]">Ошибка: {loadError.message}</p>
          )}
          <Link
            to="/orders"
            className="text-primary hover:underline mt-4 inline-block"
          >
            К заказам
          </Link>
        </div>
      </>
    );
  }

  const canCancel = ['new', 'accepted'].includes(order.status);
  const canPay =
    order.paymentStatus === 'pending' &&
    order.paymentDeadline &&
    new Date(order.paymentDeadline.toDate()) > new Date();

  return (
    <>
      <title>Страница заказа {order.id}</title>
      <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-text-muted text-sm w-fit transition-colors hover:text-primary"
        >
          ← К заказам
        </Link>

        <h1 className="text-3xl font-bold tracking-tight m-0">
          Заказ №{order.id.slice(-6).toUpperCase()}
        </h1>

        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-sm text-text-muted">
            {formatDate(order.createdAt)}
          </span>
          <span className={`status-badge status-badge--${order.status}`}>
            {STATUS_LABELS[order.status]}
          </span>
          {order.paymentStatus === 'pending' && order.paymentDeadline && (
            <CountdownTimer deadline={order.paymentDeadline.toDate()} />
          )}
        </div>

        <section className="card flex flex-col gap-2">
          <h2 className="text-base font-semibold m-0 mb-1">Способ получения</h2>
          <p className="text-[15px] leading-relaxed">
            {order.deliveryMethod === 'delivery'
              ? `Доставка: ${order.address}`
              : `Самовывоз: ${order.address || 'Пекарня'}`}
          </p>
        </section>

        <section className="card flex flex-col gap-2">
          <h2 className="text-base font-semibold m-0 mb-1">Способ оплаты</h2>
          <p className="text-[15px] leading-relaxed">
            {order.paymentMethod === 'online' && 'Онлайн'}
            {order.paymentMethod === 'card' && 'Картой при получении'}
            {order.paymentMethod === 'cash' && 'Наличными при получении'}
          </p>
        </section>

        {order.comment && (
          <section className="card flex flex-col gap-2">
            <h2 className="text-base font-semibold m-0 mb-1">Комментарий</h2>
            <p className="text-[15px] leading-relaxed">{order.comment}</p>
          </section>
        )}

        <section className="card flex flex-col gap-2">
          <h2 className="text-base font-semibold m-0 mb-1">Состав заказа</h2>
          <ul className="flex flex-col gap-1 m-0 p-0 list-none mt-2">
            {order.items.map((item, index) => (
              <li
                key={index}
                className="grid grid-cols-[1fr_auto_auto] gap-4 items-center py-2 text-sm border-b border-border last:border-none"
              >
                <span className="text-text">{item.name}</span>
                <span className="text-text-muted whitespace-nowrap">
                  {item.quantity} × {item.price} ₽
                </span>
                <span className="text-text font-semibold">
                  {item.quantity * item.price} ₽
                </span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between items-baseline pt-3 mt-2 border-t-2 border-border text-base text-text-muted">
            <span>Итого:</span>
            <span className="text-[22px] font-bold text-primary">
              {order.total} ₽
            </span>
          </div>
        </section>

        {actionError && <p className="error-text w-full">{actionError}</p>}

        <div className="flex flex-col gap-3 items-start">
          {canPay && (
            <button
              type="button"
              className="btn btn-md btn-primary w-full"
              onClick={handlePay}
              disabled={paying}
            >
              {paying ? 'Переход к оплате...' : 'Оплатить заказ'}
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              className="btn btn-md btn-danger w-full"
              onClick={() => setConfirmOpen(true)}
              disabled={cancelling || paying}
            >
              {cancelling ? 'Отменяем...' : 'Отменить заказ'}
            </button>
          )}
        </div>

        <ConfirmDialog
          open={confirmOpen}
          title="Отменить заказ?"
          message="Заказ будет отменён. Восстановить его нельзя."
          onConfirm={handleCancel}
          onCancel={() => setConfirmOpen(false)}
          loading={cancelling}
        />
      </div>
    </>
  );
}

export default OrderDetailPage;
