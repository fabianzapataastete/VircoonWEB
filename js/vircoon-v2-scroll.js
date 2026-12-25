/* VIRCOON V2 — entrada editorial al recorrer las secciones.
   Independiente de los carruseles, fondos y reproducción de videos. */
(function () {
  "use strict";

  function initScrollTransitions() {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !("IntersectionObserver" in window)) return;

    var selectors = [
      ".trust-strip > p", ".trust-strip .trust-carousel",
      ".product-teaser > div",
      ".section-heading", ".capability-grid > .capability-card", ".section-action",
      ".stats-heading", ".stats-grid > article",
      ".testimonials-top", ".testimonial-viewport",
      ".video-band .video-content",
      ".cta-panel > div", ".cta-panel > a",
      ".services-grid > .service-card", ".process > div", ".process ol > li",
      ".product-showcase .product-copy", ".product-showcase .product-media",
      ".product-showcase .product-statement",
      ".project-list .project-copy", ".project-list .project-visual",
      "footer > .footer-brand", "footer > p", "footer > div"
    ];

    var elements = Array.from(document.querySelectorAll(selectors.join(",")))
      .filter(function (element) {
        var section = element.closest("main section, footer");
        return section && !section.matches(".hero, .page-hero, .contact-layout");
      });

    if (!elements.length) return;

    var pending = new Set();
    var groups = new Map();
    function clear(element) {
      element.classList.remove("vircoon-scroll-pending", "vircoon-scroll-entering");
      element.style.removeProperty("--vircoon-scroll-delay");
      pending.delete(element);
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el);
        el.classList.remove("vircoon-scroll-pending");
        el.classList.add("vircoon-scroll-entering");
        var delay = parseInt(el.style.getPropertyValue("--vircoon-scroll-delay"), 10) || 0;
        var finished = false;
        function done(event) {
          if (event && event.animationName !== "vircoon-scroll-reveal") return;
          if (finished) return;
          finished = true;
          el.removeEventListener("animationend", done);
          clear(el);
        }
        el.addEventListener("animationend", done);
        window.setTimeout(done, 1050 + delay);
      });
    }, { root: null, rootMargin: "0px 0px -7% 0px", threshold: 0.035 });

    elements.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0 || rect.top <= window.innerHeight * 0.96) return;

      var group = el.closest(".capability-grid, .services-grid, .stats-grid, .process ol") ||
                  el.closest("section, footer");
      var index = groups.get(group) || 0;
      groups.set(group, index + 1);
      el.style.setProperty("--vircoon-scroll-delay", Math.min(index, 3) * 75 + "ms");
      el.classList.add("vircoon-scroll-pending");
      pending.add(el);
      observer.observe(el);
    });

    function showEverything() {
      observer.disconnect();
      Array.from(pending).forEach(clear);
    }

    reduce.addEventListener && reduce.addEventListener("change", function (event) {
      if (event.matches) showEverything();
    });

    /* Un enlace directo, Tab o búsqueda no deben dejar contenido oculto. */
    document.addEventListener("focusin", function (event) {
      var el = event.target.closest(".vircoon-scroll-pending");
      if (el) { observer.unobserve(el); clear(el); }
    });
    window.addEventListener("hashchange", function () {
      var target;
      try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) {}
      if (!target) return;
      Array.from(pending).forEach(function (el) {
        if (target === el || target.contains(el) || el.contains(target)) {
          observer.unobserve(el);
          clear(el);
        }
      });
    });
    window.addEventListener("beforeprint", showEverything);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScrollTransitions, { once: true });
  } else {
    initScrollTransitions();
  }
})();