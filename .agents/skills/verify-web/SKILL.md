---
name: verify-web
description: fudoki.dev（apps/web）と、web が渡す apps/samples の頁を、起動して利用者と同じ経路で確かめる手順。web・samples の変更や deploy の workflow の変更を merge する前後に、動くことの証拠を取るときに使う。
---

# verify-web

対象は web の画面。samples（`/spending`・`/compare`）は web が渡すので、公開の URL は同じ `fudoki.dev` になる。何を確かめるかは [features/README.md](features/README.md) から選ぶ。

## Launch

空の状態から:

```bash
export MISE_TRUSTED_CONFIG_PATHS=$PWD
bun install --frozen-lockfile
bun run --cwd apps/web dev -- --port 5199 --strictPort
```

`curl -s -o /dev/null -w '%{http_code}' http://localhost:5199/` が 200 を返せば使える。ログインも seed も要らない。会話は 503、自治体のデータの頁は出ない。データの頁は preview か本番で見る。

samples は `bun run --cwd apps/samples dev -- --port 5198 --strictPort` で立ち、公開の fudoki.dev を読む。

## Doctor

`curl -s http://localhost:5199/manifest.webmanifest` が JSON を返すこと。`--strictPort` なので、port が使われていれば起動が失敗する。その port の process は自分のものではないので、別の番号で立てる。

## Drive

- 頁の応答: `curl -s -H 'Accept: text/html' -w '%{http_code}' <URL>`
- 画面: `chromium --headless --window-size=1280,900 --virtual-time-budget=8000 --screenshot=<file> <URL>`
- 本番の版: build した後に `.agents/skills/verify-web/scripts/compare-live.ts`。公開中の頁が読む JS・CSS を、手元の build と、file 名の hash と build の番号を除いて比べる。違えば exit 1

## Evidence

screenshot と出力は worktree の外（`~/.cache/verify-web/<PR 番号>/`）に置き、要点を PR のコメントに書く。file が出来たことでなく、開いて中身を見る。workflow は、run の結論に加えて、deploy した先の応答も確かめる。

## Cleanup

起動したときの PID を止める。名前で kill しない。証拠は残す。
