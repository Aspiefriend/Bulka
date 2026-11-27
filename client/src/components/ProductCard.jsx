import { Link } from 'react-router-dom';
import { Heart, Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import './ProductCard.css';

function ProductCard({ product }) {
  const {
    cart,
    loading: cartLoading,
    addToCart,
    updateQuantity,
    removeFromCart,
    pendingIds,
  } = useCart();

  const {
    isFavorite,
    toggleFavorite,
    pendingIds: favPendingIds,
  } = useFavorites();

  const isPending = pendingIds.has(product.productId);
  const isPendingFav = favPendingIds.has(product.productId);

  const favorite = isFavorite(product.productId);

  const cartItem = cart.find((item) => item.productId === product.productId);
  const quantity = cartItem ? cartItem.quantity : 0;

  function handleAdd() {
    addToCart(product.productId, product);
  }

  function handleIncrease() {
    updateQuantity(product.productId, quantity + 1);
  }

  function handleDecrease() {
    if (quantity <= 1) {
      removeFromCart(product.productId);
    } else {
      updateQuantity(product.productId, quantity - 1);
    }
  }

  return (
    <div className="flex flex-col bg-surface border border-border rounded-lg overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5">
      <div className="relative aspect-square bg-surface flex items-center justify-center overflow-hidden">
        <Link
          to={`/product/${product.productId}`}
          className="w-full h-full block"
        >
          {product.icon ? (
            <img
              src={product.icon}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-linear-to-br from-primary-light to-bg" />
          )}
        </Link>

        <button
          type="button"
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all z-10 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${
            favorite
              ? 'bg-white shadow-sm'
              : 'bg-black/40 backdrop-blur-sm hover:bg-black/60'
          }`}
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(product);
          }}
          disabled={isPendingFav}
          aria-label="Добавить в избранное"
        >
          <Heart
            size={20}
            fill={favorite ? '#c0392b' : 'none'}
            color={favorite ? '#c0392b' : '#fff'}
          />
        </button>
      </div>

      <Link
        to={`/product/${product.productId}`}
        className="flex-1 flex flex-col"
      >
        <div className="p-4 flex flex-col gap-2 flex-1">
          <h3 className="text-base font-semibold text-text leading-tight">
            {product.name}
          </h3>
          <p className="text-[13px] text-text-muted leading-snug line-clamp-2">
            {product.description}
          </p>
        </div>
      </Link>

      <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-3 border-t border-border">
        <span className="text-lg font-bold text-primary whitespace-nowrap">
          {product.price} ₽
        </span>

        {quantity === 0 ? (
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={handleAdd}
            disabled={cartLoading || isPending}
          >
            В корзину
          </button>
        ) : (
          <div className="flex items-center gap-2 bg-primary rounded-lg p-1 w-fit">
            <button
              type="button"
              className="w-7 h-7 flex items-center justify-center bg-transparent text-white rounded-md transition-colors hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleDecrease}
              disabled={cartLoading || isPending}
              aria-label="Уменьшить количество"
            >
              <Minus size={16} />
            </button>
            <span className="min-w-5 text-center text-white text-sm font-semibold leading-none">
              {quantity}
            </span>
            <button
              type="button"
              className="w-7 h-7 flex items-center justify-center bg-transparent text-white rounded-md transition-colors hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleIncrease}
              disabled={cartLoading || isPending}
              aria-label="Увеличить количество"
            >
              <Plus size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductCard;
