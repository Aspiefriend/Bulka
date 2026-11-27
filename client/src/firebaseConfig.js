import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAkVey4d6JmXyh2hfOBfAh3KWChlBMI5ok',
  authDomain: 'project-web-bulka.firebaseapp.com',
  projectId: 'project-web-bulka',
  storageBucket: 'project-web-bulka.firebasestorage.app',
  messagingSenderId: '239757357008',
  appId: '1:239757357008:web:36992baecced33c8ef53d5',
  measurementId: 'G-SQWSMD8Y72',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
