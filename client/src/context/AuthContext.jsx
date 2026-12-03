import { createContext, useContext, useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  updateDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

const AuthContext = createContext(null);
const APP_URL = import.meta.env.VITE_APP_URL || 'http://project-test.ru:5173';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        if (!firebaseUser.emailVerified) {
          setUser(null);
          setLoading(false);
          return;
        }

        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (
              userData.pendingEmail &&
              userData.pendingEmail === firebaseUser.email
            ) {
              await updateDoc(doc(db, 'users', firebaseUser.uid), {
                email: firebaseUser.email,
                pendingEmail: null,
              });
              userData.email = firebaseUser.email;
              userData.pendingEmail = null;
            }

            setUser({
              uid: firebaseUser.uid,
              ...userData,
              providerData: firebaseUser.providerData,
            });
          } else {
            setUser(null);
          }
        } catch (error) {
          console.error('Ошибка загрузки профиля:', error);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function login(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      if (!userCredential.user.emailVerified) {
        throw { code: 'EMAIL_NOT_VERIFIED', message: 'Подтвердите почту' };
      }

      return userCredential.user;
    } catch (err) {
      if (
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/invalid-credential'
      ) {
        throw {
          code: 'INVALID_CREDENTIALS',
          message: 'Неверный email или пароль',
        };
      }
      throw err;
    }
  }

  async function loginWithGoogle() {
    const provider = new GoogleAuthProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        await setDoc(userDocRef, {
          email: firebaseUser.email,
          name: firebaseUser.displayName || 'Пользователь',
          is_admin: false,
          is_active: true,
          is_blocked: false,
          created_at: serverTimestamp(),
          avatarlUrl: null,
        });
      }

      return firebaseUser;
    } catch (error) {
      if (error.code === 'auth/account-exists-with-different-credential') {
        throw {
          code: 'EMAIL_TAKEN',
          message:
            'Аккаунт с таким email уже существует. Войдите с помощью пароля.',
        };
      }

      if (error.code === 'auth/popup-closed-by-user') {
        throw {
          code: 'POPUP_CLOSED',
          message: 'Вход через Google был отменен.',
        };
      }

      throw {
        code: 'GOOGLE_AUTH_ERROR',
        message: error.message || 'Не удалось войти через Google',
      };
    }
  }

  async function register(email, password, name) {
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const firebaseUser = userCredential.user;

      await setDoc(doc(db, 'users', firebaseUser.uid), {
        email,
        name,
        is_admin: false,
        is_active: true,
        is_blocked: false,
        created_at: serverTimestamp(),
        avatarlUrl: null,
      });

      try {
        await sendEmailVerification(firebaseUser, {
          url: `${APP_URL}/action`,
          handleCodeInApp: true,
        });
      } catch (mailErr) {
        console.error('Не удалось отправить письмо:', mailErr);
        throw {
          code: 'EMAIL_SEND_FAILED',
          message: 'Не удалось отправить письмо',
        };
      }

      return firebaseUser;
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        try {
          const loginCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
          );
          const existingUser = loginCredential.user;

          if (!existingUser.emailVerified) {
            return existingUser;
          } else {
            throw { code: 'EMAIL_TAKEN', message: 'Email уже зарегистрирован' };
          }
        } catch (loginErr) {
          if (
            loginErr.code === 'auth/wrong-password' ||
            loginErr.code === 'auth/invalid-credential'
          ) {
            throw {
              code: 'EMAIL_TAKEN',
              message: 'Этот email уже занят другим пользователем',
            };
          }
          if (loginErr.code === 'EMAIL_TAKEN') {
            throw loginErr;
          }
          throw loginErr;
        }
      }

      if (err.code === 'auth/weak-password') {
        throw { code: 'WEAK_PASSWORD', message: 'Слишком слабый пароль' };
      }
      if (err.code === 'EMAIL_SEND_FAILED') {
        throw err;
      }

      throw err;
    }
  }

  async function logout() {
    await signOut(auth);
    setUser(null);
  }
  const updateUserAvatar = (url, time) =>
    setUser((prev) => ({
      ...prev,
      avatarUrl: url,
      avatarUpdatedAt: time,
    }));
  const updateIsPublic = (isPublic) =>
    setUser((prev) => ({
      ...prev,
      isPublic: isPublic,
    }));

  const value = {
    user,
    loading,
    login,
    loginWithGoogle,
    register,
    logout,
    updateUserAvatar,
    updateIsPublic,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
