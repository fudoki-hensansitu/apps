import { exactYen } from './fiscal/units'

export const MAX_TOOL_TEXT = 24_000

const TRUNCATED = `\n…（結果が長いため先頭の ${MAX_TOOL_TEXT} 文字だけを渡しています。条件を絞る・page_size を小さくする・order_by で並べ替えるなどして取り直してください）`
export const OMITTED = '（前の回に取得した結果は省略しました。必要なら取り直してください）'

export type AmountTrial = 'raw' | 'text' | 'both'

const withText = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(withText)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).flatMap(([k, x]) => (k.endsWith('_yen') && typeof x === 'number' ? [[k, x], [`${k}_text`, exactYen(x)]] : [[k, withText(x)]])))
      : v

export const jsonForModel = (value: unknown, trial: AmountTrial = 'text') =>
  trial === 'raw' ? JSON.stringify(value) : trial === 'both' ? JSON.stringify(withText(value)) : JSON.stringify(value, (key, v: unknown) => (key.endsWith('_yen') && typeof v === 'number' ? exactYen(v) : v))

interface ToolOutput {
  content?: unknown
  isError?: boolean
}

export function toolText(output: unknown): string {
  const { content } = (output ?? {}) as ToolOutput
  const text = Array.isArray(content)
    ? content.filter((c) => c && c.type === 'text' && typeof c.text === 'string').map((c) => c.text as string).join('\n')
    : ''
  if (!text) return '結果がありません'
  if (text.length <= MAX_TOOL_TEXT || text.endsWith(TRUNCATED)) return text
  return text.slice(0, MAX_TOOL_TEXT) + TRUNCATED
}
