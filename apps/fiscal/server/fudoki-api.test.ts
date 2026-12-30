import { expect, test } from 'bun:test'
import { apiCall, FudokiApiError, mcpRpc, type FiscalRpc } from './fudoki-api'

const rpc = (patch: Partial<FiscalRpc>): FiscalRpc => ({ call: async () => ({ ok: true, value: {} as never }), tools: async () => [], ...patch })

test('操作は内部の RPC で呼び、失敗は status つきで投げる', async () => {
  const calls: unknown[] = []
  const FISCAL = rpc({
    call: async (name, input) => {
      calls.push([name, input])
      return name === 'get_jurisdiction' ? { ok: false, status: 404, code: 'NOT_FOUND', message: 'なし' } : { ok: true, value: { jurisdictions: [] } as never }
    },
  })
  expect(await apiCall({ FISCAL })('list_jurisdictions', {})).toEqual({ jurisdictions: [] } as never)
  const err = await apiCall({ FISCAL })('get_jurisdiction', { name: 'jurisdictions/131148' }).catch((e) => e)
  expect(err).toBeInstanceOf(FudokiApiError)
  expect(err.status).toBe(404)
  expect(calls).toEqual([['list_jurisdictions', {}], ['get_jurisdiction', { name: 'jurisdictions/131148' }]])
})

test('公開の MCP に読み替えたときも、誤りの種類を応答から読む', async () => {
  const error = { code: 404, status: 'NOT_FOUND', message: 'なし', details: [] }
  const result = { isError: true, content: [{ type: 'text', text: JSON.stringify({ error }) }] }
  const rpc = mcpRpc(async () => Response.json({ jsonrpc: '2.0', id: 1, result }))
  expect(await rpc.call('get_jurisdiction', { name: 'jurisdictions/131148' } as never)).toEqual({ ok: false, status: 404, code: 'NOT_FOUND', message: 'なし' })
})
