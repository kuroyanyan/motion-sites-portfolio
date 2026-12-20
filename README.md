# motion-sites-portfolio

スクロールアニメーションを使った Web サイトの作例集（自主制作・架空の店舗/ブランド）。

- `index.html` … 作例一覧（ポートフォリオ）
- `cafe/` … 自家焙煎カフェ「ソラノネ珈琲焙煎所」
- `wedding/` … 海辺の結婚式場「LUMIÈRE TERRACE」
- `apparel/` … アパレルブランド「UTSUROI」
- `assets/` … 共通の CSS / JS（`motion-kit.js` が文言の差し込みとアニメーションを担当）

## 文言の変え方
各サイトの `content.js` を書きかえるだけで、ページの文章が変わります（HTML/CSS は触らなくて OK）。
画像を差しかえるときは `img/` に同じ名前（`xxx-sm.webp` / `xxx-lg.webp`）で置きます。

## 技術
静的 HTML / CSS / バニラ JS + GSAP ScrollTrigger（CDN）。WebP 画像・遅延読み込み・`prefers-reduced-motion` 対応。
ビルド不要なので、どのレンタルサーバー / GitHub Pages にもそのまま置けます。
