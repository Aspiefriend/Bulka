import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { User, Package, Calendar, ArrowLeft, Award, Flame } from 'lucide-react';

function PublicProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [products, setProducts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const docRef = doc(db, 'public_users', id);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists() || docSnap.data().isAllowed === false) {
          setError('Профиль скрыт или не найден');
          return;
        }

        const profileData = docSnap.data();
        setProfile({ id: docSnap.id, ...profileData });

        if (
          profileData.favoriteProducts &&
          profileData.favoriteProducts.length > 0
        ) {
          const productPromises = profileData.favoriteProducts.map(
            async (item) => {
              const pDoc = await getDoc(doc(db, 'products', item.productId));
              if (pDoc.exists()) {
                return { id: pDoc.id, ...pDoc.data(), count: item.count };
              }
              return {
                id: item.productId,
                name: 'Товар удален',
                count: item.count,
              };
            }
          );

          const fetchedProducts = await Promise.all(productPromises);

          const productsMap = {};
          fetchedProducts.forEach((p) => {
            productsMap[p.id] = p;
          });
          setProducts(productsMap);
        }
      } catch (err) {
        console.error(err);
        setError('Ошибка загрузки профиля');
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [id]);

  if (loading)
    return <div className="text-center py-20 text-text-muted">Загрузка...</div>;

  if (error) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center">
        <p className="text-[#c0392b] text-lg mb-4">{error}</p>
        <Link to="/" className="btn btn-md btn-outline">
          На главную
        </Link>
      </div>
    );
  }

  let joinDate = '';
  if (profile.createdAt) {
    const date = profile.createdAt.toDate
      ? profile.createdAt.toDate()
      : new Date(profile.createdAt);
    joinDate = new Intl.DateTimeFormat('ru-RU', {
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 flex flex-col gap-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-text-muted text-sm w-fit transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} /> На главную
      </Link>

      <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm flex flex-col md:flex-row items-center md:items-start gap-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-32 bg-primary-light/50 -z-10" />

        <div className="w-40 h-40 shrink-0 rounded-full bg-white border-4 border-white shadow-lg relative overflow-hidden">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.userName}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className={`w-full h-full absolute inset-0 flex items-center justify-center text-primary bg-primary-light ${profile.avatarUrl ? 'hidden' : 'flex'}`}
          >
            <User size={60} />
          </div>
        </div>

        <div className="flex-1 text-center md:text-left mt-2 md:mt-4">
          <h1 className="text-3xl font-bold text-text mb-2">
            {profile.userName}
          </h1>

          <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-4 text-sm text-text-muted">
            {joinDate && (
              <div className="flex items-center gap-1.5 bg-bg px-3 py-1.5 rounded-lg border border-border">
                <Calendar size={16} className="text-primary" />
                <span>С нами с {joinDate}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 bg-bg px-3 py-1.5 rounded-lg border border-border">
              <Package size={16} className="text-primary" />
              <span>Выполнено заказов: {profile.totalOrders || 0}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm">
        <h2 className="text-xl font-semibold text-text mb-6 flex items-center gap-2">
          <Flame className="text-[#f97316]" /> Любимые товары
        </h2>

        {!profile.favoriteProducts || profile.favoriteProducts.length === 0 ? (
          <p className="text-text-muted">
            Пользователь пока не сделал ни одного заказа.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {profile.favoriteProducts.map((item, index) => {
              const product = products[item.productId];
              if (!product) return null;

              return (
                <Link
                  key={item.productId}
                  to={`/products/${item.productId}`}
                  className="bg-white border border-border rounded-2xl p-4 flex flex-col gap-3 hover:border-primary hover:shadow-md transition-all group relative"
                >
                  <div className="absolute top-3 right-3 bg-primary text-white text-xs font-bold w-7 h-7 rounded-full flex items-center justify-center shadow-sm z-10">
                    {index + 1}
                  </div>

                  <div className="aspect-square bg-bg rounded-xl flex items-center justify-center p-4 overflow-hidden">
                    {product.icon ? (
                      <img
                        src={product.icon}
                        alt={product.name}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <span className="text-xs text-text-muted">Нет фото</span>
                    )}
                  </div>

                  <div className="text-center flex-1 flex flex-col justify-between">
                    <h3 className="font-semibold text-text text-sm line-clamp-2 leading-tight mb-2 group-hover:text-primary transition-colors">
                      {product.name}
                    </h3>
                    <div className="flex justify-between items-center text-xs mt-2 border-t border-border pt-2">
                      <span className="text-text-muted">Заказано:</span>
                      <strong className="text-primary text-sm">
                        {item.count} раз
                      </strong>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default PublicProfilePage;
