/*
 * 外部サービスの接続設定
 * 空欄（""）の機能は「未接続」のデモ表示になります。
 */
window.KOMOREBI_CONFIG = {
  // LINE公式アカウントの友だち追加URL。空欄なら line.html（画面イメージ）を開きます
  lineUrl: "",

  // 朝食レシピ集PDFのURL（例："files/recipe.pdf"）
  recipePdfUrl: "files/komorebi-recipe.pdf",

  // 郵便番号検索API。"{zip}" が7桁の番号に置き換わります
  // 応答形式は { results: [{ address1, address2, address3 }] } を想定（js/form.js の lookupAddress）
  zipApiUrl: "",

  // 注文受付API（Google Apps Script ウェブアプリのURL。https://script.google.com/macros/s/＿＿＿/exec の形）
  // 必ず「/exec」で終わるURLを入れてください。空欄の間は送信できず、完了画面にも進みません。
  orderApiUrl: "https://script.google.com/macros/s/AKfycbw2DkASpD8Nj8Nf936SbCy1Aa_zRVroaPCaglzGSrk5Uv6yP8ym-hcWDjqxyGlIJ4ekKg/exec"
};
