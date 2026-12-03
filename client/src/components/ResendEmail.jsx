import { useState } from 'react';
import { sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebaseConfig';
const APP_URL = import.meta.env.APP_URL || 'http://project-test.ru:5173';
function ResendEmail({ email, mode = 'verification', contextText }) {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  async function handleResend() {
    setStatus('loading');
    setError('');

    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email, {
          url: `${APP_URL}/action`,
          handleCodeInApp: true,
        });
      } else {
        const user = auth.currentUser;
        if (!user) {
          setError('Сессия истекла. Пожалуйста, войдите заново.');
          setStatus('idle');
          return;
        }
        await sendEmailVerification(user, {
          url: `${APP_URL}/action`,
          handleCodeInApp: true,
        });
      }

      setStatus('success');
      setTimeout(() => setStatus('idle'), 5000);
    } catch (err) {
      console.error('Ошибка отправки:', err);

      if (err.code === 'auth/too-many-requests') {
        setError('Слишком много попыток. Подождите минуту.');
      } else if (err.code === 'auth/email-already-verified') {
        setError('Ваша почта уже подтверждена.');
      } else {
        setError(err.message || 'Не удалось отправить письмо.');
      }
      setStatus('idle');
    }
  }

  const defaultText =
    mode === 'reset'
      ? 'Не получили письмо для сброса пароля? Отправьте ещё раз.'
      : 'Не получили письмо или ссылка невалидна? Отправьте ещё раз.';

  return (
    <div className="flex flex-col items-center justify-center gap-3 p-5 bg-surface border border-dashed border-border rounded-lg text-center">
      {status === 'success' ? (
        <p className="m-0 text-sm font-semibold text-[#2e7d32]">
          Письмо отправлено еще раз! Проверьте почту.
        </p>
      ) : (
        <>
          <p className="m-0 text-sm text-text-muted leading-snug">
            {contextText || defaultText}
          </p>
          <button
            type="button"
            onClick={handleResend}
            disabled={status === 'loading'}
            className="btn btn-ghost text-[13px] px-4 py-2"
          >
            {status === 'loading' ? 'Отправляем...' : 'Отправьте его повторно'}
          </button>
        </>
      )}

      {error && <p className="m-0 text-[13px] text-[#c0392b]">{error}</p>}
    </div>
  );
}

export default ResendEmail;
