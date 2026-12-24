import { expect, test } from 'bun:test'
import type { UIMessage } from 'ai'
import type { Env, RateLimiter } from './env'
import type { WebRpc } from './fudoki-api'
import { MAX_STEPS } from './limits'
import { fetchRoute } from './routes.testing'
import { issueSession } from './session'

const SECRET = 'test-secret'
const allow: RateLimiter = { limit: async () => ({ success: true }) }

type Inputs = { messages: { role: string; content: unknown }[]; tool_choice?: string }
type Delta = { content?: string; tool_calls?: unknown[] }

const sse = (delta: Delta, finish: string) =>
  new Response(`data: ${JSON.stringify({ choices: [{ delta, finish_reason: finish }] })}\n\ndata: [DONE]\n\n`).body!
const answer = (content: string) => sse({ content }, 'stop')
const callTool = (name: string, args: unknown, id: string) => sse({ tool_calls: [{ index: 0, id, type: 'function', function: { name, arguments: JSON.stringify(args) } }] }, 'tool_calls')

const web = (value: unknown): WebRpc => ({
  tools: async () => [{ name: 'get_expenditure', description: '', inputSchema: { type: 'object' } }],
  call: async () => ({ ok: true, value: value as never }),
})

async function ask(run: (inputs: Inputs, step: number) => ReadableStream, value: unknown = {}) {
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
    new Request('https://fudoki.dev/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.token}` }, body: JSON.stringify({ id: s.id, messages }) }),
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

test('AI に渡す金額は、読み替えの要らない億・万の形にする', async () => {
  const { seen } = await ask((_, step) => (step === 1 ? callTool('get_expenditure', { name: 'n' }, 'c1') : answer('答え')), {
    display_name: '議会費',
    amount_yen: 518_744_000,
    indicators: [{ budget_yen: null, fiscal_year: 2026 }],
  })
  const result = JSON.stringify(seen[1]!.messages.filter((m) => m.role === 'tool'))
  expect(result).toContain('5億1,874万4,000円')
  expect(result).not.toContain('518744000')
  expect(result).toContain('2026')
})
