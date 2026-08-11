// ==========================================================================
// DERUN ADMIN — Site Ayarları (admin-site-config.js)
// ==========================================================================
// siteConfig/main tek dokümanını okur ve günceller (setDoc + merge).
// Whitelist alan seti: siteTitle, tagline, aboutText — başka hiçbir
// alan bu formdan yazılamaz.
// ==========================================================================

import { db } from "../firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const form = document.getElementById("config-form");
const alertEl = document.getElementById("form-alert");
const submitBtn = document.getElementById("config-submit-btn");

function showAlert(message, type = "error") {
    alertEl.textContent = message;
    alertEl.className = `admin-alert is-visible admin-alert--${type}`;
}

function clearAlert() {
    alertEl.className = "admin-alert";
}

async function loadConfig() {
    try {
        const snap = await getDoc(doc(db, "siteConfig", "main"));
        const data = snap.exists() ? snap.data() : {};
        document.getElementById("config-title").value = data.siteTitle || "Derun";
        document.getElementById("config-tagline").value = data.tagline || "Eskimeyen Fikirlerin Yeni Cümleleri";
        document.getElementById("config-about").value =
            data.aboutText || "Edebiyat, düşünce ve sanatın buluştuğu bağımsız dijital dergi.";
    } catch (err) {
        console.error(err);
        showAlert("Ayarlar yüklenirken bir hata oluştu.");
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();

    const siteTitle = document.getElementById("config-title").value.trim();
    const tagline = document.getElementById("config-tagline").value.trim();
    const aboutText = document.getElementById("config-about").value.trim();

    if (!siteTitle) {
        showAlert("Site başlığı boş bırakılamaz.");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Kaydediliyor…";

    try {
        // Sadece bu 3 alan yazılır — whitelist.
        await setDoc(doc(db, "siteConfig", "main"), { siteTitle, tagline, aboutText }, { merge: true });
        showAlert("Ayarlar kaydedildi.", "success");
    } catch (err) {
        console.error(err);
        showAlert("Kaydedilirken bir hata oluştu. Lütfen tekrar dene.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Ayarları Kaydet";
    }
});

export async function initAdminSiteConfig() {
    await loadConfig();
}