
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyA1EotMOcgkxlcWsdcjSrrhM8siLKEG0ZI",
  authDomain: "cake-world-2a27b.firebaseapp.com",
  projectId: "cake-world-2a27b",
  storageBucket: "cake-world-2a27b.firebasestorage.app",
  messagingSenderId: "587144041035",
  appId: "1:587144041035:web:1e1084739179c800d933ce"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
