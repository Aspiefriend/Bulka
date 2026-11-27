import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ResendEmail from '../components/ResendEmail';
import './LoginPage.css';
import { GoogleLogin } from '@react-oauth/google';

function LoginPage() {
  const { user, loading, login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmScreen, setShowConfirmScreen] = useState(false);

  if (loading) {
    return (
      <>
        <title>Загрузка... — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="card max-w-105 mx-auto my-15 p-10">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Вход</h1>
          <p className="text-center text-text-muted py-8">Загрузка...</p>
        </div>
      </>
    );
  }

  if (user) return <Navigate to="/" replace />;

  async function handleGoogleLogin() {
    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate('/');
    } catch (err) {
      setError(err.message || 'Ошибка входа через Google');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        setShowConfirmScreen(true);
      } else {
        setError(err.message || 'Неверный email или пароль');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (showConfirmScreen) {
    return (
      <>
        <title>Подтверждение почты — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="card max-w-105 mx-auto my-15 p-10">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Подтверждение почты
          </h1>

          <div className="flex flex-col gap-4 mt-6 text-center text-[15px] leading-relaxed">
            <p>
              Подтвердите вашу почту. Мы отправили письмо на адрес{' '}
              <strong>{email}</strong>.
            </p>

            <ResendEmail
              email={email}
              mode="verification"
              contextText="Подтвердите почту, чтобы войти."
            />
          </div>

          <div className="footer-link flex flex-wrap justify-center gap-x-4 gap-y-2 mt-6">
            <Link to="/">На главную</Link>
            <Link to="/register">Регистрация</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <title>Вход — Булка</title>
      <meta name="robots" content="noindex" />
      <div className="card max-w-105 mx-auto my-15 p-10">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Вход</h1>

        <form className="flex flex-col gap-4 mt-6" onSubmit={handleSubmit}>
          {error && <p className="error-text">{error}</p>}

          <label className="field-label">
            <span>Email</span>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          <label className="field-label">
            <span>Пароль</span>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>

          <button
            type="submit"
            className="btn btn-lg btn-primary w-full"
            disabled={submitting}
          >
            {submitting ? 'Загрузка...' : 'Войти'}
          </button>
        </form>

        <div className="divider">
          <span>или</span>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting}
          className="btn-google"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Войти через Google
        </button>

        <div className="footer-link flex flex-wrap justify-center gap-x-4 gap-y-2 mt-6">
          <Link to="/register">Зарегистрироваться</Link>
          <Link to="/forgot-password">Забыли пароль?</Link>
        </div>
      </div>
    </>
  );
}

export default LoginPage;
