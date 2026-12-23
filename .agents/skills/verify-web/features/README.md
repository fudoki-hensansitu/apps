# 確かめることの一覧

## 前提

- 手元は `http://localhost:5199`（[Launch](../SKILL.md)）、本番は `https://fudoki.dev`、preview は `https://pr-<番号>.fudoki.dev`
- 本番には読むだけの要求を送る。会話は始めない
- preview は Cloudflare Access の後ろにある。service token が無ければ、Access の login へ転送されることまでを確かめ、中の頁は「確かめていない」と書く

## 機能

- [入口の頁](entrances.md): `/`・`/fiscal`・404
- [データの頁](data-pages.md): 自治体の頁と samples
- [配信](delivery.md): 本番の deploy、PR の preview、後片付け
