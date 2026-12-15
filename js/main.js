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

  initStickyCta();
  initExternalLinks();
})();
