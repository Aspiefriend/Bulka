import { Link } from 'react-router-dom';
import { ShoppingCart, Package, Heart, User } from 'lucide-react'; // <-- Добавили User
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Header.css';

function Header() {
  const { user, loading } = useAuth();
  const { count } = useCart();

  return (
    <header className="bg-surface border-b border-border sticky top-0 z-100">
      <div className="max-w-300 mx-auto px-5 py-5 flex items-center gap-10">
        <Link
          to="/"
          className="text-[22px] font-bold text-text tracking-[-0.3px]"
        >
          Булка
        </Link>
        <nav className="flex gap-7 flex-1">
          <Link
            to="/"
            className="text-text-muted font-medium text-[15px] transition-colors hover:text-primary"
          >
            Главная
          </Link>
          <Link
            to="/catalog"
            className="text-text-muted font-medium text-[15px] transition-colors hover:text-primary"
          >
            Каталог
          </Link>
          <Link
            to="/bakeries"
            className="text-text-muted font-medium text-[15px] transition-colors hover:text-primary"
          >
            Пекарни
          </Link>
          {!loading && user?.is_admin && (
            <Link
              to="/admin"
              className="text-text-muted font-medium text-[15px] transition-colors hover:text-primary"
            >
              Админка
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            {loading ? (
              <div className="w-[22px] h-[22px] opacity-50" />
            ) : (
              user && (
                <Link
                  to="/orders"
                  className="inline-flex items-center justify-center text-text p-1.5 transition-colors hover:text-primary"
                  aria-label="Мои заказы"
                >
                  <Package size={22} />
                </Link>
              )
            )}

            <Link
              to="/favorites"
              className="inline-flex items-center justify-center text-text p-1.5 transition-colors hover:text-primary"
              aria-label="Избранное"
            >
              <Heart size={22} />
            </Link>
            <Link
              to="/cart"
              className="relative inline-flex items-center justify-center text-text p-1.5 transition-colors hover:text-primary"
            >
              <ShoppingCart size={22} />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 bg-primary text-white rounded-full text-[11px] font-semibold flex items-center justify-center leading-none">
                  {count}
                </span>
              )}
            </Link>

            {loading ? (
              <div className="w-20 h-10 bg-gray-200 animate-pulse rounded-lg"></div>
            ) : user ? (
              <Link
                to="/profile"
                className="flex items-center gap-2.5 text-text font-medium transition-colors group ml-2"
              >
                <div className="relative w-8 h-8 shrink-0">
                  <img
                    src={`${user.avatarUrl}?v=${user.avatarUpdatedAt || ''}`}
                    alt={user.name}
                    className={`w-full h-full rounded-full object-cover border border-border group-hover:border-primary transition-colors ${user.avatarUrl ? 'block' : 'hidden'}`}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                  <div
                    className={`w-full h-full rounded-full bg-primary-light text-primary items-center justify-center border border-border group-hover:border-primary transition-colors absolute inset-0 ${user.avatarUrl ? 'hidden' : 'flex'}`}
                  >
                    <User size={16} />
                  </div>
                </div>
                <span className="group-hover:text-primary transition-colors hidden sm:block">
                  {user.name}
                </span>
              </Link>
            ) : (
              <Link to="/login" className="btn btn-md btn-primary">
                Войти
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
