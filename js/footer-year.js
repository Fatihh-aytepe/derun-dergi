// Footer'daki © yılını otomatik günceller. Ayrı dosyada tutuluyor ki
// Content-Security-Policy'de satır-içi (inline) script izni açmamıza gerek kalmasın.
document.addEventListener("DOMContentLoaded", () => {
    const el = document.getElementById("footer-year");
    if (el) el.textContent = new Date().getFullYear();
});