/* 全ページ共通の処理 */
(function () {
  "use strict";
  var config = window.KOMOREBI_CONFIG || {};

  /* ---- 固定CTAの高さを実測して、余白とFVの高さに反映 ---- */
  function initStickyCta() {
    var bar = document.querySelector(".sticky-cta");
    if (!bar) return;
    function update() {
      document.documentElement.style.setProperty("--cta-h", bar.offsetHeight + "px");
    }
    update();
    window.addEventListener("resize", update);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
  }

  /* ---- LINE・PDFのリンク差し替え ---- */
  function initExternalLinks() {
    if (config.lineUrl) {
      document.querySelectorAll("[data-line-link]").forEach(function (a) {
        a.href = config.lineUrl;
      });
    }
    var pdf = document.querySelector("[data-pdf-link]");
    if (pdf && config.recipePdfUrl) {
      pdf.disabled = false;
      pdf.textContent = "レシピ集を開く";
      pdf.addEventListener("click", function () {
        window.open(config.recipePdfUrl, "_blank", "noopener");
      });
    }
  }

  /* ---- スクロール時のやわらかい表示（トップページのみ・動きを減らす設定では何もしない） ---- */
  function initReveal() {
    if (!document.getElementById("empathy")) return;
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var targets = [];
    function add(sel, step) {
      document.querySelectorAll(sel).forEach(function (el, i) {
        el.style.setProperty("--d", (i * step).toFixed(2) + "s");
        targets.push(el);
      });
    }
    add("#empathy h2", 0);
    add("#empathy .timeline li", 0.15);
    add("#empathy .bridge", 0);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    targets.forEach(function (el) {
      // すでに画面内にあるものは動かさず、そのまま表示する
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
      el.classList.add("reveal");
      io.observe(el);
    });
  }

  initStickyCta();
  initExternalLinks();
  initReveal();
})();
