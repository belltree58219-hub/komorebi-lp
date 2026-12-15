/*
 * 外部サービスの接続設定
 * 空欄（""）の機能は「未接続」のデモ表示になります。
 */
window.KOMOREBI_CONFIG = {
  // LINE公式アカウントの友だち追加URL。空欄なら line.html（画面イメージ）を開きます
  lineUrl: "",

  // 朝食レシピ集PDFのURL（例："files/recipe.pdf"）
  recipePdfUrl: "",

  // 郵便番号検索API。"{zip}" が7桁の番号に置き換わります
  // 応答形式は { results: [{ address1, address2, address3 }] } を想定（js/form.js の lookupAddress）
  zipApiUrl: "",

  // 注文受付API（決済・完了メール送信を行うサーバー）。空欄ならデモ動作です
  orderApiUrl: "orderApiUrl: "https://script.google.com/macros/s/AKfycbw2DkASpD8Nj8Nf936SbCy1Aa_zRVroaPCaglzGSrk5Uv6yP8ym-hcWDjqxyGlIJ4ekKg/exec","
};
