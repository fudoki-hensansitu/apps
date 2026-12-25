import { dynamicTool, jsonSchema } from 'ai'
import { jsonForModel, toolText } from '../tool-text'
import { SCREENS, type LocalFinance } from '../jurisdiction/types'
import type { Env } from './env'
import { logError } from './log'

const COLUMNS = {
  expenditure_total_yen: 'expenditureTotal',
  standard_fiscal_scale_yen: 'standardFiscalScale',
  real_balance_yen: 'realBalance',
  real_balance_ratio: 'realBalanceRatio',
  current_balance_ratio: 'currentBalanceRatio',
  fiscal_capability_index: 'fiscalCapabilityIndex',
  real_deficit_ratio: 'realDeficitRatio',
  consolidated_real_deficit_ratio: 'consolidatedRealDeficitRatio',
  real_debt_service_ratio: 'realDebtServiceRatio',
  future_burden_ratio: 'futureBurdenRatio',
  personnel_yen: 'personnel',
  social_assistance_yen: 'socialAssistance',
  debt_service_yen: 'debtService',
  local_bond_balance_yen: 'localBondBalance',
  fund_balance_yen: 'fundBalance',
  fiscal_adjustment_fund_yen: 'fiscalAdjustmentFund',
  debt_reduction_fund_yen: 'debtReductionFund',
  specified_purpose_fund_yen: 'specifiedPurposeFund',
} as const satisfies Record<string, Exclude<keyof LocalFinance, 'year'>>

type Statistics = { columns: string[]; rows: Record<string, (number | null)[][]> }

export async function loadPrefectureFinance(env: Env, prefectureCode: string): Promise<Map<string, LocalFinance[]> | null> {
  try {
    const res = await env.ASSETS!.fetch(new Request(`https://fudoki.dev/local-finance/${prefectureCode}.json`))
    if (!res.ok) throw new Error(`local-finance/${prefectureCode}.json が読めません（${res.status}）`)
    const { columns, rows } = (await res.json()) as Statistics
    const keys = columns.map((c) => (c === 'fiscal_year' ? 'year' : COLUMNS[c as keyof typeof COLUMNS]))
    return new Map(Object.entries(rows).map(([code, years]) => [code, years.map((values) => Object.fromEntries(keys.map((k, i) => [k, values[i]])) as unknown as LocalFinance)]))
  } catch (e) {
    logError(e)
    return null
  }
}

export async function loadLocalFinance(env: Env, code: string): Promise<LocalFinance[]> {
  return (await loadPrefectureFinance(env, code.slice(0, 2)))?.get(code) ?? []
}

export const LOCAL_FINANCE_TOOL = 'get_local_finance'

const DESCRIPTION =
  `自治体の普通会計の決算の指標（総務省の市町村別決算状況調・地方財政状況調査。「${SCREENS.finance.label}」の頁と同じもの）を年度ごとに返す。` +
  '歳出総額・標準財政規模・実質収支と実質収支比率・経常収支比率・財政力指数・健全化判断比率（実質赤字比率・連結実質赤字比率・実質公債費比率・将来負担比率）・' +
  '人件費・扶助費・公債費・地方債現在高（まちの借金）・積立金現在高（まちの貯金）と財政調整基金・減債基金・特定目的基金。' +
  '財政の状況・借金・貯金・財政の健全さを聞かれたときに使う。codes には6桁の自治体コード（list_jurisdictions の name の jurisdictions/ の後ろ）を渡す。' +
  '_yen の列は円、_ratio の列は %、fiscal_capability_index は3年の平均の指数。null は統計に無い値。風土記の予算・決算の金額（一般会計・事業の単位）とは範囲が違い、合計が合わないことがある。'

export function localFinanceTool(env: Env) {
  return dynamicTool({
    description: DESCRIPTION,
    inputSchema: jsonSchema({
      type: 'object',
      properties: { codes: { type: 'array', items: { type: 'string', pattern: '^\\d{6}$' }, minItems: 1, maxItems: 10, description: '6桁の自治体コード' } },
      required: ['codes'],
      additionalProperties: false,
    }),
    execute: async (input) => {
      const codes = [...new Set((input as { codes: string[] }).codes)].filter((c) => /^\d{6}$/.test(c)).slice(0, 10)
      const out: Record<string, unknown> = {}
      for (const code of codes) {
        const rows = await loadLocalFinance(env, code)
        out[code] = rows.length
          ? rows.map((r) => ({ fiscal_year: r.year, ...Object.fromEntries(Object.entries(COLUMNS).map(([column, key]) => [column, r[key]])) }))
          : '決算の指標がありません'
      }
      return { content: [{ type: 'text', text: `決算の指標（普通会計、総務省）\n${jsonForModel(out)}` }] }
    },
    toModelOutput: ({ output }) => ({ type: 'text', value: toolText(output) }),
  })
}
