import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAaDRF6umDtTCYncdjKVcMHiAcMO-_OrhI",
  authDomain: "krishibazaar-1cba4.firebaseapp.com",
  projectId: "krishibazaar-1cba4",
  storageBucket: "krishibazaar-1cba4.firebasestorage.app",
  messagingSenderId: "694409203321",
  appId: "1:694409203321:web:ffb6c6c3dc9e70a5704ea8"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);