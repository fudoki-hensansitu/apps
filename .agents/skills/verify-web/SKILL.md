---
name: verify-web
description: apps/web（fudoki.dev）を手元で起動し、利用者の画面で振る舞いを確かめる手順と、機能ごとの確認の地図。web の変更を merge する前の確認や、画面の振る舞いの証拠を取るときに使う。
---

# verify-web

web の画面は Service Binding の先の API が無いと出ない。ここでは API の応答だけを `scripts/fixture-api.mjs` に置き換え、web のコードはそのまま動かす。何を確かめるかは [features/README.md](features/README.md) にある。

## Launch

repo root で動かす。

```bash
bun install --frozen-lockfile
mkdir -p node_modules/.cache/verify-web/tmp
export TMPDIR="$PWD/node_modules/.cache/verify-web/tmp"
NODE_OPTIONS="--import $PWD/.agents/skills/verify-web/scripts/fixture-api.mjs" bun run dev:web > node_modules/.cache/verify-web/dev.log 2>&1 &
```

port は 5173 で固定（`vite.config.ts` の `strictPort`）。2つ同時には動かせない。TMPDIR を変えるのは、`/tmp` の空きが無いと workerd が `SQLITE_IOERR` で起動しないため。

固定の応答は `scripts/fixtures.json` の事業だけに応える。web のほかの頁を確かめるときは、要る操作を `fixture-api.mjs` に足す。

### 本番の API で動かす

`NODE_OPTIONS` を外すと、公開の MCP（`api.fudoki.dev/mcp`）を key 無しで読む。上限は1つの IP で1分 60 回・1日 200 回。事業の頁は1回開くだけで 20 回ほど使うので、本番のデータは数頁だけにし、何度も試すのは固定の応答で行う。

## Doctor

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5173/tokyo/chiyoda/projects/1d009eea-0bee-5777-b6af-c666fc1786c5
grep -c '\[fixture-api\] get_project ok' node_modules/.cache/verify-web/dev.log
```

200 と 1 以上が出れば、固定の応答で頁が組めている。

## Drive

Orca の中では `orca` の組み込みのブラウザ（orca-cli skill）を使う。見出し・リンクの名前・URL で選び、座標や並び順に頼らない。

## Evidence

`node_modules/.cache/verify-web/` に、頁の文字、screenshot、`dev.log` を置く。git の対象外なので、残すものは PR のコメントに写す。

## Cleanup

自分が起動した `bun run dev:web` とその子の process だけを、起動したときの PID で止める。`node_modules/.cache/verify-web/` は消さない。
