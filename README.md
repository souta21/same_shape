# おなじカタチ

図形を、ぜんぶ同じ形のピースに分けるパズル（ブラウザで動くゲーム）。
サーバーの設定やビルドは不要で、`index.html` をブラウザで開けば遊べる。

## ファイル構成

| ファイル | 中身 | よく触る所 |
|---|---|---|
| `index.html` | 画面の骨組み・ルール説明の文・Xカード（OGP）の設定 | ルール文、タイトル、公開URL |
| `css/style.css` | 見た目 | 先頭の `:root` の色（ダークモードの色も同じ場所） |
| `js/shapes.js` | 形のあつかい・「同じ形」の判定 | `ALLOWED`（回転OK・裏返しNG のルール） |
| `js/solver.js` | 答えの数を数える（出題前に「答えは1つ」を確かめる） | 普段は触らない |
| `js/generator.js` | 問題づくり | `MODES`（難易度ごとのピース数・マス数）、飛び地の割合 `0.6` |
| `js/game.js` | 画面の動き・操作・正解判定・記録の保存 | ピースの色 `COLORS`、メッセージの文言 |
| `img/ogp.png` | X に貼ったときのカード画像（1200×630） | |

JS は上の順（shapes → solver → generator → game）で読み込む。

## 手元で確かめる

```bash
python3 -m http.server 8765
```

ブラウザで http://localhost:8765 を開く。

## 公開

GitHub Pages（`https://<ユーザー名>.github.io/onaji-katachi/`）。
ユーザー名がちがう場合は `index.html` の `og:url` と `og:image` を直す。
