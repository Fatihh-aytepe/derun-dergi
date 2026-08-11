// ==========================================================================
// DERUN ADMIN — Kimlik Doğrulama Bekçisi (auth-guard.js)
// ==========================================================================
// Her admin sayfasının EN BAŞINDA import edilir. Kullanıcı giriş yapmamışsa
// login.html'e yönlendirir. Gerçek yetki kontrolü Firestore/Storage
// rules'ta da tekrar yapılacak (client kontrolü sadece UX içindir,
// asıl güvenlik duvarı sunucu tarafı kurallardır).
// ==========================================================================

import { auth } from "../firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

/**
 * Sayfa içeriğini gösterip göstermeyeceğine karar verir.
 * @returns {Promise<import("firebase/auth").User>} giriş yapmış kullanıcı
 */
export function requireAdmin() {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            unsubscribe();
            if (!user) {
                window.location.href = "login.html";
                return;
            }
            resolve(user);
        });
    });
}

export async function logoutAdmin() {
    await signOut(auth);
    window.location.href = "login.html";
}

/** Sidebar'daki kullanıcı e-postasını ve çıkış butonunu bağlar */
export function wireAdminChrome(user) {
    const emailEl = document.querySelector("[data-admin-email]");
    if (emailEl) emailEl.textContent = user.email || "";

    const logoutBtn = document.querySelector("[data-admin-logout]");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            logoutAdmin();
        });
    }

    // Sayfa ilk açılırken "yükleniyor" kilidini kaldır
    const lock = document.querySelector("[data-admin-lock]");
    if (lock) lock.style.display = "none";
    const shell = document.querySelector("[data-admin-shell]");
    if (shell) shell.style.display = "";
}