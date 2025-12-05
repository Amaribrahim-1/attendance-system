// ================== Firebase Init ==================

var firebaseConfig = {
  apiKey: "AIzaSyABySSxSABDUzQkP_-uL0v1yY4fAu3CZ1c",
  authDomain: "attendance-system-dd60b.firebaseapp.com",
  projectId: "attendance-system-dd60b",
  storageBucket: "attendance-system-dd60b.firebasestorage.app",
  messagingSenderId: "879677955870",
  appId: "1:879677955870:web:4daa9307d0f31d720df30f",
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Auth + Firestore references
const auth = firebase.auth();
const db = firebase.firestore();
