# こもれび - KOMOREBI 定期購入LP（SP・タブレット・PC対応）

HTML5 / CSS3 / Vanilla JavaScript のみで作成。フレームワーク・外部ライブラリは使っていません
（Webフォントのみ Google Fonts を読み込みます。オフライン時は端末の標準フォントになります）。

## 開き方
VS Code でこのフォルダを開き、Live Server で index.html を表示してください。
index.html のダブルクリックでも開けますが、ブラウザによっては確認画面へ入力内容を引き継げない場合があります。

## 画面幅ごとの表示（css/style.css）
- 599px以下：スマートフォン版
- 600〜1023px：タブレット版（高さ500px未満の横向きスマホはスマホ版）
- 1024px以上：PC版

## ファーストビュー（3枚のスライド）
背景の写真3枚を、約6.5秒ごとに約2秒のクロスフェードで切り替えます。コピー・価格欄・申込ボタンは固定です。
端末の「視差効果を減らす」設定のときは切り替えず、1枚目のみを表示します。

| 順番 | 内容 | 横長画像 | スマホ向け画像 |
|---|---|---|---|
| 1枚目 | 商品 | images/fv-wide.jpg | images/fv-mobile.jpg（599px以下は背景を広げた fv-mobile-bg.jpg） |
| 2枚目 | 果樹園 | images/fv-slide2-wide.jpg | images/fv-slide2-mobile.jpg |
| 3枚目 | 女性 | images/fv-slide3-wide.jpg | images/fv-slide3-mobile.jpg |

横長画像は1024px以上で使います（2・3枚目は、600px以上かつ高さ500px以上の画面でも使います）。
スマホ版の写真の高さは、画面の高さから下部の申込ボタンを引いた高さに合わせます。

## ファイル
- index.html … LP本体　/ form.html … 入力　/ confirm.html … 最終確認　/ complete.html … 完了
- mail.html … 完了メールのテンプレート　/ line.html … 友だち追加後の画面
- legal.html … 特商法表記　/ privacy.html・terms.html … 仮ページ
- css/style.css … 役割ごとに番号付きの見出しで整理
- complete.html?preview=line … LINE案内だけを確認するプレビュー（申し込み不要）
- js/config.js … 外部サービスの接続設定　/ js/main.js … 共通　/ js/form.js … フォーム〜完了

## 公開前に接続・差し替えるもの
| 対象 | 場所 |
|---|---|
| LINE友だち追加URL | js/config.js `lineUrl`（完了メールは実URLを直接記載） |
| レシピ集PDF | files/komorebi-recipe.pdf（課題用サンプル。js/config.js `recipePdfUrl` 設定済み）。実配布前に監修者の確認が必要 |
| 郵便番号検索API | js/config.js `zipApiUrl`（応答が zipcloud 形式ならURL指定のみ） |
| 注文受付（Googleスプレッドシート登録） | js/config.js `orderApiUrl`（GASの /exec URL）、js/form.js `sendOrder`。GAS側のコードは gas/Code.gs（別納品） |
| カード入力欄・Amazon Pay | form.html の `.psp`（決済代行会社の部品に置き換え） |
| 栄養成分表示（熱量・たんぱく質・脂質・炭水化物・食塩相当量） | index.html の `.nf` 表。**課題用の仮設定**（実際の商品には使用不可）。正式な分析値に差し替え |
| プライバシーポリシー・利用規約 | privacy.html / terms.html |
| 公式サイト・SNSのURL | index.html のフッター（現在はダミー） |
| デモの注意書き | `class="demo-note"`：未接続時や仮ページの説明（実際に公開する場合に見直し）。`class="site-note"`：入力・確認・完了画面の「制作課題用デモ」表示（接続後も表示） |

## アニメーション（ごく控えめ）
- FVの背景写真のクロスフェード（上記「ファーストビュー」）、FVのコピーと価格欄のやわらかい表示、共感セクションのスクロール表示、Q&Aの開閉、CTAボタンの反応。css/style.css 末尾と js/main.js の `initReveal` に集約
- 端末の「視差効果を減らす」設定、またはJS無効のときは、すべて動かさず最初から表示
- 動きを外したいときは、style.css 末尾の「アニメーション」ブロックを削除

## LINE案内画面の運用（課題用）
- お届け日の変更・休止、解約は、下部メニューから mailto（メール作成画面）で連絡。自動システムやマイページはなし
- 宛先は課題資料の架空アドレス（support@komorebi-lab.example）で、実際には届きません。実アドレスは本番前に差し替え（line.html のリンク）

## 注意
- 注文APIが未設定・通信失敗・GASがエラーを返したときは、完了画面へ進まずエラーを表示します（登録成功を確認できたときだけ完了）。
- 制作課題用の架空の商品です。実際の販売・申込受付は行いません。実際の個人情報は入力しないでください。
- 決済・メール送信は行いません（送信した内容がスプレッドシートに登録されるだけです）。テスト時は架空の情報を使ってください。
- 住所は直接入力します（郵便番号検索は js/config.js `zipApiUrl` が未設定のため動きません）。
- 入力内容はブラウザ内（sessionStorage）に一時保存します。カード情報は保存しません。
