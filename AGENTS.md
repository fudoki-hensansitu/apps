# apps

風土記の記録を使う web アプリ（web・samples）を置く repo。記録そのものと、それを配る側（pipeline・api・docs）は [fudoki](https://github.com/fudoki-hensansitu/fudoki) が持ち、アプリはほかの利用者と同じ公開の API で記録を使う。

今は土台だけで、アプリのコードは fudoki の `apps/web`・`apps/samples` にある。移植が済むまで、変更は fudoki で行い、ここに同じコードを書き始めない。

風土記の目的・用語の正本は [fudoki の AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/AGENTS.md)、アプリの制約の正本は移植まで [fudoki の apps/AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/apps/AGENTS.md)。

## 配置

- app は `apps/<name>/`、複数の app が使うコードは `packages/<name>/` に置く。app どうしでは import しない。fudoki と同じ深さなので、apps から packages への相対 import を書き換えずに移せる
- package 名は `@fudoki/<name>` にする。root の script はこの名前で全 package を回す
- 依存の版を複数の package で揃えるときは root の `catalog:` に置く

## 移植の前に決めること

移植が済んだらこの節を消す。

- **api の呼び方**: Service Binding（`WEB`）と `@fudoki/api/rpc` の型をやめ、ほかの利用者と同じ公開の API を API キーで呼ぶ。型は公開の `openapi.json` から生成し、fudoki のコードを import しない。`apps/web/server/jurisdiction.test.ts` が読む api の表と入力の定義も外す
- **出典の頁**: web の会話は Service Binding（`SOURCES`）の `read_source_page` で事業評価の資料の頁を読む。fudoki で頁を読む公開の API（`get_evaluation_page`）を merge・deploy し、web をそちらへ切り替えてから `SOURCES` を外す
- **呼び出しの上限**: 公開の API の無料枠（1利用者あたり1日200回・1分60回）では web の呼び出し量に足りない。web のキーだけ上げるか、別の数え方にするか
- **自治体と節のマスタ**: web は `packages/jurisdictions/jurisdictions.json`（URL の slug と名称）と `packages/fiscal/setsu-master.ts`（節の名称）を直接読む。どちらも公開の API から受け取る形に変える
- **api と web の両方が使う定義**: `packages/fiscal` の `codes.ts`・`names.ts`・`suggestions.ts`。どれも公開の API の形なので、`openapi.json` から求まるものは生成し、残りは web が自分で持つ
- **アプリだけが使う定義**: `packages/fiscal` の `compare.ts` は一緒に移す。COFOG の分類は web で使わないので、`cofog-master.ts` は fudoki に残す
- **deploy の切り替え**: 同じ Worker を2つの repo から deploy しないよう、fudoki の `deploy-web.yml` と `deploy-samples.yml` を止めてからこちらを動かす。`deploy-api.yml` と `deploy-docs.yml` は fudoki に残す。web の D1（`fudoki-web`）の migration も一緒に移す。GitHub secret と fnox の鍵はこの repo 用に用意する

## セットアップ

ツールは mise で管理している。

```bash
mise install
bun install
```

`bun run typecheck`・`bun run lint`・`bun run test` は全 package の同名の script を回す。package が無い間は失敗する。

依存は exact ピン留めにし、公開から7日未満の版は `bunfig.toml`（`minimumReleaseAge`）で解決から外す。セキュリティ修正は cooldown の例外として直ちに入れ、例外を解除できる日時を PR 本文に書く。

コードにコメントを書かない。理由は PR 本文と commit message に書く。

## 技術スタック

Bun workspaces と TypeScript。
