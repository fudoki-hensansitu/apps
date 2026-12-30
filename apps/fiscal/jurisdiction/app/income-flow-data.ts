import { largestFirst, type RevenueDoc } from '../types'

export type Tone = 'in' | 'out' | 'rest'
export type Node = { id: string; label: string; yen: number; tone: Tone; base?: number }

export type IncomeFlowData = {
  words: [string, string]
  revenue: number
  expenditure: number
  incoming: Node[]
  outgoing: Node[]
  perOut: { label: string; yen: number } | null
}

function topOf(lines: { name: string; yen: number }[], rest: string) {
  const sorted = largestFirst(lines)
  const shown = sorted.length > 8 ? sorted.slice(0, 7) : sorted
  const others = sorted.slice(shown.length).reduce((s, l) => s + l.yen, 0)
  return [...shown.map((l) => ({ id: l.name, label: l.name, yen: l.yen })), ...(others > 0 ? [{ id: 'others', label: rest, yen: others }] : [])]
}

export function incomeFlowOf({ doc, phase, expTotal, spending, pop }: {
  doc: RevenueDoc
  phase: 'initial' | 'settlement'
  expTotal: number
  spending: { name: string; yen: number }[]
  pop: number
}): IncomeFlowData {
  const words: [string, string] = phase === 'initial' ? ['入る', '使う'] : ['入った', '使った']
  const kan = doc.kan.filter((k): k is typeof k & { yen: number } => k.yen != null && k.yen > 0)
  const incoming: Node[] = topOf(kan, 'ほかの収入').map((k) => ({ ...k, tone: 'in' as const, base: doc.total }))
  const outgoing: Node[] = topOf(spending, 'ほかの支出').map((k) => ({ ...k, tone: 'out' as const, base: expTotal }))
  const rest = doc.total - expTotal
  if (rest > 0) outgoing.push({ id: 'rest', label: '翌年度へ繰り越すお金など', yen: rest, tone: 'rest' })
  return { words, revenue: doc.total, expenditure: expTotal, incoming, outgoing, perOut: pop ? { label: '1人あたり', yen: expTotal / pop } : null }
}
