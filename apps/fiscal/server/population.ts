import { dynamicTool, jsonSchema } from 'ai'
import type { Population } from '../jurisdiction/types'
import statistics from './population.json'

const { dates, people } = statistics as { dates: string[]; people: Record<string, (number | null)[]> }

export const populationsOf = (code: string): Population[] => (people[code] ?? []).flatMap((n, i) => (n === null ? [] : [{ people: n, asOf: dates[i]! }]))

export const POPULATION_TOOL = 'get_population'

const DESCRIPTION =
  '自治体の住民基本台帳人口（総務省の集計の総計。毎年1月1日時点）を、基準日ごとに返す。' +
  '1人あたりの金額を出すとき、人口を聞かれたときに使う。codes には6桁の自治体コード（list_jurisdictions の name の jurisdictions/ の後ろ）を渡す。' +
  'N 年度の金額と比べるときは、N+1 年1月1日の人口を使い、まだ無ければいちばん新しい基準日の人口を使って、そのことを添える。'

export function populationTool() {
  return dynamicTool({
    description: DESCRIPTION,
    inputSchema: jsonSchema({
      type: 'object',
      properties: { codes: { type: 'array', items: { type: 'string', pattern: '^\\d{6}$' }, minItems: 1, maxItems: 20, description: '6桁の自治体コード' } },
      required: ['codes'],
      additionalProperties: false,
    }),
    execute: async (input) => {
      const codes = [...new Set((input as { codes: string[] }).codes)].filter((c) => /^\d{6}$/.test(c)).slice(0, 20)
      const lines = codes.map((c) => {
        const list = populationsOf(c)
        return list.length ? `${c}: ${list.map((p) => `${p.asOf} ${p.people.toLocaleString('ja-JP')}人`).join('、')}` : `${c}: 人口がありません`
      })
      return { content: [{ type: 'text', text: `住民基本台帳人口（総務省）\n${lines.join('\n')}` }] }
    },
  })
}
