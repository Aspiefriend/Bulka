import { Link } from 'react-router-dom';
import { useFavorites } from '../context/FavoritesContext';
import ProductCard from '../components/ProductCard';
import './FavoritesPage.css';
import ProductCardSkeleton from '../components/ProductCardSkeleton';

function FavoritesPage() {
  const { favorites, loading } = useFavorites();

  if (loading) {
    return (
      <>
        <title>Загрузка - Булка</title>
        <meta name="robots" content="noindex" />
        <div className="flex flex-col gap-6 min-h-[80vh]">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Избранное</h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 min-h-[112.5] ">
            {[...Array(5)].map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </>
    );
  }

  if (favorites.length === 0) {
    return (
      <>
        <title>Корзина - Булка</title>
        <div className="flex flex-col gap-6">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Избранное</h1>
          <p className="text-center py-10 text-text-muted">
            В избранном пока пусто.{' '}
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
      <title>Корзина - Булка</title>
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight mb-2 min-h-[80vh]">
          Избранное
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 min-h-[112.5]">
          {favorites.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      </div>
    </>
  );
}

export default FavoritesPage;
