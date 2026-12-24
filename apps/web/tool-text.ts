import { exactYen } from './fiscal/units'

export const MAX_TOOL_TEXT = 24_000

const TRUNCATED = `\n…（結果が長いため先頭の ${MAX_TOOL_TEXT} 文字だけを渡しています。条件を絞る・page_size を小さくする・order_by で並べ替えるなどして取り直してください）`
export const OMITTED = '（前の回に取得した結果は省略しました。必要なら取り直してください）'

const withYenText = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(withYenText)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).flatMap(([key, x]) => (key.endsWith('_yen') && typeof x === 'number' ? [[key, x], [`${key}_text`, exactYen(x)]] : [[key, withYenText(x)]])))
      : v

export const jsonForModel = (value: unknown) => JSON.stringify(withYenText(value))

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
