// ==========================================================================
// DERUN — Dergi Arşivi Izgara Görünümü (dergi-arsivi.html)
// ==========================================================================

import { getSiteConfig, getAllIssues, escapeHTML, formatDate } from "./data.js";
import { renderFooterContact } from "./footer-contact.js";

const PLACEHOLDER_IMG = "images/hero-cover.png";

function el(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
}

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

async function renderSiteConfig() {
    const config = await getSiteConfig();
    document.querySelectorAll("[data-site-title]").forEach((n) => (n.textContent = config.siteTitle));
    document.querySelectorAll("[data-site-tagline]").forEach((n) => (n.textContent = config.tagline));
    document.querySelectorAll("[data-site-about]").forEach((n) => (n.textContent = config.aboutText));
}

async function renderGrid() {
    const grid = document.querySelector("[data-archive-grid]");
    if (!grid) return;

    const issues = await getAllIssues();

    if (issues.length === 0) {
        grid.innerHTML = `<p class="empty-state">Henüz dergi sayısı eklenmedi.</p>`;
        return;
    }

    grid.innerHTML = "";
    issues.forEach((issue) => {
        const node = el(issueCardHTML(issue));
        node.querySelector(".issue-card__title").textContent = issue.issueTitle || "";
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
