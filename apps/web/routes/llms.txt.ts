import { defineHandler } from 'void'
import { DOCS, FISCAL, INTRO } from '../nav/links'
import { siteGuide } from '../server/site-guide'

const ORIGIN = 'https://fudoki.dev'

const TEXT = `# 風土記

> ${INTRO}同じ記録を、全国同じ形で MCP と REST から配っています。${FISCAL.description}

## Docs

- [AI に繋ぐ手順](${ORIGIN}/start.md): ChatGPT・Claude などから風土記を使えるようにする
- [風土記 Docs の llms.txt](${DOCS}/llms.txt): MCP・REST の使い方と、データの読み方の一覧
- [MCP サーバー](${DOCS}/mcp): AI クライアントに登録して、自治体の歳出・事業評価・予算案を引く
- [REST API](${DOCS}/rest): https://api.fudoki.dev に JSON で問い合わせる
- [利用規約](${DOCS}/terms): データを使うときの条件

## Pages

${siteGuide(ORIGIN)}
- [sitemap](${ORIGIN}/sitemap.xml): 頁の一覧
`

export const GET = defineHandler(() => new Response(TEXT, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } }))
