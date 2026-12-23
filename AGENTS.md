# apps

風土記の記録を使う web アプリ（web・samples）を置く repo。記録そのものと、それを配る側（pipeline・api・docs）は [fudoki](https://github.com/fudoki-hensansitu/fudoki) が持ち、アプリは公開の API と同じ tool を Service Binding で呼んで記録を使う。

web と samples のコードは fudoki から履歴ごと写してある。**deploy を切り替えるまで正本は fudoki の `apps/web`・`apps/samples` で、変更は fudoki で行う。** 切り替える前に、写した後の分も取り込む。

風土記の目的・用語の正本は [fudoki の AGENTS.md](https://github.com/fudoki-hensansitu/fudoki/blob/main/AGENTS.md)、アプリの制約の正本は [apps/AGENTS.md](apps/AGENTS.md)、画面のデザイン規範の正本は [DESIGN.md](DESIGN.md)。commit message の `fudoki#123` は fudoki の PR を指す。

## 配置

- app は `apps/<name>/`、複数の app が使うコードは `packages/<name>/` に置く。app どうしでは import しない。package の外は package 名で import する（`tools/verify/boundaries.ts`）
- package 名は `@fudoki/<name>` にする。root の script はこの名前で全 package を回す
- 依存の版を複数の package で揃えるときは root の `catalog:` に置く

## deploy を切り替えるときにやること

切り替えが済んだらこの節を消す。

- fudoki の `apps/web`・`apps/samples` に後から入った分を取り込む
- GitHub secret の `CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID` をこの repo に置く。Worker の secret は Worker に付いたままなので移さない
- preview を開く service token（`CF_ACCESS_CLIENT_ID`・`CF_ACCESS_CLIENT_SECRET`）を、この repo の fnox に置く
- 同じ Worker を2つの repo から deploy しないよう、fudoki の `deploy-web.yml`・`deploy-samples.yml`・`deploy-preview-web.yml` を止めてから、こちらに同じ workflow を足して動かす。web の D1（`fudoki-web`）の migration もその workflow が当てる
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
