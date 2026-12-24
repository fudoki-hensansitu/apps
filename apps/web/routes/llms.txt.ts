import { defineHandler } from 'void'
import { DOCS } from '../nav/links'
import { siteGuide } from '../server/site-guide'

const ORIGIN = 'https://fudoki.dev'

const TEXT = `# 風土記

> まちの営みの記録。自治体が決めたこと、進めている事業、議会で話されていることを、事業の単位まで出典と並べて見せるサイト。同じ記録を、全国同じ形で MCP と REST から配っています。

## Docs

- [風土記 Docs の llms.txt](${DOCS}/llms.txt): MCP・REST の使い方と、データの読み方の一覧
- [MCP サーバー](${DOCS}/mcp): AI クライアントに登録して、自治体の歳出・事業評価・予算案を引く
- [REST API](${DOCS}/rest): https://api.fudoki.dev に JSON で問い合わせる
- [利用規約](${DOCS}/terms): データを使うときの条件

## Pages

${siteGuide(ORIGIN)}
- [sitemap](${ORIGIN}/sitemap.xml): 頁の一覧
`

export const GET = defineHandler(() => new Response(TEXT, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } }))
