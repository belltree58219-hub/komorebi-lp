/* 申込フォーム・最終確認・完了画面・完了メールの処理 */
(function () {
  "use strict";
  var config = window.KOMOREBI_CONFIG || {};
  var DRAFT_KEY = "komorebi.draft";   // 入力内容（パスワード・カード情報は保存しない）
  var ORDER_KEY = "komorebi.order";   // 完了画面で表示する内容
  var REQUEST_KEY = "komorebi.requestId"; // 二重登録防止用の申込ID

  var PAYMENTS = {
    card:   { label: "クレジットカード", billing: "各回の発送時に請求します。" },
    amazon: { label: "Amazon Pay",       billing: "各回の発送時に請求します。" },
    later:  { label: "コンビニ後払い",   billing: "商品到着後14日以内にお支払いください。" }
  };

  /* ---- 保存・読み込み ---- */
  function load(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch (e) { return null; }
  }
  function save(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function remove(key) {
    try { sessionStorage.removeItem(key); } catch (e) { /* 保存できない環境 */ }
  }

  /* ---- 入力値の整形 ---- */
  function digits(v) { return v.normalize("NFKC").replace(/[\s\-ー－‐]/g, ""); }
  function toKatakana(v) {
    return v.normalize("NFKC").replace(/[ぁ-ゖ]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) + 0x60);
    });
  }

  /* ---- 入力チェック（問題がなければ空文字） ---- */
  function required(message) {
    return function (v) { return v.trim() ? "" : message; };
  }
  function kana(message) {
    return function (v) {
      if (!v.trim()) return message;
      return /^[ァ-ヶー・\s]+$/.test(toKatakana(v).trim()) ? "" : "カタカナで入力してください。";
    };
  }
  var RULES = {
    lastName:  required("姓を入力してください。"),
    firstName: required("名を入力してください。"),
    lastKana:  kana("セイを入力してください。"),
    firstKana: kana("メイを入力してください。"),
    zip: function (v) { return /^\d{7}$/.test(digits(v)) ? "" : "郵便番号は7桁の数字で入力してください。"; },
    address: required("住所を入力してください。"),
    tel: function (v) { return /^0\d{9,10}$/.test(digits(v)) ? "" : "電話番号は10〜11桁の数字で入力してください。"; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "メールアドレスの形式で入力してください（例：sample@example.com）。"; },
    password: function (v) { return /^[A-Za-z0-9]{8,}$/.test(v) ? "" : "8文字以上の半角英数字で入力してください。"; },
    agreeTerms:   function (v, el) { return el.checked ? "" : "利用規約への同意が必要です。"; },
    agreePrivacy: function (v, el) { return el.checked ? "" : "プライバシーポリシーへの同意が必要です。"; }
  };

  /* ---- 郵便番号→住所 ---- */
  function lookupAddress(zip) {
    var url = config.zipApiUrl.replace("{zip}", encodeURIComponent(zip));
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("zip api " + res.status);
      return res.json();
    }).then(function (data) {
      var r = data && data.results && data.results[0];
      return r ? [r.address1, r.address2, r.address3].join("") : "";
    });
  }

  /* ---- 入力画面 ---- */
  function initForm(form) {
    var summary = document.getElementById("error-summary");
    var zipStatus = document.getElementById("zip-status");
    var submitted = false;
    var lastZip = "";

    function check(name) {
      var el = form.elements[name];
      var message = RULES[name](el.value, el);
      document.getElementById(name + "-error").textContent = message;
      el.setAttribute("aria-invalid", message ? "true" : "false");
      return message;
    }
    function checkAll() {
      var invalid = Object.keys(RULES).filter(function (n) { return check(n); });
      summary.hidden = invalid.length === 0;
      summary.textContent = invalid.length ? invalid.length + "か所の入力を確認してください。" : "";
      return invalid;
    }
    function showPayment() {
      var value = form.elements.payment.value;
      form.querySelectorAll("[data-pay]").forEach(function (el) { el.hidden = el.dataset.pay !== value; });
    }
    function onZip() {
      var zip = digits(form.elements.zip.value);
      if (!/^\d{7}$/.test(zip) || zip === lastZip) return;
      lastZip = zip;
      if (!config.zipApiUrl) {
        zipStatus.textContent = "住所の自動入力は未接続です。住所を直接入力してください。";
        return;
      }
      zipStatus.textContent = "住所を検索しています…";
      lookupAddress(zip).then(function (address) {
        if (zip !== digits(form.elements.zip.value)) return;
        if (!address) { zipStatus.textContent = "住所が見つかりません。直接入力してください。"; return; }
        form.elements.address.value = address;
        zipStatus.textContent = "住所を入力しました。番地を追加してください。";
        if (submitted) checkAll();
      }).catch(function () {
        lastZip = "";
        zipStatus.textContent = "住所を検索できませんでした。直接入力してください。";
      });
    }

    // 確認画面から戻ったときは入力内容を復元する（同意とパスワードは再入力）
    var draft = load(DRAFT_KEY);
    if (draft) {
      Object.keys(draft).forEach(function (name) {
        var el = form.elements[name];
        if (!el || name === "agreeTerms" || name === "agreePrivacy") return;
        if (name === "news") el.checked = draft[name];
        else el.value = draft[name];
      });
      document.querySelector('[for="password"]').parentNode.querySelector(".hint").textContent =
        "安全のためパスワードは保存していません。もう一度入力してください。";
      lastZip = digits(form.elements.zip.value);
    }
    showPayment();

    form.addEventListener("input", function (e) {
      if (e.target.name === "zip") onZip();
      if (submitted && RULES[e.target.name]) checkAll();
    });
    form.addEventListener("change", function (e) {
      if (e.target.name === "payment") showPayment();
      if (submitted && RULES[e.target.name]) checkAll();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submitted = true;
      var invalid = checkAll();
      if (invalid.length) {
        var first = form.elements[invalid[0]];
        first.focus({ preventScroll: true });
        first.scrollIntoView({ block: "center" });
        return;
      }
      var data = {};
      ["lastName", "firstName", "lastKana", "firstKana", "zip", "address", "building", "tel", "email", "payment"]
        .forEach(function (n) { data[n] = form.elements[n].value.trim(); });
      data.zip = digits(data.zip);
      data.tel = digits(data.tel);
      data.lastKana = toKatakana(data.lastKana);
      data.firstKana = toKatakana(data.firstKana);
      data.news = form.elements.news.checked;
      if (!save(DRAFT_KEY, data)) {
        summary.hidden = false;
        summary.textContent = "このブラウザでは入力内容を引き継げません。ブラウザの設定を確認してください。";
        summary.focus();
        return;
      }
      location.href = "confirm.html";
    });
  }

  /* ---- 共通の表示 ---- */
  function fill(values, attr) {
    document.querySelectorAll("[" + attr + "]").forEach(function (el) {
      var key = el.getAttribute(attr);
      if (values[key]) el.textContent = values[key];
    });
  }

  /* ---- 最終確認画面 ---- */
  function initConfirm(root) {
    var d = load(DRAFT_KEY);
    if (!d || !PAYMENTS[d.payment]) { location.replace("form.html"); return; }
    var pay = PAYMENTS[d.payment];
    var customer = [
      d.lastName + " " + d.firstName + "（" + d.lastKana + " " + d.firstKana + "）様",
      "〒" + d.zip.slice(0, 3) + "-" + d.zip.slice(3) + " " + d.address + (d.building ? " " + d.building : ""),
      "電話：" + d.tel,
      "メール：" + d.email,
      "マイページ用パスワード：入力済み（非表示）",
      "お知らせメール：" + (d.news ? "受け取る" : "受け取らない")
    ].join("\n");
    fill({ paymentLabel: pay.label, billing: pay.billing, customer: customer }, "data-out");
    root.hidden = false;

    // 接続済みの間は「デモ版です」の注意書きを隠す（README「接続後に削除」の運用と同じ）
    if (config.orderApiUrl) {
      document.querySelectorAll(".demo-note").forEach(function (el) { el.hidden = true; });
    }

    // 1回の申込につき1つのID。通信が途中で切れて再送しても、サーバー側で二重登録されない
    var requestId = load(REQUEST_KEY);
    if (!requestId) { requestId = newRequestId(); save(REQUEST_KEY, requestId); }

    var button = document.getElementById("submit-order");
    var errorBox = document.getElementById("submit-error");
    button.addEventListener("click", function () {
      if (button.disabled) return;
      button.disabled = true; // 二重送信を防ぐ
      errorBox.textContent = "";
      sendOrder(d, requestId).then(function (result) {
        save(ORDER_KEY, {
          orderNo: result.orderNo, demo: result.demo, email: d.email,
          name: d.lastName + " " + d.firstName,
          paymentLabel: pay.label, billing: pay.billing
        });
        remove(DRAFT_KEY);
        remove(REQUEST_KEY);
        location.href = "complete.html";
      }).catch(function (err) {
        console.error("[KOMOREBI] 注文の送信に失敗しました:", err);
        button.disabled = false;
        errorBox.textContent =
          "送信できませんでした。入力内容は保持されています。時間をおいて、もう一度お試しください。";
      });
    });
  }

  function newRequestId() {
    try {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    } catch (e) { /* 下の方式を使う */ }
    return "r-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  /*
   * 注文の送信（Google Apps Script ウェブアプリ → Googleスプレッドシート）。
   * ・orderApiUrl が空欄のときは「送信先なし」として失敗扱いにする（完了画面へ進まない）。
   * ・Content-Type を text/plain にして「単純リクエスト」にする。application/json だと
   *   ブラウザがCORSのプリフライト(OPTIONS)を送り、GASはOPTIONSに応答できず失敗するため。
   * ・mode:"no-cors" は使わない。応答（成功/失敗）を読めなくなるため。
   * ・サーバーが { ok:true, orderNo } を返したときだけ成功とする。
   */
  var SEND_TIMEOUT_MS = 25000;
  function sendOrder(data, requestId) {
    var url = config.orderApiUrl;
    if (!url) return Promise.reject(new Error("orderApiUrl が未設定です（js/config.js）"));
    if (/script\.google\.com\/macros\/s\//.test(url) && !/\/exec(\?.*)?$/.test(url)) {
      return Promise.reject(new Error("GASのURLが /exec で終わっていません（/dev は使えません）: " + url));
    }

    var payload = {};
    Object.keys(data).forEach(function (k) { payload[k] = data[k]; });
    payload.requestId = requestId;
    payload.submittedAt = new Date().toISOString();

    var controller = window.AbortController ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, SEND_TIMEOUT_MS) : null;

    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error("order api HTTP " + res.status);
      return res.text();
    }).then(function (text) {
      var json;
      try { json = JSON.parse(text); }
      catch (e) { throw new Error("order api の応答がJSONではありません（公開設定・URL・デプロイを確認）: " + text.slice(0, 120)); }
      if (!json || json.ok !== true) throw new Error("order api エラー: " + (json && json.error ? json.error : "ok=true ではありません"));
      if (!json.orderNo) throw new Error("orderNo がありません");
      return { orderNo: json.orderNo, demo: false };
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  /* ---- 完了画面：LINE案内の確認用プレビュー ---- */
  function isLinePreview() {
    try { return new URLSearchParams(location.search).get("preview") === "line"; }
    catch (e) { return false; }
  }
  function showLinePreview(root) {
    root.classList.add("is-preview");
    Array.prototype.forEach.call(root.children, function (el) {
      var keep = el.classList.contains("line-card") || el.hasAttribute("data-preview") ||
        el.getAttribute("href") === "index.html";
      if (keep) el.removeAttribute("hidden"); else el.setAttribute("hidden", ""); // SVGにも効くよう属性で切り替える
    });
    root.hidden = false;
  }

  /* ---- 完了画面 ---- */
  function initComplete(root) {
    var order = load(ORDER_KEY);
    if (!order) {
      // 確認用：complete.html?preview=line のときだけ、申し込み情報なしでLINE案内を表示する
      if (isLinePreview()) { showLinePreview(root); return; }
      document.getElementById("no-order").hidden = false; return;
    }
    fill(order, "data-out");
    if (!order.demo) document.querySelector("[data-demo]").hidden = true;
    root.hidden = false;
  }

  var form = document.getElementById("order-form");
  var confirmRoot = document.getElementById("confirm");
  var completeRoot = document.getElementById("complete");
  if (form) initForm(form);
  if (confirmRoot) initConfirm(confirmRoot);
  if (completeRoot) initComplete(completeRoot);
  if (document.querySelector("[data-mail]")) fill(load(ORDER_KEY) || {}, "data-mail");
})();
