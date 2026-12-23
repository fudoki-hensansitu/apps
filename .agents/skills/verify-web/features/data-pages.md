# データの頁

自治体の頁と、samples のまち比べ・レシートを返す。

## Requirements

owner と合意した要件はまだ無い。

## Sub-features

- `town` は自治体の頁
- `spending` は1人あたりのレシートの、まちを選ぶ頁
- `compare` はまち比べ

## How to get to it (user POV)

- `https://fudoki.dev/tokyo/nakano`・`/spending`・`/compare` を開く

## Driving it with curl・chromium

Preconditions: 本番か、中を開ける preview。

- **town** `/tokyo/nakano` を開く。200 で、中野区の頁が出る
- **spending** `/spending` を開く。200 で、まちを選ぶ欄が出る
- **compare** `/compare` を開く。200 で、問いごとの地図が並ぶ

## Gotchas

- 手元の web だけでは API のデータが無く、自治体の頁は出ない
