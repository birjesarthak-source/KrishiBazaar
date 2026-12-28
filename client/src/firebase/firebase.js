import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAaDRF6umDtTCYncdjKVcMHiAcMO-_OrhI",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "krishibazaar-1cba4.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "krishibazaar-1cba4",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "krishibazaar-1cba4.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "694409203321",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:694409203321:web:ffb6c6c3dc9e70a5704ea8",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
