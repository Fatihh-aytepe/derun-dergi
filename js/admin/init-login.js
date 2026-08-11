// ==========================================================================
// DERUN ADMIN — Giriş Sayfası Mantığı (init-login.js)
// ==========================================================================
import { auth } from "../js/firebase-config.js";
import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const form = document.getElementById("login-form");
const submitBtn = document.getElementById("submit-btn");
const errorAlert = document.getElementById("error-alert");

// ------------------------------------------------------------------
// Brute-force koruması (client-side ek katman):
// 5 başarısız denemeden sonra 60 saniye giriş formunu kilitler.
// NOT: Bu tek başına yeterli değil — asıl koruma Firebase Auth'un
// kendi rate-limit'i + App Check/reCAPTCHA (kurulum adımında eklenecek).
// ------------------------------------------------------------------
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;
const STORAGE_KEY = "derun_admin_login_attempts";

function getAttemptState() {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : { count: 0, lockedUntil: 0 };
    } catch {
        return { count: 0, lockedUntil: 0 };
    }
}

function setAttemptState(state) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function checkLock() {
    const state = getAttemptState();
    const remaining = state.lockedUntil - Date.now();
    if (remaining > 0) {
        showError(`Çok fazla başarısız deneme. Lütfen ${Math.ceil(remaining / 1000)} saniye sonra tekrar deneyin.`);
        submitBtn.disabled = true;
        setTimeout(() => {
            submitBtn.disabled = false;
            errorAlert.classList.remove("is-visible");
        }, remaining);
        return true;
    }
    return false;
}

function registerFailedAttempt() {
    const state = getAttemptState();
    const count = state.count + 1;
    if (count >= MAX_ATTEMPTS) {
        setAttemptState({ count: 0, lockedUntil: Date.now() + LOCKOUT_MS });
    } else {
        setAttemptState({ count, lockedUntil: 0 });
    }
}

function resetAttempts() {
    setAttemptState({ count: 0, lockedUntil: 0 });
}

function showError(message) {
    errorAlert.textContent = message;
    errorAlert.classList.add("is-visible");
}

// Zaten giriş yapmışsa doğrudan panele yönlendir
onAuthStateChanged(auth, (user) => {
    if (user) window.location.href = "index.html";
});

checkLock();

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorAlert.classList.remove("is-visible");

    if (checkLock()) return;

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    submitBtn.disabled = true;
    submitBtn.textContent = "Giriş yapılıyor…";

    try {
        await signInWithEmailAndPassword(auth, email, password);
        resetAttempts();
        window.location.href = "index.html";
    } catch (err) {
        registerFailedAttempt();
        console.error("[login] hata:", err.code);
        // Kullanıcıya hangi alanın yanlış olduğunu söylemiyoruz (email mi şifre mi) —
        // bu, hesap keşfi (account enumeration) saldırılarını zorlaştırır.
        showError("E-posta veya şifre hatalı.");
        submitBtn.disabled = false;
        submitBtn.textContent = "Giriş Yap";
    }
});