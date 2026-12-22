# apps

風土記の公開面（web・api・docs・samples）を置く repo。今は土台だけで、中身は [fudoki](https://github.com/fudoki-hensansitu/fudoki) の `apps/` にある。移植が済むまで、公開面の変更は fudoki で行い、ここに同じコードを書き始めない。

風土記の目的・用語の正本は [fudoki の AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/AGENTS.md)、公開面の制約の正本は移植まで [fudoki の apps/AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/apps/AGENTS.md)。

## 配置

- app は `apps/<name>/`、複数の app が使うコードは `packages/<name>/` に置く。app どうしでは import しない（例外は web だけで、api の内部の RPC の型と、テストで api の表・入力の定義を読む）。fudoki と同じ深さなので、apps から packages への相対 import を書き換えずに移せる
- package 名は `@fudoki/<name>` にする。root の script はこの名前で全 package を回す
- 依存の版を複数の package で揃えるときは root の `catalog:` に置く

## 移植の前に決めること

移植が済んだらこの節を消す。

- **列の契約**: `apps/api/src/shared/repository/columns.ts` は fudoki の `pipeline/dbt` の yml を直接 import し、api の deploy もその変更で起きる。repo をまたいで yml をどう渡すか
- **D1 の migration**: `apps/api/migrations`・`migrations-assembly` は api の deploy が当て、pipeline の `serving/` も読む。どちらの repo が持つか
- **pipeline と共有する定義**: `packages/fiscal` の `cofog-master.ts`・`setsu-master.ts` と `packages/jurisdictions/jurisdictions.json` は、apps と pipeline の両方が読む。正本をどちらに置き、もう一方へどう渡すか。`packages/fiscal` の残りは apps だけが使うので一緒に移す。`packages/ui` はどこからも import されていないので移さない
- **plugin の申請元**: `plugins/fudoki` は `apps/api/plugin.ts` が生成する。公式ディレクトリの申請元 repo は後から変えられず、移すと申請の出し直しになる
- **deploy の切り替え**: 同じ Worker を2つの repo から deploy しないよう、fudoki の deploy workflow を止めてからこちらを動かす。GitHub secret と fnox の鍵はこの repo 用に用意する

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
