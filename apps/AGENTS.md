# apps

公開面のうち、`fiscal/`（fudoki.dev）と `samples/`（小さなサンプル）。どちらも Cloudflare Workers で、設定は各 `void.config.ts`。画面の規範は [DESIGN.md](../DESIGN.md)、自治体の頁の作りは `.agents/skills/fiscal-app/` にある。

## fiscal（`@fudoki/fiscal`）

- 風土記の記録は、fudoki の apps/api の内部の RPC（entrypoint `Fiscal`）を Service Binding で呼んで読む。公開の REST・MCP は、ブラウザからも呼ばない
- データを持つ binding（D1・KV・R2）は足さない。外部から引く人口と財政の統計は `sync-data:*` で JSON にして repo に入れ、fiscal と一緒に配る
- トップページの自治体の一覧と資料の数、`/sitemap.xml` の自治体の頁は、build のときに公開中の `/data/coverage.json` を1度読んで入れる。読めなければ build が止まる。収録が増えた分は、次の deploy で出る。読み先を壊して出すと次の build が通らないので、先に前の版へ戻す
- 事業の sitemap（`/sitemap-projects.xml` と `/jurisdictions/<code>/sitemap.xml`）は、本番に出す build（`deploy`）のときだけ、公開中の `/data/jurisdictions/<code>/sitemap-projects.json` を自治体ごとに1つずつ読み、静的な file にして配る（`scripts/project-sitemaps.ts`）。開かれても Worker と API を通らない。読めなければ deploy が止まる。重い検索なので、PR の build と preview では作らない
- 操作の型は、`bun run --cwd apps/fiscal api-types` で公開の OpenAPI を取り直して写しを上書きし、そこから作る。ずれは検査で分からないので、API に足す → fiscal を写しごと直して出す → API から消す、の順で変える
- 事業評価の資料の文字（`get_evaluation_sheet_text`）は AI にだけ渡し、画面には出さない
- AI との会話は、サーバーのどこにも保存しない。画面の履歴は、利用者のブラウザの sessionStorage だけに置く
- CSP が inline の script を許すのは、色の切り替えと service worker の登録を head に inline で入れるため
- `build:brand` でロゴを変えたら、`public/` の `mark`・`wordmark`・`logo`（`-dark` も）と `favicon.svg` を fudoki の `apps/docs/public/` へ写す。`favicon.svg` は `apps/api/src/` へも写す

## samples（`@fudoki/samples`）

一つの問いに絞って見せる。サンプルごとに repo や Worker を分けず、1つの Worker `fudoki-samples` から `fudoki.dev/<name>` に出す（yuito）。fiscal に畳まないのは、サンプルの deploy で fiscal の頁のキャッシュを捨てないため。

- 頁は `pages/<name>/`、ほかのコードは `<name>/` に置く。root の layout は無いので、CSS は `pages/<name>/layout.tsx` で読む
- 自分の入口を持たず、fiscal が渡す。サンプルを足したら `fiscal/middleware/01.samples.ts` の `PREFIXES` に path を足す
- データは fiscal から Service Binding で読む。手元の `vite dev` は公開の fudoki.dev を読むので、fiscal 側の変更は deploy するまで出ない
- fiscal と共有するコードは `packages/compare` だけに置く。色・字の token は fiscal の `tokens.css` から写し、void・cf の版も fiscal に揃える
- fiscal の `/api/jurisdictions*`・紋章・レシートの画像（spending）と `/data/compare-map.json`（compare）の path や形を変えるときは、サンプルも直す
- spending に入れた月給は保存・送信せず、URL とシェアにも載せない

## 配信

- main に入ると、変わった app だけが deploy される
- fiscal の deploy は2段で、前の版の頁に新しい版の CSS・JS を足して出し、2分待ってから新しい頁に替える（`apps/fiscal/scripts/deploy.ts`）
- fiscal を変える PR（fork と Dependabot は除く）は、Cloudflare Access の後ろの `pr-<番号>.fudoki.dev` に出る
- fiscal の PR は、その preview を home repo の `verify-apps-fiscal` skill で確かめる
- CI の `cf deploy` は、Cloudflare 側とコードの設定に差があると止まる。binding などを変えたら、最初の1回は手元で差分を確かめて出す
- deploy の token は fiscal・samples 専用で、権限は Worker `fudoki` の Admin（preview の削除に要る）と `fudoki-samples` の Editor、zone `fudoki.dev` の Workers Routes と Zaraz の Edit
