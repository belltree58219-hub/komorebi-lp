/* 申込フォーム・最終確認・完了画面・完了メールの処理 */
(function () {
  "use strict";
  var config = window.KOMOREBI_CONFIG || {};
  var DRAFT_KEY = "komorebi.draft";   // 入力内容（パスワード・カード情報は保存しない）
  var ORDER_KEY = "komorebi.order";   // 完了画面で表示する内容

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

    var button = document.getElementById("submit-order");
    button.addEventListener("click", function () {
      button.disabled = true; // 二重送信を防ぐ
      sendOrder(d).then(function (result) {
        save(ORDER_KEY, {
          orderNo: result.orderNo, demo: result.demo, email: d.email,
          name: d.lastName + " " + d.firstName,
          paymentLabel: pay.label, billing: pay.billing
        });
        remove(DRAFT_KEY);
        location.href = "complete.html";
      }).catch(function () {
        button.disabled = false;
        document.getElementById("submit-error").textContent =
          "送信できませんでした。入力内容は保持されています。時間をおいて、もう一度お試しください。";
      });
    });
  }

  /*
   * 注文の送信。orderApiUrl が空欄の間はどこにも送らず、デモ用の番号を返す。
   * 本番ではサーバー側で、決済・注文番号の発行・パスワード登録・完了メール送信を行う。
   * パスワードとカード情報の受け渡しは、接続するサービスの仕様に合わせて実装すること。
   */
  function sendOrder(data) {
  if (!config.orderApiUrl) {
    return Promise.resolve({
      orderNo: "DEMO-" + String(Date.now()).slice(-8),
      demo: true
    });
  }

  const orderNo = "KOM-" +
    new Date().toISOString().slice(0, 10).replace(/-/g, "") +
    "-" + Math.random().toString(36).slice(2, 8).toUpperCase();

  const payload = Object.assign({}, data, {
    orderNo: orderNo
  });

  return fetch(config.orderApiUrl, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify(payload)
  }).then(function () {
    return {
      orderNo: orderNo,
      demo: false
    };
  });
}

  /* ---- 完了画面 ---- */
  function initComplete(root) {
    var order = load(ORDER_KEY);
    if (!order) { document.getElementById("no-order").hidden = false; return; }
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
