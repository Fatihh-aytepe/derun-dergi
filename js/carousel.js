// ==========================================================================
// DERUN — Carousel (Otomatik Kayan Bant) Motoru
// ==========================================================================
// Hem "köşe yazıları" hem "yazarlar" bandı bu tek fonksiyonu kullanır.
// Özellikler: belirli saniyede bir otomatik ilerleme, ok butonları,
// nokta (dot) göstergeleri, dokunmatik/mouse sürükleme (swipe),
// üzerine gelince durma, sekme arka plandayken durma (performans).
// ==========================================================================

/**
 * @param {Object} options
 * @param {HTMLElement} options.root - .carousel sınıfına sahip dış kapsayıcı
 * @param {number} [options.intervalMs=4000] - otomatik ilerleme aralığı
 * @param {number} [options.visibleSlides=3] - aynı anda görünen slayt sayısı (masaüstü)
 */
export function initCarousel({ root, intervalMs = 4000, visibleSlides = 3 }) {
    if (!root) return null;

    const viewport = root.querySelector(".carousel__viewport");
    const track = root.querySelector(".carousel__track");
    const prevBtn = root.querySelector('[data-carousel="prev"]');
    const nextBtn = root.querySelector('[data-carousel="next"]');
    const dotsWrap = root.querySelector(".carousel__dots");

    if (!viewport || !track) return null;

    const slides = Array.from(track.children);
    if (slides.length === 0) return null;

    let currentIndex = 0;
    let autoTimer = null;
    let isPointerDown = false;
    let startX = 0;
    let startTranslate = 0;

    function getSlidesPerView() {
        const width = window.innerWidth;
        if (width <= 600) return 1;
        if (width <= 900) return 2;
        return visibleSlides;
    }

    function getMaxIndex() {
        const perView = getSlidesPerView();
        return Math.max(0, slides.length - perView);
    }

    function getSlideStep() {
        // Bir slaytın (gap dahil) genişliği kadar kaydır
        const slideRect = slides[0].getBoundingClientRect();
        const trackStyle = window.getComputedStyle(track);
        const gap = parseFloat(trackStyle.columnGap || trackStyle.gap || "0");
        return slideRect.width + gap;
    }

    function goTo(index, { silent = false } = {}) {
        const maxIndex = getMaxIndex();
        currentIndex = Math.min(Math.max(index, 0), maxIndex);
        const offset = -(currentIndex * getSlideStep());
        track.style.transform = `translateX(${offset}px)`;
        renderDots();
        if (!silent) restartAutoplay();
    }

    function next() {
        const maxIndex = getMaxIndex();
        const nextIndex = currentIndex >= maxIndex ? 0 : currentIndex + 1;
        goTo(nextIndex, { silent: true });
    }

    function prev() {
        const maxIndex = getMaxIndex();
        const prevIndex = currentIndex <= 0 ? maxIndex : currentIndex - 1;
        goTo(prevIndex, { silent: true });
    }

    function renderDots() {
        if (!dotsWrap) return;
        const maxIndex = getMaxIndex();
        const dotCount = maxIndex + 1;
        dotsWrap.innerHTML = "";
        if (dotCount <= 1) return;
        for (let i = 0; i < dotCount; i += 1) {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = "carousel__dot" + (i === currentIndex ? " is-active" : "");
            dot.setAttribute("aria-label", `${i + 1}. gruba git`);
            dot.addEventListener("click", () => goTo(i));
            dotsWrap.appendChild(dot);
        }
    }

    function startAutoplay() {
        stopAutoplay();
        if (slides.length <= getSlidesPerView()) return; // kayacak yer yoksa otomatik ilerletme
        autoTimer = window.setInterval(() => {
            if (document.hidden) return; // sekme arka plandaysa boşuna çalışmasın
            next();
        }, intervalMs);
    }

    function stopAutoplay() {
        if (autoTimer) {
            window.clearInterval(autoTimer);
            autoTimer = null;
        }
    }

    function restartAutoplay() {
        stopAutoplay();
        startAutoplay();
    }

    // ---- Ok butonları ----
    if (prevBtn) prevBtn.addEventListener("click", prev);
    if (nextBtn) nextBtn.addEventListener("click", next);

    // ---- Hover'da durdur ----
    root.addEventListener("mouseenter", stopAutoplay);
    root.addEventListener("mouseleave", startAutoplay);

    // ---- Dokunmatik / mouse sürükleme (swipe) ----
    function onPointerDown(e) {
        isPointerDown = true;
        startX = "touches" in e ? e.touches[0].clientX : e.clientX;
        const matrix = new DOMMatrixReadOnly(window.getComputedStyle(track).transform);
        startTranslate = matrix.m41;
        stopAutoplay();
    }

    function onPointerMove(e) {
        if (!isPointerDown) return;
        const x = "touches" in e ? e.touches[0].clientX : e.clientX;
        const delta = x - startX;
        track.style.transform = `translateX(${startTranslate + delta}px)`;
    }

    function onPointerUp(e) {
        if (!isPointerDown) return;
        isPointerDown = false;
        const x = "changedTouches" in e ? e.changedTouches[0].clientX : e.clientX;
        const delta = x - startX;
        const threshold = 50;
        if (delta < -threshold) next();
        else if (delta > threshold) prev();
        else goTo(currentIndex); // eşiği geçmediyse yerine geri yasla
        startAutoplay();
    }

    viewport.addEventListener("touchstart", onPointerDown, { passive: true });
    viewport.addEventListener("touchmove", onPointerMove, { passive: true });
    viewport.addEventListener("touchend", onPointerUp);
    viewport.addEventListener("mousedown", onPointerDown);
    window.addEventListener("mousemove", onPointerMove);
    window.addEventListener("mouseup", onPointerUp);

    // ---- Pencere yeniden boyutlanınca konumu düzelt ----
    let resizeTimer = null;
    window.addEventListener("resize", () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => goTo(currentIndex, { silent: true }), 150);
    });

    // ---- İlk kurulum ----
    renderDots();
    startAutoplay();

    return { goTo, next, prev, stopAutoplay, startAutoplay };
}