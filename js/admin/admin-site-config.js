// ==========================================================================
// DERUN ADMIN — Site Ayarları (admin-site-config.js)
// ==========================================================================
// siteConfig/main tek dokümanını okur ve günceller (setDoc + merge).
// İki ayrı form: genel ayarlar (siteTitle, tagline, aboutText,
// aboutPageContent) ve iletişim bilgileri (contactPhone, contactAddress,
// contactEmail, contactInstagram, contactYoutube). Her ikisi de sadece
// kendi whitelist alanlarını yazar.
// ==========================================================================

import { db } from "../firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { sanitizeRichText, stripHTML, applyContentFont } from "../data.js";
import { wireRichTextToolbar } from "./richtext-toolbar.js";

const form = document.getElementById("config-form");
const alertEl = document.getElementById("form-alert");
const submitBtn = document.getElementById("config-submit-btn");
const aboutPageEditor = document.getElementById("config-about-page");
const contentFontSelect = document.getElementById("config-content-font");

const contactForm = document.getElementById("contact-form");
const contactAlertEl = document.getElementById("contact-alert");
const contactSubmitBtn = document.getElementById("contact-submit-btn");

wireRichTextToolbar(document.getElementById("config-about-page-toolbar"), aboutPageEditor);

function showAlert(target, message, type = "error") {
    target.textContent = message;
    target.className = `admin-alert is-visible admin-alert--${type}`;
}

function clearAlert(target) {
    target.className = "admin-alert";
}

async function loadConfig() {
    try {
        const snap = await getDoc(doc(db, "siteConfig", "main"));
        const data = snap.exists() ? snap.data() : {};
        document.getElementById("config-title").value = data.siteTitle || "Derun";
        document.getElementById("config-tagline").value = data.tagline || "Eskimeyen Fikirlerin Yeni Cümleleri";
        document.getElementById("config-about").value =
            data.aboutText || "Edebiyat, düşünce ve sanatın buluştuğu bağımsız dijital dergi.";
        aboutPageEditor.innerHTML = sanitizeRichText(data.aboutPageContent || "");
        contentFontSelect.value = data.contentFont || "lora";
        applyContentFont(contentFontSelect.value); // admin panelinde de önizleme için anında uygula

        document.getElementById("contact-phone").value = data.contactPhone || "";
        document.getElementById("contact-address").value = data.contactAddress || "";
        document.getElementById("contact-email").value = data.contactEmail || "";
        document.getElementById("contact-instagram").value = data.contactInstagram || "";
        document.getElementById("contact-youtube").value = data.contactYoutube || "";
    } catch (err) {
        console.error(err);
        showAlert(alertEl, "Ayarlar yüklenirken bir hata oluştu.");
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert(alertEl);

    const siteTitle = document.getElementById("config-title").value.trim();
    const tagline = document.getElementById("config-tagline").value.trim();
    const aboutText = document.getElementById("config-about").value.trim();
    const aboutPageContent = sanitizeRichText(aboutPageEditor.innerHTML.trim());
    const contentFont = contentFontSelect.value;

    if (!siteTitle) {
        showAlert(alertEl, "Site başlığı boş bırakılamaz.");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Kaydediliyor…";

    try {
        // Sadece bu 5 alan yazılır — whitelist.
        await setDoc(
            doc(db, "siteConfig", "main"),
            {
                siteTitle,
                tagline,
                aboutText,
                aboutPageContent: stripHTML(aboutPageContent) ? aboutPageContent : "",
                contentFont,
            },
            { merge: true }
        );
        showAlert(alertEl, "Ayarlar kaydedildi.", "success");
    } catch (err) {
        console.error(err);
        showAlert(alertEl, "Kaydedilirken bir hata oluştu. Lütfen tekrar dene.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Ayarları Kaydet";
    }
});

contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert(contactAlertEl);

    const contactPhone = document.getElementById("contact-phone").value.trim();
    const contactAddress = document.getElementById("contact-address").value.trim();
    const contactEmail = document.getElementById("contact-email").value.trim();
    const contactInstagram = document.getElementById("contact-instagram").value.trim();
    const contactYoutube = document.getElementById("contact-youtube").value.trim();

    contactSubmitBtn.disabled = true;
    contactSubmitBtn.textContent = "Kaydediliyor…";

    try {
        // Sadece bu 5 alan yazılır — whitelist.
        await setDoc(
            doc(db, "siteConfig", "main"),
            { contactPhone, contactAddress, contactEmail, contactInstagram, contactYoutube },
            { merge: true }
        );
        showAlert(contactAlertEl, "İletişim bilgileri kaydedildi.", "success");
    } catch (err) {
        console.error(err);
        showAlert(contactAlertEl, "Kaydedilirken bir hata oluştu. Lütfen tekrar dene.");
    } finally {
        contactSubmitBtn.disabled = false;
        contactSubmitBtn.textContent = "İletişim Bilgilerini Kaydet";
    }
});

contentFontSelect.addEventListener("change", () => {
    applyContentFont(contentFontSelect.value); // anlık önizleme, kaydetmeden önce nasıl göründüğünü gör
});

export async function initAdminSiteConfig() {
    await loadConfig();
}
