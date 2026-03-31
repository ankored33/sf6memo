# SF6 Memo (PWA)

スマホ向けのスト6メモアプリです。ブラウザで動き、ホーム画面に追加するとアプリのように使えます。

## 機能

- キャラ別メモ
- カテゴリ（フレーム・その他）
- オフライン利用（Service Worker）
- JSON ファイル保存（`data/notes.json`）

## 起動

```bash
python3 scripts/dev_server.py --port 8080
```

ブラウザで `http://localhost:8080` を開いてください。

## スマホで使う

同一LAN上でPCのIPを使ってアクセスし、ブラウザの「ホーム画面に追加」を実行してください。

## データ

- メモ本体は `data/notes.json` に保存されます。
- 初回起動時、既存の `localStorage` (`sf6memo_v1`) にメモがあり、JSON が空なら自動移行します。
- 別 PC でも同じリポジトリの `data/notes.json` を使えば内容を共有できます。
