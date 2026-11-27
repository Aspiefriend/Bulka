import { useSearchParams } from 'react-router-dom';
import CategoryCard from '../components/CategoryCard';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';
import './CatalogPage.css';
import ProductCardSkeleton from '../components/ProductCardSkeleton';
import CategoryCardSkeleton from '../components/CategoryCardSkeleton';
function CatalogPage() {
  const [searchParams] = useSearchParams();
  const categoryid = searchParams.get('category');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res));
  }, []);

  useEffect(() => {
    const url = categoryid ? `/products?category=${categoryid}` : '/products';
    api
      .get(url)
      .then((res) => {
        setProducts(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [categoryid]);

  if (loading) {
    return (
      <div className="flex flex-col gap-10">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Каталог</h1>

        <section>
          <h2 className="text-2xl font-semibold mb-5">Категории</h2>
          <div className="flex flex-wrap gap-4 items-start mb-8">
            {[...Array(6)].map((_, i) => (
              <CategoryCardSkeleton key={i} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-5">Все товары</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(12)].map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <>
        <title>Ошибка — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="flex flex-col gap-10">
          <h1 className="text-3xl font-bold tracking-tight mb-6">Каталог</h1>
          <p className="text-center py-10 text-[#c0392b]">Ошибка: {error}</p>
        </div>
      </>
    );
  }

  const activeCategoryName = categories.find(
    (category) => category.categoryId === categoryid
  );

  return (
    <>
      <title>Каталог — Булка</title>
      <div className="flex flex-col gap-10">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Каталог</h1>

        <section>
          <h2 className="text-2xl font-semibold mb-5">Категории</h2>

          <div className="flex flex-wrap gap-4 items-start mb-8">
            <Link
              to="/catalog"
              className={`flex flex-col items-center justify-center gap-3 p-6 bg-surface border rounded-lg text-center transition-all min-h-30 hover:border-primary hover:-translate-y-0.5 hover:shadow-md ${
                !categoryid
                  ? 'border-primary bg-primary-light'
                  : 'border-border'
              }`}
            >
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
                  !categoryid
                    ? 'bg-primary text-white'
                    : 'bg-primary-light text-primary'
                }`}
              >
                <LayoutGrid size={28} strokeWidth={1.5} />
              </div>
              <h3 className="text-sm font-medium text-text m-0">Все</h3>
            </Link>
            {categories.map((category) => (
              <CategoryCard
                key={category.categoryId}
                category={category}
                isActive={category.categoryId === categoryid}
              />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-5">
            {activeCategoryName?.name || 'Все товары'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

export default CatalogPage;
