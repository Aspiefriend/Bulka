import { useEffect, useState } from 'react';
import ProductCard from '../components/ProductCard';
import { api } from '../api/client';
import './HomePage.css';
import CategoryCard from '../components/CategoryCard';
import Hero from '../components/Hero';
import ProductCardSkeleton from '../components/ProductCardSkeleton';

function HomePage() {
  const [hits, setHits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/products/hits'), api.get('/categories')])
      .then(([hits, categories]) => {
        setHits(hits);
        setCategories(categories);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (error) {
    return (
      <>
        <title>Ошибка — Булка</title>
        <meta name="robots" content="noindex" />
        <p className="text-center py-15 text-[#c0392b]">Ошибка: {error}</p>
      </>
    );
  }

  return (
    <>
      <title>Главная — Булка</title>

      <div className="flex flex-col gap-10">
        {/* Hero рендерится ВСЕГДА, сразу */}
        <Hero />

        <section>
          <h2 className="text-2xl font-semibold mb-5">Категории</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {loading
              ? [...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="min-h-30 bg-gray-200 animate-pulse rounded-lg border border-border"
                  />
                ))
              : categories.map((category) => (
                  <CategoryCard key={category.categoryId} category={category} />
                ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-5">Хиты</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {loading
              ? [...Array(4)].map((_, i) => <ProductCardSkeleton key={i} />)
              : hits.map((product) => (
                  <ProductCard key={product.productId} product={product} />
                ))}
          </div>
        </section>
      </div>
    </>
  );
}

export default HomePage;
