# 配信

main に入った web・samples が本番に出て、web を変える PR には preview が付く。

## Requirements

owner と合意した要件はまだ無い。下は #3 の本文が変えると言う振る舞い。

## Sub-features

- `deploy-same` は、コードが同じなら deploy しても画面が変わらないこと
- `deploy-main` は、main に入った web・samples が本番に出ること
- `preview` は、web を変える PR に `pr-<番号>.fudoki.dev` が付き、push で更新されること
- `cleanup` は、PR を閉じると preview が消えること

## How to get to it (user POV)

- PR を main に merge する
- web を変える PR を出す、push する、閉じる

## Driving it with gh・curl

Preconditions: `gh` で repo を読める。`bun run build` が済んでいる。

- **deploy-same** merge の前に `scripts/compare-live.ts` を流す。exit 0
- **deploy-main** merge の後に `gh run list -w deploy-web.yml -L 1` と `gh run list -w deploy-samples.yml -L 1` を見る。どちらも merge commit で success。log の `bun run zaraz` が成功し、main の build で `scripts/compare-live.ts` が exit 0。データの頁と入口の頁が本番で開く
- **preview** `gh run list -w deploy-preview-web.yml` が PR の head で success。PR の preview のコメントは1つで、push のたびに同じコメントが更新される。URL は Access の login へ 302
- **cleanup** PR を閉じた後に `gh run list -w cleanup-preview-web.yml -L 1` が success。log に `Preview not found` が無い

## Gotchas

- 本番の Zaraz と route の権限は preview では使わない。最初の `deploy-main` でしか分からない
- 後片付けは preview が無くても success になる。消えたことは log で確かめる
- fudoki の `deploy-web.yml` が残る間は、API の deploy の後に fudoki の古い web が出る。`deploy-main` は fudoki の deploy が動いていない時に確かめる
