import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import MapModal from '../components/MapModal';
import './CheckoutPage.css';
import CheckoutSkeleton from '../components/CheckoutSkeleton';

function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, loading: cartLoading, clearCart } = useCart();

  const [deliveryMethod, setDeliveryMethod] = useState('delivery');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [address, setAddress] = useState('');
  const [apartment, setApartment] = useState('');
  const [idBakery, setIdBakery] = useState(null);
  const [selectedBakery, setSelectedBakery] = useState(null);
  const [comment, setComment] = useState('');

  const [isMapOpen, setMapOpen] = useState(false);

  const [bakeries, setBakeries] = useState([]);
  const [bakeriesLoading, setBakeriesLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (bakeries.length > 0) return;

    setBakeriesLoading(true);
    api
      .get('/bakeries')
      .then((res) => setBakeries(res))
      .catch((err) => setError(err.message))
      .finally(() => setBakeriesLoading(false));
  }, [deliveryMethod, bakeries.length]);

  function handleMapConfirm(payload) {
    setError(false);
    if (payload.bakeryId) {
      const bakery = bakeries.find((b) => b.bakeryId === payload.bakeryId);
      setSelectedBakery({
        id_bakery: payload.bakeryId,
        name: bakery?.name ?? 'Пекарня',
        address: payload.address,
      });
      setIdBakery(payload.bakeryId);
    } else {
      setAddress(payload.address);
      setApartment('');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        deliveryMethod: deliveryMethod,
        paymentMethod: paymentMethod,
      };

      if (comment.trim()) {
        payload.comment = comment.trim();
      }

      if (deliveryMethod === 'delivery') {
        if (!address.trim()) {
          setError('Выберите адрес доставки на карте.');
          return;
        }
        const apartmentTrimmed = apartment.trim();
        payload.address = apartmentTrimmed
          ? `${address.trim()}, ${apartmentTrimmed}`
          : address.trim();
      } else {
        if (!idBakery) {
          setError('Выберите пекарню для самовывоза.');
          return;
        }
        payload.bakeryId = idBakery;
      }
      console.log(payload);

      const res = await api.post('/orders', payload);
      const orderId = res.data.orderId;
      clearCart();
      if (paymentMethod === 'online') {
        const payRes = await api.post('/payments/create', { orderId: orderId });
        window.location.href = payRes.data.confirmation_url;
        return;
      }

      navigate(`/orders/${orderId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <>
        <title>Войдите в профиль — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="max-w-3xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold tracking-tight mb-6">
            Оформление заказа
          </h1>
          <p className="text-center text-text-muted py-10">
            Войдите, чтобы оформить заказ.{' '}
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

  if (cartLoading) {
    return (
      <>
        <title>Загрузка... — Булка</title>
        <meta name="robots" content="noindex" />
        <CheckoutSkeleton />
      </>
    );
  }

  if (cart.length === 0) {
    return (
      <>
        <title>Корзина пуста — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="max-w-3xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold tracking-tight mb-6">
            Оформление заказа
          </h1>
          <p className="text-center text-text-muted py-10">
            Корзина пуста.{' '}
            <Link
              to="/catalog"
              className="text-primary font-medium hover:underline"
            >
              Перейти в каталог
            </Link>
          </p>
        </div>
      </>
    );
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <>
      <title>Оформление заказа — Булка</title>
      <meta name="robots" content="noindex" />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-6">
          Оформление заказа
        </h1>

        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          {error && <p className="error-text">{error}</p>}

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-text mb-1">
              Способ получения
            </h2>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-[15px] py-2">
                <input
                  type="radio"
                  name="delivery"
                  value="delivery"
                  checked={deliveryMethod === 'delivery'}
                  onChange={(e) => setDeliveryMethod(e.target.value)}
                  className="accent-primary cursor-pointer"
                />
                <span>Доставка курьером</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[15px] py-2">
                <input
                  type="radio"
                  name="delivery"
                  value="pickup"
                  checked={deliveryMethod === 'pickup'}
                  onChange={(e) => setDeliveryMethod(e.target.value)}
                  className="accent-primary cursor-pointer"
                />
                <span>Самовывоз из пекарни</span>
              </label>
            </div>

            {deliveryMethod === 'delivery' ? (
              <div className="flex flex-col gap-2 mt-2">
                <span className="field-label">Адрес доставки</span>

                {address ? (
                  <>
                    <div className="flex items-center justify-between gap-3 p-3 border border-border rounded-lg bg-surface">
                      <div className="flex items-start gap-2.5 text-text text-sm leading-relaxed min-w-0">
                        <MapPin size={18} className="shrink-0 mt-0.5" />
                        <span className="wrap-break-word">{address}</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost shrink-0 px-3 py-1.5 text-[13px]"
                        onClick={() => setMapOpen(true)}
                      >
                        Изменить
                      </button>
                    </div>

                    <input
                      type="text"
                      className="input mt-2"
                      value={apartment}
                      onChange={(e) => setApartment(e.target.value)}
                      placeholder="Квартира / офис (необязательно)"
                    />
                  </>
                ) : (
                  <button
                    type="button"
                    className="flex items-center justify-center gap-2 w-full p-3 border border-dashed border-border rounded-lg bg-surface text-primary font-medium text-sm transition-colors hover:border-primary hover:bg-primary-light"
                    onClick={() => setMapOpen(true)}
                  >
                    <MapPin size={18} />
                    Выбрать адрес на карте
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-2 mt-2">
                <span className="field-label">Выберите пекарню</span>

                {bakeriesLoading ? (
                  <p className="text-sm text-text-muted">Загрузка пекарен...</p>
                ) : selectedBakery ? (
                  <div className="flex items-center justify-between gap-3 p-3 border border-border rounded-lg bg-surface">
                    <div className="flex items-start gap-2.5 text-text text-sm leading-relaxed min-w-0">
                      <MapPin size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <strong>{selectedBakery.name}</strong>
                        <div className="text-[13px] text-text-muted mt-0.5">
                          {selectedBakery.address}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost shrink-0 px-3 py-1.5 text-[13px]"
                      onClick={() => setMapOpen(true)}
                    >
                      Изменить
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="flex items-center justify-center gap-2 w-full p-3 border border-dashed border-border rounded-lg bg-surface text-primary font-medium text-sm transition-colors hover:border-primary hover:bg-primary-light"
                    onClick={() => setMapOpen(true)}
                  >
                    <MapPin size={18} />
                    Выбрать пекарню на карте
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-text mb-1">
              Способ оплаты
            </h2>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-[15px] py-2">
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="accent-primary cursor-pointer"
                />
                <span>Картой при получении</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[15px] py-2">
                <input
                  type="radio"
                  name="payment"
                  value="cash"
                  checked={paymentMethod === 'cash'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="accent-primary cursor-pointer"
                />
                <span>Наличными при получении</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[15px] py-2">
                <input
                  type="radio"
                  name="payment"
                  value="online"
                  checked={paymentMethod === 'online'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="accent-primary cursor-pointer"
                />
                <span>Онлайн (карта, СБП)</span>
              </label>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-text mb-1">
              Комментарий (опционально)
            </h2>
            <textarea
              className="textarea"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Позвоните за 10 минут до приезда"
              rows={3}
            />
          </section>

          <div className="flex items-baseline justify-between py-4 border-t border-border text-base text-text-muted">
            <span>Итого:</span>
            <span className="text-2xl font-bold text-primary">{total} ₽</span>
          </div>

          <button
            type="submit"
            className="btn btn-lg btn-primary w-full"
            disabled={submitting}
          >
            {submitting ? 'Оформляем...' : 'Оформить заказ'}
          </button>
        </form>

        <MapModal
          isOpen={isMapOpen}
          mode={deliveryMethod}
          bakeries={bakeries}
          initialAddress={deliveryMethod === 'delivery' ? address : ''}
          onClose={() => setMapOpen(false)}
          onConfirm={handleMapConfirm}
        />
      </div>
    </>
  );
}

export default CheckoutPage;
