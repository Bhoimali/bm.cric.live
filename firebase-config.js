
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCOnYTFPBeYA5983V270Mdf4qXjlNMXYwg",
  authDomain: "bm-cric-live.firebaseapp.com",
  projectId: "bm-cric-live",
  storageBucket: "bm-cric-live.firebasestorage.app",
  messagingSenderId: "927589590476",
  appId: "1:927589590476:web:56890fdfd0a7d768daa969"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);

// Initialize Firestore
export const db = getFirestore(app);

export { app };
