# apps

風土記の記録を使う web アプリ（web・samples）を置く repo。記録そのものと、それを配る側（pipeline・api・docs）は [fudoki](https://github.com/fudoki-hensansitu/fudoki) が持ち、アプリは公開の API と同じ tool を Service Binding で呼んで記録を使う。

web と samples のコードの正本はこの repo で、公開中の fudoki.dev もここから出る。履歴は fudoki から引き継いだ。

風土記の目的・用語の正本は [fudoki の AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/AGENTS.md)、アプリの制約の正本は [apps/AGENTS.md](apps/AGENTS.md)、画面のデザイン規範の正本は [DESIGN.md](DESIGN.md)。commit message の `fudoki#123` は fudoki の PR を指す。

## 配置

- app は `apps/<name>/`、複数の app が使うコードは `packages/<name>/` に置く。app どうしでは import しない。package の外は package 名で import する（`tools/verify/boundaries.ts`）
- package 名は `@fudoki/<name>` にする。root の script はこの名前で全 package を回す
- 依存の版を複数の package で揃えるときは root の `catalog:` に置く

## fudoki からの移行で残っていること

済んだらこの節を消す。

- fudoki の `deploy-web.yml`・`deploy-samples.yml`・`deploy-preview-web.yml` を消し、同じ Worker を2つの repo から出さないようにする。fudoki の `deploy-web` は API の deploy の後にも動いて、fudoki に残る古い web を出す。消すまでは、この repo の `apps/web`・`apps/samples` を変えない
- preview を開く service token（`CF_ACCESS_CLIENT_ID`・`CF_ACCESS_CLIENT_SECRET`）を、この repo の fnox に置く。それまでは fudoki の `fnox.toml` にある
- fudoki から web・samples・`packages/compare` と、それを見る検査を消す

## セットアップ

ツールは mise で管理している。

```bash
mise install
bun install
```

`bun run typecheck`・`bun run lint`・`bun run test`・`bun run build` は全 package の同名の script を回す。CI（`verify.yml`）も同じものを回す。

依存は exact ピン留めにし、公開から7日未満の版は `bunfig.toml`（`minimumReleaseAge`）で解決から外す。セキュリティ修正は cooldown の例外として直ちに入れ、例外を解除できる日時を PR 本文に書く。

コードにコメントを書かない。理由は PR 本文と commit message に書く。

## 技術スタック

Bun workspaces と TypeScript。web と samples は [Void](https://void.cloud/)（Vite）で build する。
