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

  /* ---- FVの背景スライド（ゆっくりしたフェード・自動再生。動きを減らす設定では切り替えない） ---- */
  function initFvSlider() {
    var root = document.querySelector("[data-fv-slider]");
    if (!root) return;
    var slides = Array.prototype.slice.call(root.querySelectorAll(".fv__slide"));
    if (slides.length < 2) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var INTERVAL = 6500, FADE = 2000;
    var cur = 0, busy = false, timer = null;

    function ready(img) {
      if (img.complete && img.naturalWidth) return Promise.resolve();
      return new Promise(function (res) { img.addEventListener("load", res); img.addEventListener("error", res); });
    }
    function next() {
      if (busy || document.hidden) return;
      var to = (cur + 1) % slides.length;
      var from = slides[cur], incoming = slides[to];
      busy = true;
      incoming.classList.add("is-next");
      void incoming.offsetWidth;            // 初期状態（透明）を確定してからフェードイン
      incoming.classList.add("is-on");
      setTimeout(function () {              // 完全に重なってから前の画像を外す（背景色が透けてちらつかない）
        incoming.classList.remove("is-next", "is-on");
        incoming.classList.add("is-active");
        from.classList.remove("is-active");
        cur = to; busy = false;
      }, FADE + 80);
    }
    // すべての画像を読み込み終えてから開始（途中で空白が出ない）
    Promise.all(slides.map(function (s) { return ready(s.querySelector("img")); })).then(function () {
      timer = setInterval(next, INTERVAL);
    });
  }

  /* ---- フッターのダミーリンク（課題用）はページを移動させない ---- */
  function initDummyLinks() {
    document.querySelectorAll('.footer__sns a[aria-disabled="true"]').forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); });
    });
  }

  initStickyCta();
  initDummyLinks();
  initExternalLinks();
  initReveal();
  initFvSlider();
})();
