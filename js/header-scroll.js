// ==========================================================================
// DERUN — Kaydırınca Header'ı Küçültme
// ==========================================================================
// Sayfa aşağı kaydırılınca sticky header'ı sıkıştırır: slogan ve mobil
// menü (üç çizgi) butonu gizlenir, sadece "Derun" yazısı kalır. Yukarı
// kaydırılınca (ya da sayfa başına dönülünce) eski haline geri döner.
// Tüm public sayfalarda ortak header yapısı olduğu için tek script yeter.
// ==========================================================================
(function () {
    const header = document.querySelector(".site-header");
    if (!header) return;

    const COMPACT_THRESHOLD = 48; // px — bu kadar aşağı kaydırılınca küçülsün

    function setCompact(isCompact) {
        const wasCompact = header.classList.contains("site-header--compact");
        if (isCompact === wasCompact) return;

        header.classList.toggle("site-header--compact", isCompact);

        // Header küçülürken mobil menü açık kaldıysa (butonu gizleneceği
        // için erişilemez hale gelmesin diye) kapatalım.
        if (isCompact) {
            const mobileNav = document.querySelector("[data-mobile-nav]");
            const menuBtn = document.querySelector("[data-menu-toggle]");
            if (mobileNav && mobileNav.classList.contains("is-open")) {
                mobileNav.classList.remove("is-open");
                if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
            }
        }
    }

    function onScroll() {
        const y = window.scrollY || document.documentElement.scrollTop;
        setCompact(y > COMPACT_THRESHOLD);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
})();
