// ==========================================================================
// DERUN — Ana Sayfa Render Motoru
// ==========================================================================
// index.html'deki boş kapsayıcıları Firestore verisiyle doldurur.
// GÜVENLİK: Tüm dinamik metinler escapeHTML() üzerinden geçer.
// ==========================================================================

import {
    getSiteConfig,
    getFeaturedPost,
    getLatestPosts,
    getAllAuthors,
    getAllIssues,
    escapeHTML,
    truncateText,
    stripHTML,
    formatDate,
} from "./data.js";
import { initCarousel } from "./carousel.js";
import { renderFooterContact } from "./footer-contact.js";

const PLACEHOLDER_IMG = "images/hero-cover.png";

function el(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
}

// --------------------------------------------------------------------
// SITE CONFIG (başlık, slogan, hakkımızda) -> header + footer
// --------------------------------------------------------------------
async function renderSiteConfig() {
    const config = await getSiteConfig();

    document.title = `${config.siteTitle} — ${config.tagline}`;

    document.querySelectorAll("[data-site-title]").forEach((node) => {
        node.textContent = config.siteTitle;
    });
    document.querySelectorAll("[data-site-tagline]").forEach((node) => {
        node.textContent = config.tagline;
    });
    document.querySelectorAll("[data-site-about]").forEach((node) => {
        node.textContent = config.aboutText;
    });
}

// --------------------------------------------------------------------
// HERO / KAPAK YAZISI
// --------------------------------------------------------------------
async function renderHero() {
    const container = document.querySelector("[data-hero]");
    if (!container) return;

    const post = await getFeaturedPost();

    if (!post) {
        container.innerHTML = `<p class="empty-state">Henüz bir kapak yazısı seçilmedi.</p>`;
        return;
    }

    container.innerHTML = `
    <div class="hero__grid">
      <div class="hero__text-col">
        <span class="hero__kicker">Kapak Yazısı</span>
        <h1 class="hero__title"></h1>
        <p class="hero__excerpt"></p>
        <div class="hero__meta">
          <span class="hero__meta-author"></span>
          <span class="hero__meta-dot"></span>
          <span class="hero__meta-time">${formatDate(post.createdAt)}</span>
        </div>
        <a href="yazi.html?id=${encodeURIComponent(post.id)}" class="btn-outline hero__cta">
          Devamını Oku
        </a>
      </div>
      <div class="hero__image-col">
        <div class="hero__image-wrap"></div>
      </div>
    </div>
  `;

    container.querySelector(".hero__title").textContent = post.title || "";
    container.querySelector(".hero__excerpt").textContent = truncateText(post.excerpt || stripHTML(post.content) || "", 220);
    container.querySelector(".hero__meta-author").textContent = post.authorName || "";

    // Kapak görseli varsa çerçeve içinde (object-fit: contain) göster; yoksa
    // görselsiz bir görsel arıyormuş gibi davranmak yerine, yazının baş
    // harfini büyük bir baskı harfi (drop cap) olarak süsleme amaçlı kullan.
    const wrap = container.querySelector(".hero__image-wrap");
    if (post.coverImage) {
        const img = document.createElement("img");
        img.className = "hero__image";
        img.src = post.coverImage;
        img.alt = `Kapak yazısı görseli: ${post.title || ""}`;
        wrap.appendChild(img);
    } else {
        const initial = (post.title || "Derun").trim().charAt(0).toLocaleUpperCase("tr");
        const fallback = document.createElement("div");
        fallback.className = "hero__image-fallback";
        fallback.innerHTML = `<span></span>`;
        fallback.querySelector("span").textContent = initial;
        wrap.appendChild(fallback);
    }
}

// --------------------------------------------------------------------
// KÖŞE YAZILARI — carousel (son 20 yazı)
// --------------------------------------------------------------------
function postSlideHTML(post) {
    return `
    <article class="carousel__slide">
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

async function renderPostsCarousel() {
    const root = document.querySelector("[data-posts-carousel]");
    if (!root) return;
    const track = root.querySelector(".carousel__track");

    const posts = await getLatestPosts(20);

    if (posts.length === 0) {
        track.innerHTML = `<p class="empty-state">Henüz köşe yazısı eklenmedi.</p>`;
        return;
    }

    track.innerHTML = "";
    posts.forEach((post) => {
        const node = el(postSlideHTML(post));
        node.querySelector(".post-card__author").textContent = post.authorName || "";
        node.querySelector(".post-card__title").textContent = post.title || "";
        node.querySelector(".post-card__excerpt").textContent = truncateText(post.excerpt || stripHTML(post.content) || "", 130);
        track.appendChild(node);
    });

    initCarousel({ root, intervalMs: 4500, visibleSlides: 3 });
}

// --------------------------------------------------------------------
// YAZARLAR — carousel (tüm yazarlar)
// --------------------------------------------------------------------
function authorSlideHTML(author) {
    return `
    <article class="carousel__slide">
      <a class="author-card" href="yazar.html?id=${encodeURIComponent(author.id)}">
        <div class="author-card__avatar-wrap">
          <img class="author-card__avatar" src="${escapeHTML(author.avatar || PLACEHOLDER_IMG)}" alt="" />
        </div>
        <p class="author-card__name"></p>
        <p class="author-card__role"></p>
      </a>
    </article>
  `;
}

async function renderAuthorsCarousel() {
    const root = document.querySelector("[data-authors-carousel]");
    if (!root) return;
    const track = root.querySelector(".carousel__track");

    const authors = await getAllAuthors();

    if (authors.length === 0) {
        track.innerHTML = `<p class="empty-state">Henüz yazar eklenmedi.</p>`;
        return;
    }

    track.innerHTML = "";
    authors.forEach((author) => {
        const node = el(authorSlideHTML(author));
        node.querySelector(".author-card__name").textContent = author.name || "";
        node.querySelector(".author-card__role").textContent = author.role || "";
        track.appendChild(node);
    });

    initCarousel({ root, intervalMs: 3800, visibleSlides: 4 });
}

// --------------------------------------------------------------------
// DERGİ ARŞİVİ
// --------------------------------------------------------------------
function issueCardHTML(issue) {
    const safeUrl = /^https?:\/\//i.test(issue.fliphtmlUrl || "") ? issue.fliphtmlUrl : "#";
    return `
    <a class="issue-card" href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer">
      <div class="issue-card__image-wrap">
        <img src="${escapeHTML(issue.coverImageUrl || PLACEHOLDER_IMG)}" alt="" />
        <div class="issue-card__overlay"><span>Oku ↗</span></div>
      </div>
      <p class="issue-card__title"></p>
      <p class="issue-card__date">${formatDate(issue.createdAt)}</p>
    </a>
  `;
}

async function renderArchive() {
    const container = document.querySelector("[data-archive-grid]");
    if (!container) return;

    const issues = await getAllIssues();

    if (issues.length === 0) {
        container.innerHTML = `<p class="empty-state">Henüz dergi sayısı eklenmedi.</p>`;
        return;
    }

    container.innerHTML = "";
    issues.forEach((issue) => {
        const node = el(issueCardHTML(issue));
        node.querySelector(".issue-card__title").textContent = issue.issueTitle || "";
        container.appendChild(node);
    });
}

// --------------------------------------------------------------------
// Mobil menü aç/kapat (header ortak davranışı)
// --------------------------------------------------------------------
function initMobileMenu() {
    const btn = document.querySelector("[data-menu-toggle]");
    const nav = document.querySelector("[data-mobile-nav]");
    if (!btn || !nav) return;
    btn.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(isOpen));
    });
}

// --------------------------------------------------------------------
// Başlat
// --------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    initMobileMenu();
    renderSiteConfig();
    renderHero();
    renderPostsCarousel();
    renderAuthorsCarousel();
    renderArchive();
    renderFooterContact();
});