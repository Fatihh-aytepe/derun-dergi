// ==========================================================================
// DERUN — Köşe Yazıları Izgara Görünümü (kose-yazilari.html)
// ==========================================================================

import { getSiteConfig, getAllPosts, escapeHTML, truncateText, stripHTML, formatDate } from "./data.js";
import { renderFooterContact } from "./footer-contact.js";

const PLACEHOLDER_IMG = "images/hero-cover.png";

function el(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
}

function postCardHTML(post) {
    return `
    <article class="post-card-wrap">
      <a class="post-card" href="yazi.html?id=${encodeURIComponent(post.id)}">
        <div class="post-card__meta">
          <img class="post-card__avatar" src="${escapeHTML(post.authorAvatar || PLACEHOLDER_IMG)}" alt="" />
          <div>
            <p class="post-card__author"></p>
            <p class="post-card__date">${formatDate(post.createdAt)}</p>
          </div>
        </div>
        <h3 class="post-card__title"></h3>
        <p class="post-card__excerpt"></p>
        <span class="post-card__cta">Okumaya Devam Et →</span>
      </a>
    </article>
  `;
}

async function renderSiteConfig() {
    const config = await getSiteConfig();
    document.querySelectorAll("[data-site-title]").forEach((n) => (n.textContent = config.siteTitle));
    document.querySelectorAll("[data-site-tagline]").forEach((n) => (n.textContent = config.tagline));
    document.querySelectorAll("[data-site-about]").forEach((n) => (n.textContent = config.aboutText));
}

async function renderGrid() {
    const grid = document.querySelector("[data-posts-grid]");
    if (!grid) return;

    const posts = await getAllPosts();

    if (posts.length === 0) {
        grid.innerHTML = `<p class="empty-state">Henüz köşe yazısı eklenmedi.</p>`;
        return;
    }

    grid.innerHTML = "";
    posts.forEach((post) => {
        const node = el(postCardHTML(post));
        node.querySelector(".post-card__author").textContent = post.authorName || "";
        node.querySelector(".post-card__title").textContent = post.title || "";
        node.querySelector(".post-card__excerpt").textContent = truncateText(post.excerpt || stripHTML(post.content) || "", 130);
        grid.appendChild(node);
    });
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

document.addEventListener("DOMContentLoaded", () => {
    initMobileMenu();
    renderSiteConfig();
    renderGrid();
    renderFooterContact();
});