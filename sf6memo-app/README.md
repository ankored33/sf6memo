# SF6 Memo (PWA)

スマホ向けのスト6メモアプリです。ブラウザで動き、ホーム画面に追加するとアプリのように使えます。

## 機能

- キャラ別メモ
- カテゴリ（立ち回り・対空・確反・起き攻め・その他）
- タグ
- 検索（本文/タイトル/タグ）
- オフライン利用（Service Worker + LocalStorage）

## 起動

```bash
cd sf6memo-app
python3 -m http.server 8080
```

ブラウザで `http://localhost:8080` を開いてください。

## スマホで使う

同一LAN上でPCのIPを使ってアクセスし、ブラウザの「ホーム画面に追加」を実行してください。

## データ

- 端末ブラウザの `localStorage` に保存されます。
- キー: `sf6memo_v1`

