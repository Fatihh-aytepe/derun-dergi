// ==========================================================================
// DERUN — Footer İletişim Bloğu (tüm public sayfalarda ortak)
// ==========================================================================
// siteConfig/main dokümanındaki contactPhone/contactAddress/contactEmail/
// contactInstagram/contactYoutube alanlarını okuyup footer'daki
// [data-footer-contact] konteynerine basar. Boş bırakılan alanlar hiç
// render edilmez. GÜVENLİK: tüm değerler escapeHTML() ile basılır.
// ==========================================================================

import { getSiteConfig, escapeHTML } from "./data.js";

const ICONS = {
  phone: '<svg class="site-footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  address: '<svg class="site-footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  email: '<svg class="site-footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>',
  instagram: '<svg class="site-footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
  youtube: '<svg class="site-footer__contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.42a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33 2.78 2.78 0 0 0 1.94 2C5.12 19.5 12 19.5 12 19.5s6.88 0 8.6-.42a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33Z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none"/></svg>',
};

function rowHTML(icon, href, label) {
  const tag = href ? "a" : "span";
  const attrs = href ? `href="${escapeHTML(href)}" target="${/^https?:\/\//i.test(href) ? "_blank" : "_self"}" rel="noopener noreferrer"` : "";
  return `<${tag} class="site-footer__contact-row" ${attrs}>${icon}<span></span></${tag}>`;
}

export async function renderFooterContact() {
  const containers = document.querySelectorAll("[data-footer-contact]");
  if (containers.length === 0) return;

  const config = await getSiteConfig();

  const rows = [];
  if (config.contactPhone) {
    rows.push({ icon: ICONS.phone, href: `tel:${config.contactPhone.replace(/\s+/g, "")}`, text: config.contactPhone });
  }
  if (config.contactAddress) {
    rows.push({ icon: ICONS.address, href: "", text: config.contactAddress });
  }
  if (config.contactEmail) {
    rows.push({ icon: ICONS.email, href: `mailto:${config.contactEmail}`, text: config.contactEmail });
  }
  if (config.contactInstagram) {
    rows.push({ icon: ICONS.instagram, href: config.contactInstagram, text: "Instagram" });
  }
  if (config.contactYoutube) {
    rows.push({ icon: ICONS.youtube, href: config.contactYoutube, text: "YouTube" });
  }

  containers.forEach((container) => {
    if (rows.length === 0) {
      container.innerHTML = `<p style="margin-top:1.25rem; color: rgba(45,45,45,0.7);">Sorularınız için bize ulaşabilirsiniz.</p>`;
      return;
    }
    container.innerHTML = `<div class="site-footer__contact">${rows.map((r) => rowHTML(r.icon, r.href, r.text)).join("")}</div>`;
    rows.forEach((r, i) => {
      container.querySelectorAll(".site-footer__contact-row span")[i].textContent = r.text;
    });
  });
}
