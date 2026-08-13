// ==========================================================================
// DERUN ADMIN — Basit Zengin Metin Araç Çubuğu (bold/italic/underline)
// ==========================================================================
// Bir toolbar + contenteditable çift için execCommand tabanlı biçimlendirme
// bağlar. admin-posts.js ve admin-site-config.js tarafından ortak kullanılır.
// ==========================================================================

export function wireRichTextToolbar(toolbarEl, editorEl) {
  toolbarEl.querySelectorAll("[data-cmd]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      editorEl.focus();
      document.execCommand(btn.dataset.cmd, false, null);
    });
  });
}
