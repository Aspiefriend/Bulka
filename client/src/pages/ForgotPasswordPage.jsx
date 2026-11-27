import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import ResendEmail from '../components/ResendEmail';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setStatus('loading');

    try {
      await sendPasswordResetEmail(auth, email, {
        url: 'http://project-test.ru/action',
        handleCodeInApp: false,
      });
      setStatus('success');
    } catch (err) {
      console.error('Ошибка сброса пароля:', err);

      if (err.code === 'auth/user-not-found') {
        setStatus('success');
      } else if (
        err.code === 'auth/too-many-requests' ||
        err.code === 'auth/network-request-failed'
      ) {
        setError('Слишком много попыток или ошибка сети. Попробуйте позже.');
        setStatus('idle');
      } else {
        setError(err.message || 'Не удалось отправить письмо.');
        setStatus('idle');
      }
    }
  }

  if (status === 'success') {
    return (
      <>
        <title>Сброс пароля — Булка</title>
        <meta name="robots" content="noindex" />
        <div className="card max-w-105 mx-auto my-15 p-10">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Письмо отправлено
          </h1>

          <div className="flex flex-col gap-4 mt-6 text-center text-[15px] leading-relaxed">
            <p>
              Если такой email зарегистрирован, мы отправили на него письмо со
              ссылкой для сброса пароля.
            </p>
            <p className="text-sm text-text-muted">
              Проверьте папку «Спам», если не видите письмо.
            </p>

            <ResendEmail
              email={email}
              mode="reset"
              contextText="Не получили письмо?"
            />
          </div>

          <div className="footer-link flex flex-wrap justify-center gap-x-4 gap-y-2 mt-6">
            <Link to="/login">Войти</Link>
            <Link to="/register">Регистрация</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <title>Сброс пароля — Булка</title>
      <meta name="robots" content="noindex" />
      <div className="card max-w-105 mx-auto my-15 p-10">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Сброс пароля</h1>

        <p className="text-sm text-text-muted mb-6 leading-snug">
          Введите email, указанный при регистрации, и мы отправим ссылку для
          восстановления пароля.
        </p>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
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

          <button
            type="submit"
            className="btn btn-lg btn-primary w-full"
            disabled={status === 'loading'}
          >
            {status === 'loading' ? 'Отправка...' : 'Отправить ссылку'}
          </button>
        </form>

        <div className="footer-link flex flex-wrap justify-center gap-x-4 gap-y-2 mt-6">
          <Link to="/login">Войти</Link>
          <Link to="/register">Регистрация</Link>
        </div>
      </div>
    </>
  );
}

export default ForgotPasswordPage;
