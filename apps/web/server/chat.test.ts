import { expect, test } from 'bun:test'
import type { UIMessage } from 'ai'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { HubScreen } from '../jurisdiction/hub/page'
import type { Env, RateLimiter } from './env'
import type { WebRpc } from './fudoki-api'
import { MAX_STEPS } from './limits'
import { fetchRoute } from './routes.testing'
import { issueSession } from './session'

const SECRET = 'test-secret'
const allow: RateLimiter = { limit: async () => ({ success: true }) }

type Inputs = { messages: { role: string; content: unknown }[]; tool_choice?: string; tools?: { function: { name: string } }[] }
type Delta = { content?: string; tool_calls?: unknown[] }

const sse = (delta: Delta, finish: string) =>
  new Response(`data: ${JSON.stringify({ choices: [{ delta, finish_reason: finish }] })}\n\ndata: [DONE]\n\n`).body!
const answer = (content: string) => sse({ content }, 'stop')
const callTool = (name: string, args: unknown, id: string) => sse({ tool_calls: [{ index: 0, id, type: 'function', function: { name, arguments: JSON.stringify(args) } }] }, 'tool_calls')

const web = (value: unknown): WebRpc => ({
  tools: async () => [{ name: 'get_expenditure', description: '', inputSchema: { type: 'object' } }],
  call: async () => ({ ok: true, value: value as never }),
})

async function ask(run: (inputs: Inputs, step: number) => ReadableStream, value: unknown = {}, page?: string) {
  const seen: Inputs[] = []
  const s = await issueSession(SECRET)
  const messages = [{ id: 'a', role: 'user', parts: [{ type: 'text', text: '予算を使い切れなかった事業は？' }] }] satisfies UIMessage[]
  const env: Env = {
    TURNSTILE_SECRET_KEY: SECRET,
    CHAT_RATE_LIMIT: allow,
    CHAT_MODEL: 'm',
    WEB: web(value),
    AI: { run: async (_model: string, inputs: Inputs) => run(inputs, seen.push(inputs)) },
  }
  const res = await fetchRoute(
    new Request('https://fudoki.dev/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.token}` }, body: JSON.stringify({ id: s.id, messages, page }) }),
    env,
  )
  const events = (await res.text()).split('\n').flatMap((l) => (l.startsWith('data: {') ? [JSON.parse(l.slice(6)) as { type: string; delta?: string }] : []))
  return { seen, text: events.flatMap((e) => (e.type === 'text-delta' ? [e.delta] : [])).join('') }
}

test('調べ続ける AI にも、段数の上限の回では tool を使わせず、答えの文で終わる', async () => {
  const { seen, text } = await ask((inputs, step) => (inputs.tool_choice === 'none' ? answer('分かったところまで答えます') : callTool('get_expenditure', { name: 'n' }, `c${step}`)))
  expect(seen).toHaveLength(MAX_STEPS)
  expect(text).toBe('分かったところまで答えます')
})

test('上限より前に答えた会話では、tool の使い方を変えない', async () => {
  const { seen, text } = await ask((_, step) => (step === 1 ? callTool('get_expenditure', { name: 'n' }, 'c1') : answer('答え')))
  expect(seen.map((i) => i.tool_choice)).toEqual(['auto', 'auto'])
  expect(text).toBe('答え')
})

test('AI に渡す金額には、比べるための円の数字と、そのまま書ける億・万の文字の両方がある', async () => {
  const { seen } = await ask((_, step) => (step === 1 ? callTool('get_expenditure', { name: 'n' }, 'c1') : answer('答え')), {
    display_name: '議会費',
    amount_yen: 518_744_000,
    indicators: [{ budget_yen: null, fiscal_year: 2026 }],
  })
  const result = JSON.stringify(seen[1]!.messages.filter((m) => m.role === 'tool'))
  expect(result).toContain('518744000')
  expect(result).toContain('5億1,874万4,000円')
})

const guideLines = async () => {
  const { seen } = await ask(() => answer('答え'))
  const guide = String(seen[0]!.messages.find((m) => m.role === 'system')!.content).split('# 風土記の頁')[1]!
  return [...guide.matchAll(/^- (\S+(?: ID>)?): (.*)$/gm)].map((m) => ({ path: m[1]!, text: m[2]! }))
}

test('自治体の入口に出るカードは、パス・名前・一言のどれも、AI に渡す頁の一覧と一致する', async () => {
  const data = { code: '131091', name: '品川区', prefecture: '東京都', path: '/tokyo/shinagawa', prefecturePath: '/tokyo', emblem: null, neighbors: [], officialUrl: null, population: null, settlementYears: [2024], budgetYears: [2026], initialYears: [2026] }
  const nav = renderToStaticMarkup(createElement(HubScreen, { data, sitekey: '' })).match(/<nav aria-label="まちのことを見る".*?<\/nav>/s)![0]
  const cards = [...nav.matchAll(/<a href="([^"]+)".*?<\/a>/gs)].map(([card, href]) => {
    const [label, sub] = [...card.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1])
    const [, year, path] = href!.replace(data.path, '').match(/^\/(?:(\d{4})\/)?(.+)$/)!
    return { path: path!, text: `${label}。${sub}${year ? '' : `。年度は付けない（${href}）`}` }
  })
  expect(cards).not.toBeEmpty()
  expect((await guideLines()).slice(0, cards.length)).toEqual(cards)
})

test('AI に渡す頁の一覧は、題を持つ頁を全部載せ、無い頁を載せない', async () => {
  const dir = new URL('../pages/', import.meta.url).pathname
  const pages = new Set<string>()
  for (const file of new Bun.Glob('**/*.server.ts').scanSync({ cwd: dir })) {
    if (/^\[prefecture\]\/(?!\[name\])/.test(file) || !(await Bun.file(dir + file).text()).includes('export const head')) continue
    const path = `/${file.replace(/\.server\.ts$/, '')}`.replace(/\/index$/, '').replace('/[year]', '')
    pages.add(path.replace('[prefecture]', '<都道府県>').replace('[name]', '<自治体>').replace('[project]', '<事業の ID>') || '/')
  }
  for (const notGuided of ['/404', '/reset', '/s/[id]']) expect(pages.delete(notGuided)).toBe(true)
  const guided = (await guideLines()).filter((l) => !l.path.startsWith('https:')).map((l) => (l.path.startsWith('/') ? l.path : `/<都道府県>/<自治体>/${l.path}`))
  expect(guided.sort()).toEqual([...pages].sort())
})

test('開いている頁のツリーは、道具を呼んだときだけ AI に渡る', async () => {
  const page = '- link "予算" → /tokyo/shinagawa/2026/budget *'
  const { seen } = await ask((_, step) => (step === 1 ? callTool('get_open_page', {}, 'c1') : answer('答え')), {}, page)
  expect(JSON.stringify(seen[0]!.messages)).not.toContain('/tokyo/shinagawa/2026/budget *')
  expect(seen[1]!.messages.find((m) => m.role === 'tool')!.content).toBe(page)
  const without = await ask(() => answer('答え'))
  expect(without.seen[0]!.tools!.map((t) => t.function.name)).not.toContain('get_open_page')
})
