# apps

公開面のうち、web（fudoki.dev）と、`samples/` の小さなサンプル（まとめて1つの Worker）。どちらも Cloudflare Workers。

## web（`@fudoki/web`）

- 頁: 風土記の入口（`/`。MCP と REST の繋ぎ方と、風土記のアプリへの導線）、町の家計簿の入口（`/fiscal`。まちを選ぶ欄と、ほかのまちの検索）、会話（`/s/:id`・`/api/*`。会話は自治体の頁の入力から始める）、自治体の頁（`/tokyo/nakano`）、`/favicon.svg`・`/robots.txt`、samples のまち比べが読む地図のデータ（`/data/compare-map.json`）。`/spending`・`/compare` などサンプルの path は samples へ渡す（下の samples）。他は 404 で、HTML を望む要求には見つからない頁（`pages/404.tsx`、`middleware/02.site.ts` が rewrite する）を返す
- [Void](https://void.cloud/)（Vite）で build する。設定は `void.config.ts`。頁は `pages/`（layout のヘッダーを残して SPA で移る）、API・sitemap・PWA は `routes/`、ファイル（icon・録画・出典の切り抜き）は `public/`（Workers static assets）
- データは fudoki の apps/api の内部の RPC（entrypoint `Web`）を Service Binding で呼んで読む（`server/fudoki-api.ts`）。公開の REST・MCP は使わず、ブラウザは api.fudoki.dev を呼ばない。操作の入出力の型（`server/api-types.ts`）は、公開の OpenAPI の写し（`server/openapi.json`）から `bun run --cwd apps/web api-types` で写しごと書き出す（引数なしは公開中の文書を読む）。写しが公開中の文書とずれても検査では分からないので、API を変えるときは、API に足す → web を写しごと直して出す → API から消す、の順にする
- web が持つデータの binding は、web 自身の D1 `fudoki-web`（binding `DB`。会話の保存と、外部サービスから引く参照データ）だけ
- 会話: 自治体の頁の入力 → Turnstile → `/s/:id`。`server/` が Workers AI に、内部の RPC を包んだ tool（`server/assistant-tools.ts`）と web の tool（人口・財政の指標・許可したドメインの頁を読む `fetch_page`）を渡す。MCP は使わない。事業評価の資料の頁の文字（`get_evaluation_sheet_text`）は AI にだけ渡し、画面と保存には出さない（`server/evaluation-sheet-text.ts`）。構成・上限・手で設定するもの・集計の SQL は `web/README.md`
- 自治体の OG 画像は `/jurisdictions/<code>/og.png` を Worker が頁と同じデータから描く（`server/og-render.ts`）
- 自治体の頁の loader は最初の画面に要る分だけを await し、評価シート・お金のかかる事業・流れの図の節は Void の `defer` で同じ応答の後ろに流し、画面は使う部分だけを Suspense と `use()` で待つ（defer の値の script に hash を付けられないので、CSP は inline の script を許す）。頁の中の操作で後から要るもの（事業の行の事業の ID など）だけ、ブラウザが `/api/jurisdictions/<code>/<year>/*` から読む
- brand・map の資産生成（`build:brand`・`fetch:boundaries`）はこの package の script。`build:brand` でロゴを変えたら、`public/` の `mark`・`wordmark`・`logo`（それぞれ `-dark` も）と `favicon.svg` を fudoki の `apps/docs/public/` へ、`favicon.svg` を `apps/api/src/` へも写す
- `web/server/availability.test.ts` が配るファイルと PWA の繋ぎを確かめる
- DESIGN.md・自治体の頁の作り・都市像の集め方は `.agents/skills/web-app/`

## samples（`apps/samples`）

風土記のデータを一つの問いに絞って見せる小さなサンプル。サンプルを足すたびに repo を作らず（2026-11-22 yuito）、Worker も分けない（2026-11-23 yuito）。全サンプルで1つの Void アプリ（package `@fudoki/samples`、Worker `fudoki-samples`）にし、配信はドメインを分けず `fudoki.dev/<name>`（2026-11-22 yuito）。

- サンプルの頁は `pages/<name>/` に置き、`pages/<name>/layout.tsx` でそのサンプルの CSS を読む（root の layout は置かないので、layout の無いサンプルは CSS が当たらない）。それ以外のコード（部品・lib・CSS）は `<name>/` に置く。サンプルどうしで共有するのは本体を読む口（`server/fudoki.ts`）と middleware（本体への中継・CSP）だけ
- 自分の入口（custom domain・workers.dev）を持たない。web の `middleware/01.samples.ts` が `/<name>` と `/samples` の下を Service Binding（`void.config.ts` の services の `SAMPLES`）でそのまま渡す。Vite の資産は `build.assetsDir` で `/samples/assets` に置く。サンプルを足したら web の middleware の `PREFIXES` に path を足す
- web に畳まず Worker を分けているのは、web の頁のキャッシュ（Workers Caching。キーに Worker の版を含む）が deploy のたびに空になるため。サンプルの deploy で本体の頁のキャッシュを捨てない（2026-11-23）
- データ（D1・KV・R2）の binding を持たず、本体の Worker（`fudoki`、web）を Service Binding で読むだけにする。手元の `vite dev` は Service Binding の先が無いので公開の fudoki.dev を読む
- web と共有するものは `packages/compare` だけに置く。web と samples は、自分の dir とこの package のほかを import しない（`tools/verify/boundaries.ts`）
- 依存は root の `catalog:` を使い、void・cf の版は web に揃える。void 1.10 の静的ファイル（`/samples/assets/*`）は `scripts/static-assets.ts` で Worker を通さないようにする

### spending

風土記のお金の切り口で、「私のお金はどこへ行った？」に絞ったサンプル（`fudoki.dev/spending`）。本体のコピーはお金を主語にせず、この見出しはお金の切り口（spending と1人あたりのレシートの共有画像）だけで使う。まちを選ぶと、最新の決算を住民1人あたりに割ったレシートが出る。月給（額面）を入れると、その人が払う住民税のうちそのまちの分を見積もり（`spending/lib/tax.ts`）、その額を款に割って刷り直す。入れた額は保存・送信せず、URL・シェアにも載せない。

- 頁: まちを選ぶ頁（`/spending`）とレシートの頁（`/spending/<自治体コード>?year=`）。path の頭は `spending/lib/fudoki.ts` の `BASE`。レシートの演出（数え上げ・紙送り・押し出された紙の three.js）は `spending/receipt/`
- 画面は同じ origin の本体の `/api/jurisdictions*`・`/jurisdictions/<code>/emblem.svg`・`receipt.png` を呼ぶ。loader は Service Binding で本体から読み（`spending/server/snapshot.ts`）、手元の `vite dev` では middleware がこれらを公開の fudoki.dev へ中継する。web がこれらの path や応答の形を変えるときは spending も直す
- 色・字の token は `spending/styles/app.css` に web の `tokens.css` から写している

### compare

まち比べ（`fudoki.dev/compare`）。東京都のまちを、1人あたりの借金・貯金や固定費の割合などの問いごとにタイル地図で塗る。一覧（`/compare`）は問いごとの小さな地図のカード、問いの頁（`/compare/<問い>?town=`）は大きな地図と選んだまちの札。web のナビからは外し、web の頁として持っていたものを 2026-11-25 にサンプルへ移した（yuito「まち比べを sample に移して sidenav から消そう」）。URL は変えず、web の sitemap にはそのまま載せる

- 問い（並び・言葉・slug）と地図のデータの形は `packages/compare` を web と共有する（web の sitemap も問いを載せる）
- 値は web が組んで `/data/compare-map.json` で返し（`apps/web/server/compare-map.ts`。決算状況調・人口とも web の D1）、loader が Service Binding で読む（`compare/server/map.ts`）。web は `/api` の下でなく CDN に1時間置ける path にしている。手元の `vite dev` は公開の fudoki.dev を読むので、web の側を変えたときは deploy の後でないと手元に出ない
- まちの札のボタンは本体のまちの頁（`https://fudoki.dev/tokyo/nakano`）へ繋ぐ
- 色・字の token（地図の濃淡 `--shade-*` を含む）は `compare/styles/app.css` に web の `tokens.css` から写している

## 配信

- web は `https://fudoki.dev/`（`web/void.config.ts`）。samples は `https://fudoki.dev/<name>`（web が渡す）。公開 web の絶対 URL（`canonical`・`og:image`）はこのドメインを指す
- main に入ると `deploy-web.yml`・`deploy-samples.yml` が、変わった app だけをデプロイする。手元の `deploy` は手動で出し直すときだけ使う。web の D1 の migration は deploy-web・deploy-preview-web が deploy の前に当てる
- web を変える PR は `deploy-preview-web.yml` が Worker Previews で `pr-<番号>.fudoki.dev` に出す（PR を閉じたら `cleanup-preview-web.yml` が消す。fork の PR は出さない）。Cloudflare Access の「fudoki previews」（宣言は `web/access/previews.json`）の後ろに置く
- deploy の token（GitHub secret の `CLOUDFLARE_API_TOKEN`）は web・samples 専用。権限は Worker `fudoki` の Admin（preview の削除に要る）と `fudoki-samples` の Editor、D1 `fudoki-web`・`fudoki-web-preview` の書き込み、zone `fudoki.dev` の Workers Routes: Edit と Zaraz: Edit
- `cf deploy` は CI では、Cloudflare 側の設定とコードの設定に差があると中止する。binding など config を変えたら、その最初の1回だけ手元から出し、差分を確かめて上書きする
- web に風土記の記録の binding を足さない（`tools/verify/boundaries.ts`）
