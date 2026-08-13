// ==========================================================================
// DERUN — Firebase Yapılandırması
// ==========================================================================
//
// ÖNEMLİ GÜVENLİK NOTU:
// Aşağıdaki "apiKey" ve diğer değerler GİZLİ DEĞİLDİR — Firebase projeleri
// bu şekilde tasarlanmıştır, bu bilgiler tarayıcıda herkese açık olarak
// görünür ve bu normaldir. Gerçek güvenlik duvarı bu dosyada değil,
// "firestore.rules" ve "storage.rules" dosyalarındadır: kim okuyabilir,
// kim yazabilir, kim silebilir — kurallar orada tanımlanır.
//
// Firebase Console > Project Settings > General > "Your apps" bölümünden
// kendi projenin bilgilerini buraya kopyalayacağız (bir sonraki adımda).
// Şimdilik yer tutucu (placeholder) değerlerle bırakıyorum.
// ==========================================================================
const firebaseConfig = {
  apiKey: "AIzaSyBYRzHXcXmAZRhxAbssY03DWS9Mr2U_qk0",
  authDomain: "derun-magazine.firebaseapp.com",
  projectId: "derun-magazine",
  storageBucket: "derun-magazine.firebasestorage.app",
  messagingSenderId: "241576670365",
  appId: "1:241576670365:web:4be33ffb853d322c9b1074",
};
// Firebase SDK'ları (modüler / v10+) — HTML dosyalarında type="module" ile
// bu dosyayı import eden diğer js dosyaları bu instance'ları kullanacak.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore,
  connectFirestoreEmulator,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {
  getAuth,
  connectAuthEmulator,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getStorage,
  connectStorageEmulator,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

// ---------------------------------------------------------------------
// App Check — brute force / bot trafiğine karşı ek katman.
// reCAPTCHA v3 site key'i Google reCAPTCHA admin panelinden alındı ve
// Firebase Console > App Check bölümünde bu web app için kaydedildi
// (secret key App Check ekranına, site key ise buraya girildi).
// ---------------------------------------------------------------------
initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider("6LeOvYQtAAAAAHL3sQYDyzleNyIFPupmzFBvoAWe"),
  isTokenAutoRefreshEnabled: true,
});

export { app, db, auth, storage };
