import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  where,
} from 'firebase/firestore';
import {
  LogOut,
  Package,
  ChevronRight,
  User,
  Clock,
  AlertCircle,
  Shield,
  Globe,
  EyeOff,
} from 'lucide-react';
import CountdownTimer from '../components/CountdownTimer';
import './ProfilePage.css';
import {
  verifyBeforeUpdateEmail,
  updatePassword,
  linkWithPopup,
  GoogleAuthProvider,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { toJsDate } from '../utils/order';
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
function ProfilePage() {
  const {
    user,
    updateUserAvatar,
    logout,
    loading: authLoading,
    updateIsPublic,
  } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('orders');

  const [activeWithDeadline, setActiveWithDeadline] = useState([]);
  const [recentActive, setRecentActive] = useState([]);

  const [ordersLoading, setOrdersLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [unpaidError, setUnpaidError] = useState('');
  const [recentError, setRecentError] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [emailLoading, setEmailLoading] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [emailMsg, setEmailMsg] = useState({ type: '', text: '' });
  const [passMsg, setPassMsg] = useState({ type: '', text: '' });
  const [googleMsg, setGoogleMsg] = useState({ type: '', text: '' });

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  const [isPublic, setIsPublic] = useState(user?.isPublic || false);
  const [visibilityLoading, setVisibilityLoading] = useState(false);
  const [visibilityMsg, setVisibilityMsg] = useState({ type: '', text: '' });
  const avatarUrl = user?.avatarUrl || null;
  const imgRef = useRef(null);
  const [now, setNow] = useState(() => new Date());
  const STATUS_LABELS = {
    new: 'Новый',
    accepted: 'Принят',
    cooking: 'Готовится',
    delivering: 'Доставляется',
    done: 'Выполнен',
    cancelled: 'Отменён',
  };
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    setIsImageLoaded(false);

    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setIsImageLoaded(true);
    }
  }, [avatarUrl]);

  async function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      return setAvatarError('Файл слишком большой (макс. 5 МБ)');
    }

    setUploadingAvatar(true);
    setAvatarError('');

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/users/avatar', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json?.error?.message || 'Ошибка загрузки');
      }

      updateUserAvatar(json.data.avatarUrl, json.data.avatarUpdatedAt);
    } catch (err) {
      setAvatarError(err.message);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleAvatarDelete() {
    if (!window.confirm('Удалить аватарку?')) return;

    setUploadingAvatar(true);
    setAvatarError('');

    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/users/avatar', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json?.error?.message || 'Ошибка удаления');
      }

      updateUserAvatar(null, null);
    } catch (err) {
      setAvatarError(err.message);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleToggleVisibility() {
    const newState = !isPublic;
    setVisibilityLoading(true);
    setVisibilityMsg({ type: '', text: '' });

    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/users/public-profile/visibility', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isAllowed: newState }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Ошибка обновления видимости');
      }

      setIsPublic(newState);
      updateIsPublic(newState);

      setVisibilityMsg({
        type: 'success',
        text: newState
          ? 'Профиль теперь виден другим'
          : 'Профиль скрыт от других',
      });
    } catch (err) {
      setVisibilityMsg({ type: 'error', text: err.message });
    } finally {
      setVisibilityLoading(false);
    }
  }

  const hasPassword = user?.providerData?.some(
    (p) => p.providerId === 'password'
  );
  const hasGoogle = user?.providerData?.some(
    (p) => p.providerId === 'google.com'
  );

  useEffect(() => {
    if (!user) return;

    const ordersRef = collection(db, 'orders');

    const unpaidQuery = query(
      ordersRef,
      where('userId', '==', user.uid),
      where('paymentStatus', '==', 'pending'),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubUnpaid = onSnapshot(
      unpaidQuery,
      (snap) => {
        setActiveWithDeadline(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
        setUnpaidError(null);
      },
      (err) =>
        setUnpaidError(err.message || 'Не удалось загрузить ожидающие оплаты')
    );

    const recentQuery = query(
      ordersRef,
      where('userId', '==', user.uid),
      where('status', 'in', [
        'new',
        'accepted',
        'cooking',
        'delivering',
        'done',
        'cancelled',
      ]),
      where('paymentStatus', '!=', 'pending'),
      orderBy('createdAt', 'desc'),
      limit(3)
    );

    const unsubRecent = onSnapshot(
      recentQuery,
      (snap) => {
        setRecentActive(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setRecentError(null);
        setOrdersLoading(false);
      },
      (err) =>
        setRecentError(err.message || 'Не удалось загрузить последние заказы')
    );

    return () => {
      unsubUnpaid();
      unsubRecent();
    };
  }, [user]);

  async function handleChangeEmail(e) {
    e.preventDefault();
    setEmailMsg({ type: '', text: '' });

    if (newEmail === user.email)
      return setEmailMsg({
        type: 'error',
        text: 'Новый email совпадает с текущим.',
      });
    if (newEmail === user.pendingEmail)
      return setEmailMsg({
        type: 'error',
        text: 'Этот email уже ожидает подтверждения.',
      });

    setEmailLoading(true);
    try {
      await verifyBeforeUpdateEmail(auth.currentUser, newEmail);
      await updateDoc(doc(db, 'users', user.uid), { pendingEmail: newEmail });
      setEmailMsg({
        type: 'success',
        text: 'Письмо для подтверждения отправлено!',
      });
      setNewEmail('');
    } catch (error) {
      if (error.code === 'auth/requires-recent-login') {
        setEmailMsg({
          type: 'error',
          text: 'Сессия устарела. Пожалуйста, войдите заново.',
        });
      } else if (error.code === 'auth/email-already-in-use') {
        setEmailMsg({ type: 'error', text: 'Этот email уже занят.' });
      } else if (error.code === 'auth/too-many-requests') {
        setEmailMsg({
          type: 'error',
          text: 'Слишком много запросов. Попробуйте позже.',
        });
      } else {
        setEmailMsg({ type: 'error', text: 'Ошибка при смене почты.' });
      }
    } finally {
      setEmailLoading(false);
    }
  }
  async function handleResendEmail() {
    setEmailMsg({ type: '', text: '' });
    setEmailLoading(true);
    try {
      await verifyBeforeUpdateEmail(auth.currentUser, user.pendingEmail);
      setEmailMsg({ type: 'success', text: 'Письмо отправлено повторно!' });
    } catch (error) {
      setEmailMsg({ type: 'error', text: 'Не удалось отправить письмо.' });
    } finally {
      setEmailLoading(false);
    }
  }

  async function handleSetPassword(e) {
    e.preventDefault();
    setPassMsg({ type: '', text: '' });
    setPassLoading(true);

    try {
      await updatePassword(auth.currentUser, newPassword);
      setPassMsg({ type: 'success', text: 'Пароль успешно установлен!' });
      setNewPassword('');
    } catch (error) {
      if (error.code === 'auth/requires-recent-login') {
        try {
          await reauthenticateWithPopup(
            auth.currentUser,
            new GoogleAuthProvider()
          );
          await updatePassword(auth.currentUser, newPassword);
          setPassMsg({ type: 'success', text: 'Пароль успешно установлен!' });
          setNewPassword('');
        } catch (reauthErr) {
          setPassMsg({
            type: 'error',
            text: 'Не удалось подтвердить личность.',
          });
        }
      } else {
        setPassMsg({ type: 'error', text: 'Ошибка установки пароля.' });
      }
    } finally {
      setPassLoading(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPassMsg({ type: '', text: '' });
    setPassLoading(true);

    try {
      const credential = EmailAuthProvider.credential(user.email, oldPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);

      await updatePassword(auth.currentUser, newPassword);
      setPassMsg({ type: 'success', text: 'Пароль успешно изменен!' });
      setOldPassword('');
      setNewPassword('');
    } catch (error) {
      if (
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/invalid-credential'
      ) {
        setPassMsg({ type: 'error', text: 'Неверный текущий пароль.' });
      } else if (error.code === 'auth/requires-recent-login') {
        setPassMsg({
          type: 'error',
          text: 'Сессия устарела. Попробуйте еще раз.',
        });
      } else {
        setPassMsg({ type: 'error', text: 'Ошибка смены пароля.' });
      }
    } finally {
      setPassLoading(false);
    }
  }

  async function handleLinkGoogle() {
    setGoogleMsg({ type: '', text: '' });
    setGoogleLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await linkWithPopup(auth.currentUser, provider);
      setGoogleMsg({
        type: 'success',
        text: 'Google успешно привязан! Обновите страницу.',
      });
    } catch (error) {
      if (error.code === 'auth/credential-already-in-use') {
        setGoogleMsg({
          type: 'error',
          text: 'Этот Google-аккаунт уже привязан к другому профилю.',
        });
      } else if (error.code === 'auth/popup-closed-by-user') {
        setGoogleMsg({ type: 'error', text: 'Окно привязки было закрыто.' });
      } else {
        setGoogleMsg({ type: 'error', text: 'Ошибка привязки Google.' });
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/');
    } catch (err) {
      console.error('Ошибка при выходе:', err);
    } finally {
      setIsLoggingOut(false);
    }
  }
  const visiblePending = activeWithDeadline.filter((order) => {
    const deadline = toJsDate(order.paymentDeadline);
    return order.status === 'new' && deadline && deadline > new Date();
  });

  if (authLoading)
    return <div className="text-center py-20 text-text-muted">Загрузка...</div>;
  if (!user) return null;

  return (
    <>
      <title>Булка - Личный Кабинет</title>
      <div className="max-w-[1000px] w-full mx-auto px-5 py-10 flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Личный кабинет
        </h1>

        <div className="flex gap-2 border-b border-border mb-6">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-6 py-3 text-[15px] font-medium border-b-2 -mb-px transition-colors flex items-center gap-2 ${
              activeTab === 'orders'
                ? 'text-primary border-primary'
                : 'text-text-muted border-transparent hover:text-text'
            }`}
          >
            <Package size={18} /> Мои заказы
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-6 py-3 text-[15px] font-medium border-b-2 -mb-px transition-colors flex items-center gap-2 ${
              activeTab === 'profile'
                ? 'text-primary border-primary'
                : 'text-text-muted border-transparent hover:text-text'
            }`}
          >
            <Shield size={18} /> Профиль и безопасность
          </button>
        </div>

        <div className="profile-layout">
          <div className="profile-sidebar flex flex-col gap-6">
            <div className="bg-surface border border-border rounded-3xl p-8 flex flex-col items-center text-center shadow-sm">
              <div className="relative w-40 h-40 mb-4">
                {avatarUrl ? (
                  <img
                    src={`${avatarUrl}?v=${user?.avatarUpdatedAt}`}
                    alt="Аватар"
                    className="w-full h-full rounded-full object-cover transition-opacity duration-300"
                    style={{
                      opacity: isImageLoaded ? 1 : 0,
                      transition: 'opacity 300ms',
                    }}
                    ref={imgRef}
                    onLoad={() => setIsImageLoaded(true)}
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-primary-light flex items-center justify-center text-primary border border-primary/20">
                    <User size={40} />
                  </div>
                )}

                {uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white text-xs">
                    Загрузка...
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center gap-2 w-full mb-4">
                {avatarUrl ? (
                  <>
                    <label className="text-xs text-primary font-medium hover:underline cursor-pointer">
                      Изменить аватарку
                      <input
                        type="file"
                        className="hidden"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleAvatarUpload}
                        disabled={uploadingAvatar}
                      />
                    </label>
                    <button
                      onClick={handleAvatarDelete}
                      disabled={uploadingAvatar}
                      className="text-xs text-[#c0392b] font-medium hover:underline disabled:opacity-50"
                    >
                      Удалить
                    </button>
                  </>
                ) : (
                  <label className="text-xs text-primary font-medium hover:underline cursor-pointer">
                    Загрузить аватарку
                    <input
                      type="file"
                      className="hidden"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                    />
                  </label>
                )}
                {avatarError && (
                  <p className="text-xs text-[#c0392b]">{avatarError}</p>
                )}
              </div>

              <h2 className="text-xl font-semibold text-text">{user.name}</h2>
              <p className="text-text-muted text-sm mb-6">{user.email}</p>

              <div className="w-full flex flex-col gap-3">
                <Link
                  to="/orders"
                  className="btn btn-md btn-outline w-full justify-between group"
                >
                  <span className="flex items-center gap-2">
                    <Package size={18} /> Все заказы
                  </span>
                  <ChevronRight
                    size={18}
                    className="text-text-muted group-hover:text-primary transition-colors"
                  />
                </Link>

                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="btn btn-md btn-ghost text-[#c0392b] hover:bg-[#fdecea] w-full justify-start disabled:opacity-50"
                >
                  <LogOut size={18} />
                  {isLoggingOut ? 'Выходим...' : 'Выйти'}
                </button>
              </div>
            </div>
          </div>

          <div className="profile-main flex flex-col gap-6 min-w-0">
            {activeTab === 'orders' && (
              <>
                {unpaidError ? (
                  <div className="p-4 bg-[#fdecea] text-[#c0392b] rounded-xl flex items-center gap-2 w-full">
                    <AlertCircle size={20} /> {unpaidError}
                  </div>
                ) : (
                  visiblePending.length > 0 && (
                    <div className="bg-[#fdf2f2] border border-[#c0392b]/20 rounded-3xl p-6 shadow-sm w-full">
                      <div className="flex items-center gap-2 mb-4 text-[#c0392b]">
                        <Clock size={20} />
                        <h3 className="text-lg font-semibold">
                          Ожидают оплаты
                        </h3>
                      </div>
                      <ul className="flex flex-col gap-3 w-full">
                        {visiblePending.map((order) => {
                          const deadline = toJsDate(order.paymentDeadline);
                          if (!deadline || deadline <= new Date()) return null;
                          return (
                            <li
                              key={order.id}
                              className="bg-surface border border-[#c0392b]/20 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 w-full"
                            >
                              <div>
                                <span className="font-semibold block text-text">
                                  Заказ №{order.id.slice(-6).toUpperCase()}
                                </span>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-sm font-bold text-primary">
                                    {order.total} ₽
                                  </span>
                                  <span className="text-xs text-text-muted">
                                    •
                                  </span>
                                  {deadline && (
                                    <CountdownTimer
                                      deadline={deadline}
                                      now={now}
                                    />
                                  )}
                                </div>
                              </div>
                              <Link
                                to={`/orders/${order.id}`}
                                className="btn btn-sm btn-primary w-full sm:w-auto"
                              >
                                Оплатить
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )
                )}

                <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm w-full">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-text">
                      Последние заказы
                    </h3>
                    <Link
                      to="/orders"
                      className="text-sm text-primary font-medium hover:underline"
                    >
                      Все заказы
                    </Link>
                  </div>

                  {recentError ? (
                    <div className="p-4 bg-[#fdecea] text-[#c0392b] rounded-xl flex items-center gap-2 w-full">
                      <AlertCircle size={20} /> {recentError}
                    </div>
                  ) : ordersLoading ? (
                    <p className="text-text-muted py-4">Загрузка...</p>
                  ) : recentActive.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-text-muted mb-4">
                        У вас пока нет активных заказов.
                      </p>
                      <Link to="/catalog" className="btn btn-md btn-primary">
                        Перейти в каталог
                      </Link>
                    </div>
                  ) : (
                    <ul className="flex flex-col gap-3 w-full">
                      {recentActive.map((order) => (
                        <li key={order.id} className="w-full">
                          <Link
                            to={`/orders/${order.id}`}
                            className="flex justify-between items-center p-4 border border-border rounded-xl hover:bg-bg hover:border-primary/30 transition-all group w-full"
                          >
                            <div>
                              <span className="font-semibold block text-text group-hover:text-primary transition-colors">
                                Заказ №{order.id}
                              </span>
                              <span className="text-xs text-text-muted">
                                {formatDate(order.createdAt)}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-primary font-bold block">
                                {order.total} ₽
                              </span>
                              <span className="text-xs text-text-muted uppercase tracking-wider font-medium">
                                {STATUS_LABELS[order.status]}
                              </span>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}

            {activeTab === 'profile' && (
              <div className="bg-surface border border-border rounded-3xl p-8 shadow-sm w-full flex flex-col gap-8">
                <div>
                  <h3 className="text-xl font-semibold text-text mb-4">
                    Личные данные
                  </h3>
                  <div className="flex flex-col gap-4 max-w-md">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-text">Имя</span>
                      <input
                        type="text"
                        defaultValue={user.name}
                        disabled
                        className="input"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-text">
                        Email
                      </span>
                      <input
                        type="email"
                        defaultValue={user.email}
                        disabled
                        className="input"
                      />
                    </label>
                  </div>
                </div>

                <div className="border-t border-border pt-8">
                  <h3 className="text-xl font-semibold text-text mb-4">
                    Публичный профиль
                  </h3>
                  <div className="bg-bg rounded-xl p-5 border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex gap-3">
                      <div
                        className={`p-2 rounded-lg h-fit ${isPublic ? 'bg-primary-light text-primary' : 'bg-gray-200 text-gray-500'}`}
                      >
                        {isPublic ? <Globe size={24} /> : <EyeOff size={24} />}
                      </div>
                      <div>
                        <h4 className="font-medium text-text">
                          Видимость профиля
                        </h4>
                        <p className="text-sm text-text-muted mt-1 max-w-md">
                          {isPublic
                            ? 'Ваш профиль виден другим пользователям. Они увидят вашу аватарку и любимые товары.'
                            : 'Ваш профиль скрыт. Другие пользователи видят только стандартную заглушку.'}
                        </p>
                        {!avatarUrl && isPublic && (
                          <p className="text-xs text-amber-600 mt-2 bg-amber-50 p-2 rounded">
                            Совет: загрузите аватарку, чтобы ваш профиль
                            выглядел красиво.
                          </p>
                        )}
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-2 sm:mt-0">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={isPublic}
                        onChange={handleToggleVisibility}
                        disabled={visibilityLoading}
                      />
                      <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary peer-disabled:opacity-50"></div>
                    </label>
                  </div>
                  {visibilityMsg.text && (
                    <p
                      className={`mt-2 text-sm ${visibilityMsg.type === 'error' ? 'text-[#c0392b]' : 'text-[#2e7d32]'}`}
                    >
                      {visibilityMsg.text}
                    </p>
                  )}
                </div>

                <div className="border-t border-border pt-8 flex flex-col gap-8">
                  <h3 className="text-xl font-semibold text-text">
                    Безопасность
                  </h3>

                  <div>
                    <h4 className="font-medium text-text mb-2">Email</h4>

                    {!hasPassword ? (
                      <p className="text-sm text-text-muted bg-bg p-3 rounded-lg">
                        Для смены почты сначала установите пароль.
                      </p>
                    ) : user.pendingEmail ? (
                      <div className="bg-[#fef3c7] border border-[#92400e]/20 rounded-xl p-4 max-w-md">
                        <p className="text-[#92400e] text-sm mb-3">
                          Ожидает подтверждения:{' '}
                          <strong>{user.pendingEmail}</strong>
                        </p>
                        <button
                          onClick={handleResendEmail}
                          disabled={emailLoading}
                          className="btn btn-sm btn-outline text-[#92400e] border-[#92400e] hover:bg-[#92400e] hover:text-white"
                        >
                          {emailLoading
                            ? 'Отправка...'
                            : 'Отправить письмо еще раз'}
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleChangeEmail}
                        className="flex flex-col gap-3 max-w-md"
                      >
                        <input
                          type="email"
                          placeholder="Новый email"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          className="input"
                          disabled={emailLoading}
                          required
                        />
                        <button
                          type="submit"
                          disabled={emailLoading}
                          className="btn btn-md btn-primary w-fit"
                        >
                          {emailLoading ? 'Отправка...' : 'Изменить почту'}
                        </button>
                      </form>
                    )}
                    {emailMsg.text && (
                      <p
                        className={`mt-2 text-sm ${emailMsg.type === 'error' ? 'text-[#c0392b]' : 'text-[#2e7d32]'}`}
                      >
                        {emailMsg.text}
                      </p>
                    )}
                  </div>

                  <div>
                    <h4 className="font-medium text-text mb-2">Пароль</h4>

                    {!hasPassword ? (
                      <form
                        onSubmit={handleSetPassword}
                        className="flex flex-col gap-3 max-w-md"
                      >
                        <p className="text-sm text-text-muted mb-1">
                          У вас нет пароля (вы входите через Google).
                        </p>
                        <input
                          type="password"
                          placeholder="Придумайте пароль (мин. 6 символов)"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="input"
                          disabled={passLoading}
                          minLength={6}
                          required
                        />
                        <button
                          type="submit"
                          disabled={passLoading}
                          className="btn btn-md btn-primary w-fit"
                        >
                          {passLoading ? 'Установка...' : 'Установить пароль'}
                        </button>
                      </form>
                    ) : (
                      <form
                        onSubmit={handleChangePassword}
                        className="flex flex-col gap-3 max-w-md"
                      >
                        <input
                          type="password"
                          placeholder="Текущий пароль"
                          value={oldPassword}
                          onChange={(e) => setOldPassword(e.target.value)}
                          className="input"
                          disabled={passLoading}
                          required
                        />
                        <input
                          type="password"
                          placeholder="Новый пароль (мин. 6 символов)"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="input"
                          disabled={passLoading}
                          minLength={6}
                          required
                        />
                        <button
                          type="submit"
                          disabled={passLoading}
                          className="btn btn-md btn-primary w-fit"
                        >
                          {passLoading ? 'Смена...' : 'Сменить пароль'}
                        </button>
                      </form>
                    )}
                    {passMsg.text && (
                      <p
                        className={`mt-2 text-sm ${passMsg.type === 'error' ? 'text-[#c0392b]' : 'text-[#2e7d32]'}`}
                      >
                        {passMsg.text}
                      </p>
                    )}
                  </div>
                  <div>
                    <h4 className="font-medium text-text mb-2">
                      Способы входа
                    </h4>
                    {hasGoogle ? (
                      <p className="text-sm text-text-muted flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#34A853]"></span>
                        Google успешно привязан.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3 items-start">
                        <p className="text-sm text-text-muted">
                          Привяжите Google для быстрого входа.
                        </p>
                        <button
                          onClick={handleLinkGoogle}
                          disabled={googleLoading}
                          className="btn btn-md btn-outline"
                        >
                          {googleLoading ? 'Привязка...' : 'Привязать Google'}
                        </button>
                      </div>
                    )}
                    {googleMsg.text && (
                      <p
                        className={`mt-2 text-sm ${googleMsg.type === 'error' ? 'text-[#c0392b]' : 'text-[#2e7d32]'}`}
                      >
                        {googleMsg.text}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default ProfilePage;
