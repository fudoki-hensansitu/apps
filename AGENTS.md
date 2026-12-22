# apps

風土記の記録を使う web アプリ（web・samples）を置く repo。記録そのものと、それを配る側（pipeline・api・docs）は [fudoki](https://github.com/fudoki-hensansitu/fudoki) が持ち、アプリは配られた記録を使う側に立つ。

今は土台だけで、アプリのコードは fudoki の `apps/web`・`apps/samples` にある。移植が済むまで、変更は fudoki で行い、ここに同じコードを書き始めない。

風土記の目的・用語の正本は [fudoki の AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/AGENTS.md)、アプリの制約の正本は移植まで [fudoki の apps/AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/apps/AGENTS.md)。

## 配置

- app は `apps/<name>/`、複数の app が使うコードは `packages/<name>/` に置く。app どうしでは import しない。fudoki と同じ深さなので、apps から packages への相対 import を書き換えずに移せる
- package 名は `@fudoki/<name>` にする。root の script はこの名前で全 package を回す
- 依存の版を複数の package で揃えるときは root の `catalog:` に置く

## 移植の前に決めること

移植が済んだらこの節を消す。

- **api の RPC の型**: web は api の内部の RPC を Service Binding（`WEB`・`SOURCES`）で呼ぶ。呼び出しは repo が分かれても動くが、型は `@fudoki/api/rpc` から import している。型をどう渡すか。`apps/web/server/jurisdiction.test.ts` は api の表と入力の定義も読むので、外す
- **deploy の順序**: fudoki の `deploy-web` は api の変更を待ってから web を出す。repo が分かれると順序を保証できないので、RPC の変更は古い web が動く形で先に api へ入れる
- **api と web の両方が使う定義**: `packages/fiscal` の `codes.ts`・`names.ts`・`suggestions.ts`。正本は api のある fudoki に置き、どう渡すか
- **自治体と節のマスタ**: web は `packages/jurisdictions/jurisdictions.json`（URL の slug と名称）と `packages/fiscal/setsu-master.ts`（節の名称）を直接読む。api から受け取る形に変えれば、共有しなくて済む
- **アプリだけが使う定義**: `packages/fiscal` の `compare.ts`・`domains.ts`・`cofog-words.ts` は一緒に移す。もとになる `cofog-master.ts` は pipeline も seed の生成に使う
- **deploy の切り替え**: 同じ Worker を2つの repo から deploy しないよう、fudoki の deploy workflow を止めてからこちらを動かす。web の D1（`fudoki-web`）の migration も一緒に移す。GitHub secret と fnox の鍵はこの repo 用に用意する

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
