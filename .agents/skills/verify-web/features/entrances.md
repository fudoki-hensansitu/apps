# 入口の頁

風土記の紹介と、町の家計簿の入口を返す。

## Requirements

owner と合意した要件はまだ無い。

## Sub-features

- `home` は API・MCP の紹介
- `fiscal` は町の家計簿の入口
- `not-found` は見つからない頁

## How to get to it (user POV)

- `https://fudoki.dev/` と `https://fudoki.dev/fiscal` を開く
- 無い URL を開く

## Driving it with curl・chromium

Preconditions: 手元の web が 5199 で立っている。

- **home** `/` を開く。200 で、見出しに「自治体のデータを」が出る
- **fiscal** `/fiscal` を開く。200 で、見出しに「役所の分厚い資料、読んでおきました。」が出る
- **not-found** `/nai/nai` を `Accept: text/html` で開く。404 で HTML が返る

## Gotchas

- 手元では Workers AI の認証と `WEB` binding の警告が出る。入口の頁には影響しない
- 手元の `/fiscal` の「まちを選ぶ」は「今は自治体の一覧を読み込めません」になる。一覧は preview か本番で見る
