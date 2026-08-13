// ==========================================================================
// DERUN — Yazarlar Izgara Görünümü (yazarlar.html)
// ==========================================================================
// Her yazar kartında: üstte yuvarlak avatar, altında BÜYÜK HARF isim,
// son yazısının başlığı ve kısaltılmış özeti. Karta tıklanınca yazar.html'e
// gidip son yazı büyük gösterilir, sağ sidebar'da diğer yazıları listelenir.
// ==========================================================================

import { getSiteConfig, getAllAuthors, getPostsByAuthor, escapeHTML, truncateText, stripHTML } from "./data.js";
import { renderFooterContact } from "./footer-contact.js";

const PLACEHOLDER_IMG = "images/author-1.png";

function el(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
}

function authorCardHTML(author) {
    return `
    <article class="author-card-wrap">
      <a class="author-card" href="yazar.html?id=${encodeURIComponent(author.id)}">
        <div class="author-card__avatar-wrap">
          <img class="author-card__avatar" src="${escapeHTML(author.avatar || PLACEHOLDER_IMG)}" alt="" />
        </div>
        <p class="author-card__name"></p>
        <p class="author-card__role"></p>
        <p class="author-card__last-title" style="margin-top:0.75rem; font-weight:600; font-size:0.95rem; color: var(--foreground);"></p>
        <p class="author-card__excerpt"></p>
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
    const grid = document.querySelector("[data-authors-grid]");
    if (!grid) return;

    const authors = await getAllAuthors();

    if (authors.length === 0) {
        grid.innerHTML = `<p class="empty-state">Henüz yazar eklenmedi.</p>`;
        return;
    }

    grid.innerHTML = "";

    // Her yazar için kartı önce iskelet halinde bas, sonra son yazısını çekip doldur
    // (yazarlar aynı anda, paralel şekilde sorgulanır — sırayla beklemek yerine).
    const cardNodes = authors.map((author) => {
        const node = el(authorCardHTML(author));
        node.querySelector(".author-card__name").textContent = (author.name || "").toLocaleUpperCase("tr-TR");
        node.querySelector(".author-card__role").textContent = author.role || "";
        grid.appendChild(node);
        return { author, node };
    });

    await Promise.all(
        cardNodes.map(async ({ author, node }) => {
            const posts = await getPostsByAuthor(author.id);
            const last = posts[0];
            if (last) {
                node.querySelector(".author-card__last-title").textContent = last.title || "";
                node.querySelector(".author-card__excerpt").textContent = truncateText(
                    last.excerpt || stripHTML(last.content) || "",
                    90
                );
            } else {
                node.querySelector(".author-card__last-title").textContent = "Henüz yazısı yok";
            }
        })
    );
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