// ==========================================================================
// DERUN — Tekil Yazı Sayfası (yazi.html?id=...)
// ==========================================================================

import { getSiteConfig, getPostById, escapeHTML, sanitizeRichText, applyContentFont, formatDate } from "./data.js";
import { renderFooterContact } from "./footer-contact.js";

const PLACEHOLDER_IMG = "images/hero-cover.png";

function getPostIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}

async function renderSiteConfig() {
    const config = await getSiteConfig();
    document.querySelectorAll("[data-site-title]").forEach((n) => (n.textContent = config.siteTitle));
    document.querySelectorAll("[data-site-tagline]").forEach((n) => (n.textContent = config.tagline));
    document.querySelectorAll("[data-site-about]").forEach((n) => (n.textContent = config.aboutText));
    applyContentFont(config.contentFont);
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

async function renderPost() {
    const wrap = document.querySelector("[data-post-detail]");
    if (!wrap) return;

    const postId = getPostIdFromURL();
    if (!postId) {
        wrap.innerHTML = `<p class="empty-state">Yazı bulunamadı.</p>`;
        return;
    }

    const post = await getPostById(postId);
    if (!post) {
        wrap.innerHTML = `<p class="empty-state">Yazı bulunamadı.</p>`;
        return;
    }

    document.title = `${post.title || "Yazı"} — Derun`;

    wrap.innerHTML = `
    <div class="hero__image-wrap" style="margin-bottom:3.5rem;">
      <img id="post-image" alt="" style="aspect-ratio:16/9;" />
    </div>
    <h1 style="font-family:var(--font-display); font-size:2rem; color:var(--primary); line-height:1.25;" id="post-title"></h1>
    <div class="hero__meta" style="margin-top:1rem;">
      <a id="post-author-link" style="font-style:italic; color:var(--primary);"></a>
      <span class="hero__meta-dot"></span>
      <span>${formatDate(post.createdAt)}</span>
    </div>
    <div id="post-content" style="margin-top:2rem; font-size:1.15rem; line-height:1.85; color: rgba(45,45,45,0.85); white-space:pre-line;"></div>
  `;

    wrap.querySelector("#post-image").src = post.coverImage || PLACEHOLDER_IMG;
    wrap.querySelector("#post-title").textContent = post.title || "";
    wrap.querySelector("#post-content").innerHTML = sanitizeRichText(post.content || post.excerpt || "");

    const authorLink = wrap.querySelector("#post-author-link");
    authorLink.textContent = post.authorName || "";
    if (post.authorId) {
        authorLink.href = `yazar.html?id=${encodeURIComponent(post.authorId)}`;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initMobileMenu();
    renderSiteConfig();
    renderPost();
    renderFooterContact();
});
