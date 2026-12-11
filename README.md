# ふたりの盤上庭園 プロトタイプA

「鏡の温室」の単体版です。4×4・6×6の盤面で、同じ端末での二人対戦とCPU対戦ができます。対局開始時にランダムな位置に岩を1個置きます。

## 開発

`public/index.html` をブラウザーで開くか、リポジトリのルートで以下を実行し、[http://localhost:8000](http://localhost:8000/) を開きます。

```sh
python -m http.server 8000 --directory public
```

`public/game.js` に盤面と対局の進行、`public/garden-solver.js` にCPUの着手計算、`public/style.css` に表示のスタイルがあります。

## 公開

Cloudflare Pagesのプロジェクトは `neue-proto` です。公開ディレクトリは `public`、本番ブランチは `main` です。

```sh
npx wrangler pages deploy public --project-name neue-proto --branch main
```
