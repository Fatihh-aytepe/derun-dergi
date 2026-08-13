// ==========================================================================
// DERUN — Hakkımızda Sayfası (hakkimizda.html)
// ==========================================================================
// siteConfig/main.aboutPageContent'i (zengin metin) sanitize edip basar.
// ==========================================================================

import { getSiteConfig, sanitizeRichText, applyContentFont } from "./data.js";
import { renderFooterContact } from "./footer-contact.js";

async function renderSiteConfig() {
    const config = await getSiteConfig();
    document.querySelectorAll("[data-site-title]").forEach((n) => (n.textContent = config.siteTitle));
    document.querySelectorAll("[data-site-tagline]").forEach((n) => (n.textContent = config.tagline));
    document.querySelectorAll("[data-site-about]").forEach((n) => (n.textContent = config.aboutText));
    applyContentFont(config.contentFont);
    return config;
}

async function renderAboutContent(config) {
    const container = document.querySelector("[data-about-content]");
    if (!container) return;

    if (!config.aboutPageContent) {
        container.innerHTML = `<p class="empty-state">Hakkımızda içeriği henüz eklenmedi.</p>`;
        return;
    }

    container.innerHTML = sanitizeRichText(config.aboutPageContent);
}

function initMobileMenu() {
    const btn = document.querySelector("[data-menu-toggle]");
    const nav = document.querySelector("[data-mobile-nav]");
    if (!btn || !nav) return;
    btn.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(isOpen));
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    initMobileMenu();
    const config = await renderSiteConfig();
    renderAboutContent(config);
    renderFooterContact();
});
