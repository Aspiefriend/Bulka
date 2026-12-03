import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Minus,
  Plus,
  Star,
  Heart,
  User,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { db } from '../firebaseConfig';
import './ProductPage.css';

import {
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  where,
} from 'firebase/firestore';

function formatDate(dateValue) {
  if (!dateValue) return '';

  let date;
  if (typeof dateValue.toDate === 'function') {
    date = dateValue.toDate();
  } else {
    date = new Date(dateValue);
  }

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
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function ProductPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [reviewsError, setReviewsError] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [lastVisible, setLastVisible] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [sortBy, setSortBy] = useState('newest');
  const [filterRating, setFilterRating] = useState(0);

  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewError, setReviewError] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const {
    cart,
    loading: cartLoading,
    pendingIds,
    addToCart,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const {
    loading: favLoading,
    isFavorite,
    toggleFavorite,
    pendingIds: favPendingIds,
  } = useFavorites();

  const favorite = isFavorite(product?.productId);
  const isFavPending = favPendingIds.has(product?.productId);

  const cartItem = cart.find((item) => item.productId === product?.productId);
  const quantity = cartItem ? cartItem.quantity : 0;
  const isPending = pendingIds.has(product?.productId);
  const myReview = reviews.find((r) => r.userId === user?.uid) || null;
  const hasReview = Boolean(myReview);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .get(`/products/${id}`)
      .then((res) => setProduct(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const fetchReviews = async (isFirstLoad = false) => {
    if (reviewsLoading) return;
    setReviewsLoading(true);
    setReviewsError(null);

    try {
      const reviewsRef = collection(db, 'reviews');

      const constraints = [where('productId', '==', String(id))];

      if (filterRating > 0) {
        constraints.push(where('rating', '==', filterRating));
      }

      const orderDirection = sortBy === 'newest' ? 'desc' : 'asc';
      constraints.push(orderBy('createdAt', orderDirection));

      constraints.push(limit(5));

      if (!isFirstLoad && lastVisible) {
        constraints.push(startAfter(lastVisible));
      }

      const q = query(reviewsRef, ...constraints);
      const snapshot = await getDocs(q);

      const newReviews = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      if (isFirstLoad) {
        setReviews(newReviews);
      } else {
        setReviews((prev) => [...prev, ...newReviews]);
      }

      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === 5);
    } catch (err) {
      console.error(err);
      setReviewsError('Не удалось загрузить отзывы');
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    setLastVisible(null);
    setHasMore(true);
    fetchReviews(true);
  }, [id, sortBy, filterRating]);

  function handleAdd() {
    addToCart(product.productId, product);
  }
  function handleIncrease() {
    updateQuantity(product.productId, quantity + 1);
  }
  function handleDecrease() {
    if (quantity <= 1) removeFromCart(product.productId);
    else updateQuantity(product.productId, quantity - 1);
  }
  async function handleDeleteReview(reviewId) {
    setDeleteError(null);
    setDeletingReviewId(reviewId);
    try {
      await api.delete(`/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (err) {
      setDeleteError(err.message || 'Не удалось удалить отзыв');
    } finally {
      setDeletingReviewId(null);
    }
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewError(null);

    try {
      await api.post('/reviews', {
        productId: String(id),
        rating: Number(rating),
        text: reviewText.trim(),
      });

      setSortBy('newest');
      setFilterRating(0);
      setLastVisible(null);
      setHasMore(true);
      await fetchReviews(true);

      setReviewText('');
      setRating(5);
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading)
    return (
      <div className="flex flex-col gap-6 py-5">
        <div className="h-5 w-40 bg-gray-200 animate-pulse rounded" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-15 items-start">
          <div className="w-full max-w-[420px] mx-auto aspect-square bg-gray-100 border border-border rounded-2xl animate-pulse" />

          <div className="flex flex-col gap-5">
            <div className="flex justify-between items-start gap-4">
              <div className="h-9 bg-gray-200 animate-pulse rounded w-3/4" />
              <div className="w-12 h-12 rounded-full bg-gray-200 animate-pulse shrink-0" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="h-4 bg-gray-200 animate-pulse rounded w-full" />
              <div className="h-4 bg-gray-200 animate-pulse rounded w-full" />
              <div className="h-4 bg-gray-200 animate-pulse rounded w-2/3" />
            </div>
            <div className="h-8 bg-gray-200 animate-pulse rounded w-28" />
            <div className="h-10 bg-gray-200 animate-pulse rounded-lg w-36" />
          </div>
        </div>

        <div className="mt-10 pt-10 border-t border-border">
          <div className="h-7 bg-gray-200 animate-pulse rounded w-40 mb-6" />
          <div className="flex gap-2 mb-6">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-9 w-16 bg-gray-200 animate-pulse rounded-full"
              />
            ))}
          </div>
          <div className="flex flex-col gap-4">
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className="p-5 bg-surface border border-border rounded-lg"
              >
                <div className="flex justify-between items-center mb-3">
                  <div className="h-4 bg-gray-200 animate-pulse rounded w-40" />
                  <div className="h-4 bg-gray-200 animate-pulse rounded w-24" />
                </div>
                <div className="h-4 bg-gray-200 animate-pulse rounded w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  if (error)
    return <p className="text-center py-10 text-[#c0392b]">Ошибка: {error}</p>;

  return (
    <>
      <title>{product.name} - Булка</title>
      <div className="max-w-[1200px] w-full mx-auto px-5 py-10 flex flex-col gap-6">
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 text-text-muted text-sm w-fit transition-colors hover:text-primary"
        >
          <ArrowLeft size={16} /> Назад к каталогу
        </Link>

        <div className="bg-surface border border-border rounded-3xl p-6 md:p-10 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-[380px_minmax(0,1fr)] gap-8 items-start">
            <div className="w-full max-w-[380px] mx-auto aspect-square rounded-2xl overflow-hidden bg-bg flex items-center justify-center">
              <img
                src={product.icon}
                alt={product.name}
                width="380"
                height="380"
                fetchPriority="high"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex flex-col gap-5 max-w-[560px]">
              <div className="flex justify-between items-start gap-4">
                <h1 className="text-3xl font-bold leading-tight tracking-tight text-text">
                  {product.name}
                </h1>
                <button
                  type="button"
                  className={`bg-transparent border border-border rounded-full w-12 h-12 flex items-center justify-center cursor-pointer transition-all shrink-0 mt-1 hover:bg-bg hover:border-text-muted ${favorite ? 'border-[#c0392b] bg-[#fdf2f2]' : ''}`}
                  onClick={() => toggleFavorite(product)}
                  disabled={isFavPending || favLoading}
                  aria-label="Добавить в избранное"
                >
                  <Heart
                    size={28}
                    fill={favorite ? '#c0392b' : 'none'}
                    color={favorite ? '#c0392b' : 'var(--color-text-muted)'}
                  />
                </button>
              </div>

              <p className="text-base leading-relaxed text-text max-w-[60ch]">
                {product.full_description}
              </p>

              <span className="inline-block px-3 py-1.5 bg-primary-light text-primary rounded-md text-sm font-medium w-fit">
                {product.category?.name}
              </span>

              <div className="flex items-center justify-between mt-2">
                <span className="text-4xl font-bold text-primary">
                  {product.price} ₽
                </span>
                {quantity === 0 ? (
                  <button
                    type="button"
                    className="btn btn-lg btn-primary"
                    onClick={handleAdd}
                    disabled={cartLoading || isPending}
                  >
                    В корзину
                  </button>
                ) : (
                  <div className="flex items-center gap-3 bg-primary rounded-lg p-1.5">
                    <button
                      type="button"
                      className="w-10 h-10 flex items-center justify-center bg-transparent text-white rounded-md transition-colors hover:bg-white/15 disabled:opacity-50"
                      onClick={handleDecrease}
                      disabled={cartLoading || isPending}
                      aria-label="Уменьшить количество"
                    >
                      <Minus size={20} />
                    </button>
                    <span className="min-w-8 text-center text-white text-lg font-semibold leading-none">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      className="w-10 h-10 flex items-center justify-center bg-transparent text-white rounded-md transition-colors hover:bg-white/15 disabled:opacity-50"
                      onClick={handleIncrease}
                      disabled={cartLoading || isPending}
                      aria-label="Увеличить количество"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <section className="bg-surface border border-border rounded-3xl p-6 md:p-10 shadow-sm">
          <h2 className="text-2xl mb-6">
            Отзывы{' '}
            <span className="text-text-muted font-normal">
              ({reviews.length})
            </span>
          </h2>

          {reviewsError && <p className="error-text mb-4">{reviewsError}</p>}
          {deleteError && <p className="error-text mb-4">{deleteError}</p>}

          {reviewsLoading && reviews.length === 0 ? (
            <div className="flex flex-col gap-4 mb-6">
              {[...Array(2)].map((_, i) => (
                <div
                  key={i}
                  className="p-5 bg-surface border border-border rounded-lg animate-pulse"
                >
                  <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
                  <div className="h-4 bg-gray-200 rounded w-full" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {reviews.length >= 0 && (
                <div className="flex justify-between items-center flex-wrap gap-4 mb-6">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setFilterRating(0)}
                      className={`flex items-center gap-1 px-3 py-1.5 bg-transparent border border-border rounded-full cursor-pointer text-sm transition-all hover:border-primary ${filterRating === 0 ? 'bg-primary-light border-primary text-primary font-semibold' : ''}`}
                    >
                      Все
                    </button>
                    {[5, 4, 3, 2, 1].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFilterRating(star)}
                        className={`flex items-center gap-1 px-3 py-1.5 bg-transparent border border-border rounded-full cursor-pointer text-sm transition-all hover:border-primary ${filterRating === star ? 'bg-primary-light border-primary text-primary font-semibold' : ''}`}
                      >
                        {star} <Star size={14} fill="#fbbf24" color="#fbbf24" />
                      </button>
                    ))}
                  </div>
                  {reviews.length > 0 && (
                    <div className="relative">
                      <select
                        className="pt-1.5 pb-2.5 pr-8 pl-2 border border-border rounded-lg text-sm bg-surface cursor-pointer outline-none font-inherit appearance-none"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                      >
                        <option value="newest">Сначала новые</option>
                        <option value="oldest">Сначала старые</option>
                      </select>
                      <ChevronDown
                        size={16}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {reviews.length === 0 && !reviewsLoading ? (
                <p className="text-text-muted mb-10">
                  {filterRating > 0
                    ? 'Нет отзывов с таким рейтингом.'
                    : 'Пока нет отзывов. Будьте первым!'}
                </p>
              ) : (
                <ul className="flex flex-col gap-4 mb-6 list-none p-0">
                  {reviews.map((review) => (
                    <li
                      key={review.id}
                      className="p-5 bg-surface border border-border rounded-lg"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-3">
                          <Link
                            to={`/user/${review.userId}`}
                            className="flex items-center gap-3 group"
                          >
                            <div className="relative w-10 h-10 shrink-0">
                              <img
                                src={`https://storage.yandexcloud.net/bulka-web-corporation/avatars/${review.userId}.webp`}
                                alt={review.userName}
                                className="w-full h-full rounded-full object-cover border border-border bg-primary-light group-hover:border-primary transition-colors"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                              <div className="w-full h-full rounded-full bg-primary-light text-primary hidden items-center justify-center border border-border absolute inset-0 group-hover:border-primary transition-colors">
                                <User size={20} />
                              </div>
                            </div>

                            <div>
                              <strong className="block leading-tight text-text group-hover:text-primary transition-colors">
                                {review.userName}
                              </strong>
                              <span className="text-[13px] text-text-muted block leading-tight mt-0.5">
                                {formatDate(review.createdAt)}
                              </span>
                            </div>
                          </Link>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={16}
                                fill={
                                  star <= review.rating ? '#fbbf24' : 'none'
                                }
                                color={
                                  star <= review.rating ? '#fbbf24' : '#e5e5e0'
                                }
                              />
                            ))}
                          </div>

                          {user?.uid === review.userId && (
                            <button
                              type="button"
                              className="bg-transparent border-none cursor-pointer p-1 rounded-md text-text-muted transition-colors hover:text-[#c0392b] hover:bg-[#fdecea] disabled:opacity-50"
                              onClick={() => handleDeleteReview(review.id)}
                              disabled={deletingReviewId === review.id}
                              aria-label="Удалить отзыв"
                            >
                              <Trash2
                                size={16}
                                className={
                                  deletingReviewId === review.id
                                    ? 'animate-pulse'
                                    : ''
                                }
                              />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-[15px] leading-normal text-text">
                        {review.text}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {hasMore && reviews.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline block mx-auto mb-8"
                  onClick={() => fetchReviews(false)}
                  disabled={reviewsLoading}
                >
                  {reviewsLoading ? 'Загрузка...' : 'Показать еще'}
                </button>
              )}
            </>
          )}

          {user && (
            <form
              className="bg-surface border border-border rounded-2xl p-6 md:p-8 shadow-sm flex flex-col gap-5 mt-8"
              onSubmit={handleSubmitReview}
            >
              <h3 className="text-xl font-semibold m-0 text-text">
                {hasReview ? 'Изменить отзыв' : 'Оставить отзыв'}
              </h3>

              {reviewError && <p className="error-text">{reviewError}</p>}

              <div className="flex items-center gap-3">
                <span className="font-medium text-text">Ваша оценка:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="bg-transparent border-none cursor-pointer p-0 flex transition-transform hover:scale-110 focus:outline-none"
                      aria-label={`Оценка ${star}`}
                    >
                      <Star
                        size={28}
                        fill={star <= rating ? '#fbbf24' : 'none'}
                        color={star <= rating ? '#fbbf24' : '#d1d5db'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                className="w-full p-4 bg-bg border border-border rounded-xl text-text text-[15px] transition-colors focus:outline-none focus:border-primary resize-y min-h-[120px]"
                placeholder="Поделитесь впечатлениями о товаре..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={4}
                required
              />

              <button
                type="submit"
                className="btn btn-md btn-primary self-start px-8 rounded-xl"
                disabled={submittingReview || !reviewText.trim()}
              >
                {submittingReview ? 'Отправка...' : 'Отправить отзыв'}
              </button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}

export default ProductPage;
