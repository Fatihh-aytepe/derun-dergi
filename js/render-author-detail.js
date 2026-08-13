// ==========================================================================
// DERUN — Yazar Detay Sayfası (yazar.html?id=...)
// ==========================================================================
// Sol/ana alanda yazarın son yazısı büyük gösterilir, sağ sidebar'da
// diğer tüm yazıları (tarih + başlık) listelenir.
// ==========================================================================

import {
    getSiteConfig,
    getAuthorById,
    getPostsByAuthor,
    escapeHTML,
    sanitizeRichText,
    applyContentFont,
    formatDate,
} from "./data.js";
import { renderFooterContact } from "./footer-contact.js";

const PLACEHOLDER_IMG = "images/author-1.png";

function getAuthorIdFromURL() {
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

async function renderAuthorDetail() {
    const wrap = document.querySelector("[data-author-detail]");
    if (!wrap) return;

    const authorId = getAuthorIdFromURL();
    if (!authorId) {
        wrap.innerHTML = `<p class="empty-state">Yazar bulunamadı.</p>`;
        return;
    }

    const [author, posts] = await Promise.all([getAuthorById(authorId), getPostsByAuthor(authorId)]);

    if (!author) {
        wrap.innerHTML = `<p class="empty-state">Yazar bulunamadı.</p>`;
        return;
    }

    const lastPost = posts[0];
    const otherPosts = posts.slice(1);

    document.title = `${author.name || "Yazar"} — Derun`;

    wrap.innerHTML = `
    <div class="author-detail__main">
      <div style="display:flex; align-items:center; gap:1.25rem; margin-bottom:2.5rem;">
        <img src="${escapeHTML(author.avatar || PLACEHOLDER_IMG)}" alt=""
             style="width:5.5rem; height:5.5rem; border-radius:999px; object-fit:cover; box-shadow:0 0 0 1px var(--border);" />
        <div>
          <p style="font-family:var(--font-display); font-size:1.4rem; color:var(--primary); font-weight:700;" id="author-name"></p>
          <p style="font-style:italic; color:var(--muted-foreground); margin-top:0.25rem;" id="author-role"></p>
        </div>
      </div>
      <div id="author-bio" style="margin-bottom:2.5rem; color: rgba(45,45,45,0.75); line-height:1.7;"></div>
      <article id="last-post-article"></article>
    </div>

    <aside class="author-detail__sidebar">
      <h3>Diğer Yazıları</h3>
      <ul id="other-posts-list"></ul>
    </aside>
  `;

    wrap.querySelector("#author-name").textContent = author.name || "";
    wrap.querySelector("#author-role").textContent = author.role || "";
    wrap.querySelector("#author-bio").textContent = author.bio || "";

    const articleEl = wrap.querySelector("#last-post-article");
    if (lastPost) {
        articleEl.innerHTML = `
      <span style="font-size:0.75rem; text-transform:uppercase; letter-spacing:0.25em; color:rgba(76,25,84,0.6);">Son Yazı</span>
      <h2 style="font-family:var(--font-display); font-size:1.6rem; color:var(--primary); margin-top:0.75rem; line-height:1.3;" id="last-post-title"></h2>
      <p style="font-size:0.85rem; color:var(--muted-foreground); margin-top:0.5rem;">${formatDate(lastPost.createdAt)}</p>
      <div style="margin-top:1.25rem; font-size:1.05rem; line-height:1.75; color: rgba(45,45,45,0.8); white-space:pre-line;" id="last-post-content"></div>
    `;
        articleEl.querySelector("#last-post-title").textContent = lastPost.title || "";
        articleEl.querySelector("#last-post-content").innerHTML = sanitizeRichText(lastPost.content || lastPost.excerpt || "");
    } else {
        articleEl.innerHTML = `<p class="empty-state">Bu yazarın henüz yazısı yok.</p>`;
    }

    const listEl = wrap.querySelector("#other-posts-list");
    if (otherPosts.length === 0) {
        listEl.innerHTML = `<li style="color:var(--muted-foreground); font-size:0.9rem; margin-top:1rem;">Başka yazı bulunmuyor.</li>`;
    } else {
        otherPosts.forEach((post) => {
            const li = document.createElement("li");
            const a = document.createElement("a");
            a.href = `yazi.html?id=${encodeURIComponent(post.id)}`;
            const titleEl = document.createElement("span");
            titleEl.className = "author-detail__sidebar-title";
            titleEl.textContent = post.title || "";
            const dateEl = document.createElement("span");
            dateEl.className = "author-detail__sidebar-date";
            dateEl.style.display = "block";
            dateEl.textContent = formatDate(post.createdAt);
            a.appendChild(titleEl);
            a.appendChild(dateEl);
            li.appendChild(a);
            listEl.appendChild(li);
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initMobileMenu();
    renderSiteConfig();
    renderAuthorDetail();
    renderFooterContact();
});