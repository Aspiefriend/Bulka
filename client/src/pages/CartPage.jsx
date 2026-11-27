import { Link } from 'react-router-dom';
import { Minus, Plus, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import './CartPage.css';
import CartSkeleton from '../components/CartSkeleton';

function CartPage() {
  const { cart, loading, pendingIds, updateQuantity, removeFromCart } =
    useCart();

  const totalSum = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function handleIncrease(id_product, quantity) {
    updateQuantity(id_product, quantity + 1);
  }

  function handleDecrease(id_product, quantity) {
    updateQuantity(id_product, quantity - 1);
  }

  function handleRemove(id_product) {
    removeFromCart(id_product);
  }

  if (loading) {
    return <CartSkeleton />;
  }

  if (cart.length === 0) {
    return (
      <>
        <title>Корзина пуста — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="flex flex-col gap-6">
          <h1 className="text-3xl font-bold tracking-tight">Корзина</h1>
          <p className="text-center py-10 text-text-muted">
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

  return (
    <>
      <title>Корзина — Булка</title>
      <meta name="robots" content="noindex" />
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight">Корзина</h1>

        <ul className="flex flex-col gap-3">
          {cart.map((item) => {
            const isPending = pendingIds.has(item.productId);
            const lineTotal = item.price * item.quantity;

            return (
              <li
                key={item.productId}
                className="grid grid-cols-[80px_1fr_auto] md:grid-cols-[80px_1fr_100px_140px_100px_40px] gap-4 md:gap-5 items-center p-4 bg-surface border border-border rounded-lg transition-shadow hover:shadow-sm"
              >
                <Link
                  to={`/product/${item.productId}`}
                  className="w-20 h-20 rounded-md overflow-hidden bg-surface flex items-center justify-center shrink-0"
                >
                  {item.icon ? (
                    <img
                      src={item.icon}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-linear-to-br from-primary-light to-bg" />
                  )}
                </Link>

                <Link
                  to={`/product/${item.productId}`}
                  className="text-base font-semibold text-text leading-tight transition-colors hover:text-primary col-span-2 md:col-span-1"
                >
                  {item.name}
                </Link>

                <span className="text-[15px] text-text hidden md:block">
                  {item.price} ₽
                </span>

                <div className="flex items-center gap-2 bg-primary rounded-lg p-1 w-fit">
                  <button
                    type="button"
                    className="w-8 h-8 flex items-center justify-center bg-transparent text-white rounded-md transition-colors hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed"
                    onClick={() =>
                      handleDecrease(item.productId, item.quantity)
                    }
                    disabled={isPending || item.quantity <= 1}
                    aria-label="Уменьшить количество"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="min-w-6 text-center text-white text-sm font-semibold leading-none">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="w-8 h-8 flex items-center justify-center bg-transparent text-white rounded-md transition-colors hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed"
                    onClick={() =>
                      handleIncrease(item.productId, item.quantity)
                    }
                    disabled={isPending}
                    aria-label="Увеличить количество"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <span className="text-base font-bold text-primary hidden md:block">
                  {lineTotal} ₽
                </span>

                <button
                  type="button"
                  className="w-8 h-8 flex items-center justify-center bg-transparent text-text-muted rounded-md transition-colors hover:bg-[#fdecea] hover:text-[#c0392b] disabled:opacity-40 disabled:cursor-not-allowed justify-self-end"
                  onClick={() => handleRemove(item.productId)}
                  disabled={isPending}
                  aria-label="Удалить товар"
                >
                  <X size={18} />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 p-5 md:p-6 bg-surface border border-border rounded-lg">
          <div className="flex items-baseline gap-3 text-lg text-text-muted">
            <span>Итого:</span>
            <span className="text-2xl font-bold text-primary">
              {totalSum} ₽
            </span>
          </div>
          <Link
            to="/checkout"
            className="btn btn-lg btn-primary w-full md:w-auto"
          >
            Оформить заказ
          </Link>
        </div>
      </div>
    </>
  );
}

export default CartPage;
