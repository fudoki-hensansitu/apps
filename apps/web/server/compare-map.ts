import { PREFECTURE_MAPS } from '../jurisdiction/map.generated'
import { PREFECTURE_SLUGS } from '../jurisdiction/path'
import type { CompareMap, MapTown } from '@fudoki/compare'
import type { Env } from './env'
import { loadPrefectureJurisdictions } from './jurisdiction'
import { logError } from './log'
import { loadPrefectureFinance } from './local-finance'
import { populationsOf } from './population'

const PREFECTURE = PREFECTURE_MAPS.find((m) => m.code === '13')!

const per = (yen: number | null | undefined, pop: number | null) => (yen == null || !pop ? null : yen / pop)

export async function loadCompareMap(env: Env): Promise<CompareMap> {
  const mainland = PREFECTURE.tiles.map((t) => ({ code: t.code, name: t.name, col: t.col, row: t.row }))
  const islands = PREFECTURE.islands.map((t, i) => ({ code: t.code, name: t.name, col: i, row: PREFECTURE.rows + 1 }))
  const tiles = [...mainland, ...islands]
  const [finance, places] = await Promise.all([
    loadPrefectureFinance(env, PREFECTURE.code),
    loadPrefectureJurisdictions(env, PREFECTURE.code).catch((e) => {
      logError(e)
      return null
    }),
  ])
  const pathOf = new Map(places?.map((j) => [j.code, j.path]))
  const years = tiles.flatMap((t) => finance?.get(t.code)?.map((f) => f.year) ?? [])
  const year = years.length > 0 ? Math.max(...years) : null
  const asOf = year ? `${year + 1}-01-01` : ''
  const towns = tiles.map((t): MapTown => {
    const list = populationsOf(t.code)
    const pop = (list.find((p) => p.asOf === asOf) ?? list.at(-1))?.people ?? null
    const f = finance?.get(t.code)?.find((x) => x.year === year)
    const values: Record<string, number | null> = {
      'spending-per-person': per(f?.expenditureTotal, pop),
      'debt-per-person': per(f?.localBondBalance, pop),
      'savings-per-person': per(f?.fundBalance, pop),
      'fixed-cost-ratio': f?.currentBalanceRatio ?? null,
      'surplus-per-person': per(f?.realBalance, pop),
    }
    return { ...t, path: pathOf.get(t.code) ?? `/${PREFECTURE_SLUGS[PREFECTURE.code]}/${t.code}`, pop, values }
  })
  return { prefecture: PREFECTURE.name, cols: PREFECTURE.cols, rows: PREFECTURE.rows + (islands.length ? 2 : 0), year, towns, partial: finance === null || places === null }
}

export async function compareMapResponse(env: Env): Promise<Response> {
  const json = { 'Content-Type': 'application/json; charset=utf-8' }
  const uncached = { 'Cache-Control': 'no-store' }
  try {
    const map = await loadCompareMap(env)
    return new Response(JSON.stringify(map), { headers: { ...json, ...(map.partial ? uncached : { 'Cache-Control': `public, max-age=${MAP_TTL}` }) } })
  } catch (e) {
    logError(e)
    return new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'まち比べのデータを組めませんでした' } }), { status: 502, headers: { ...json, ...uncached } })
  }
}

const MAP_TTL = 3600
