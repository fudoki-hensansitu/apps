import type { TownBudget, TownCard } from '../fiscal/town-card'
import { doorsOf, jurisdictionKind, largestFirst, reiwaFull } from '../jurisdiction/types'
import { jurisdictionCodeOf } from '../resource-name'
import { appYears } from './app-data'
import type { Env } from './env'
import { apiCall } from './fudoki-api'
import { ACCOUNT, readAll, type CatalogEntry, type DocumentKind } from './jurisdiction'

const CODES_PER_CALL = 50

const docOf = (e: CatalogEntry) => appYears(e)[0]

async function kanByTown(env: Env, year: number, kind: DocumentKind, codes: string[]) {
  const rows = await readAll((token) =>
    apiCall(env)('search_expenditure_subjects', {
      parent: 'jurisdictions/-/expenditures/-',
      document_kind: kind,
      fiscal_year: { min: year, max: year },
      where: { jurisdiction_code: { eq: codes }, account_name: { eq: [ACCOUNT] }, level: { eq: ['kan'] } },
      page_size: 1000,
      ...(token ? { page_token: token } : {}),
    }).then((r) => ({ items: r.subjects, next_page_token: r.next_page_token })),
  )
  return Map.groupBy(rows, (r) => jurisdictionCodeOf(r.name))
}

export async function townCards(env: Env, entries: CatalogEntry[]): Promise<TownCard[]> {
  const docs = Map.groupBy(entries, (e) => JSON.stringify(docOf(e) ?? null))
  const calls = [...docs.values()].flatMap((towns) => {
    const doc = docOf(towns[0]!)
    const codes = towns.map((e) => e.code)
    return doc ? Array.from({ length: Math.ceil(codes.length / CODES_PER_CALL) }, (_, i) => kanByTown(env, doc.year, doc.kind, codes.slice(i * CODES_PER_CALL, (i + 1) * CODES_PER_CALL))) : []
  })
  const kanOf = new Map((await Promise.all(calls)).flatMap((m) => [...m]))
  const budgetOf = (e: CatalogEntry): TownBudget | null => {
    const doc = docOf(e)
    const rows = kanOf.get(e.code)
    if (!doc || !rows) return null
    const yen = rows.reduce((sum, r) => sum + r.amount_yen, 0)
    if (yen <= 0) return null
    return {
      label: `${reiwaFull(doc.year)} ${doc.kind === 'initial' ? '予算' : '決算'}`,
      yen,
      perHead: e.population ? Math.round(yen / e.population.people) : null,
      kan: largestFirst(rows.map((r) => ({ name: r.display_name, yen: r.amount_yen }))),
    }
  }
  return entries.map((e) => ({ code: e.code, name: e.name, prefecture: e.prefecture, kind: jurisdictionKind(e.code, e.name), path: e.path, budget: budgetOf(e), doors: doorsOf(e) }))
}
