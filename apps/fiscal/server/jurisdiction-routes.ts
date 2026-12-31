import type { MapEntry } from '../jurisdiction/index-table'
import { isRecorded, jurisdictionKind, largestFirst, type PageData } from '../jurisdiction/types'
import { assetPath, EMBLEMS } from '../jurisdiction/emblems'
import { clientIp, errorResponse, HttpError, rateLimit } from './http'
import { VIEW_RATE_LIMIT } from './limits'
import { logError } from './log'
import type { Env, Fetcher, RateLimiter } from './env'
import type { OgInput } from './og'
import type { ReceiptOgInput } from './og-receipt'
import { yearView } from '../jurisdiction/app/data'
import { perHeadParts } from '../fiscal/per-head'
import { appYears, loadYearSnapshot } from './app-data'
import { ACCOUNT, loadBreakdowns, loadCatalog, loadCatalogEntry, loadCoverage, loadProjectIdsByDetail, loadRevenueBreakdowns, loadSettlementSummary, type CatalogEntry } from './jurisdiction'
import { idOf, parentOf } from '../resource-name'
import { apiCall, FudokiApiError } from './fudoki-api'
import { townCards } from './town-cards'
import { searchTowns } from './town-name'
import { SCREENS } from '../jurisdiction/types'

const CATALOG_REUSE_MS = 60_000
const catalogMemo = new WeakMap<Env, { at: number; p: Promise<CatalogEntry[]> }>()
export const catalog = (env: Env) => {
  const hit = catalogMemo.get(env)
  if (hit && Date.now() - hit.at < CATALOG_REUSE_MS) return hit.p
  const p = loadCatalog(env)
  catalogMemo.set(env, { at: Date.now(), p })
  p.catch(() => catalogMemo.get(env)?.p === p && catalogMemo.delete(env))
  return p
}

export async function ogInput(env: Env, code: string, assets: Fetcher): Promise<OgInput | null> {
  const emblem = EMBLEMS[code]
  if (!emblem) return null
  const entry = await loadCatalogEntry(env, code)
  const latest = entry?.settlementYears.at(-1)
  const summary = entry && latest !== undefined ? await loadSettlementSummary(env, code, latest) : null
  if (!entry || !summary || summary.kan.length === 0) return null
  const asset = async (path: string) => {
    const r = await assets.fetch(new Request(`https://fudoki.dev${path}`))
    if (!r.ok) throw new Error(`${path} が読めません（${r.status}）`)
    return r.text()
  }
  const [emblemSvg, logoSvg] = await Promise.all([asset(assetPath(code, 'emblem.svg')), asset('/logo.svg')])
  return {
    name: entry.name,
    prefecture: code.slice(2, 5) === '000' ? null : entry.prefecture,
    year: summary.year,
    total: summary.yen,
    kan: summary.kan,
    emblemSvg,
    logoSvg,
    ...(emblem.author ? { credit: `紋章の SVG 化: ${emblem.author} / ${emblem.license}` } : {}),
  }
}

export async function receiptOgInput(env: Env, code: string, year?: number): Promise<ReceiptOgInput | null> {
  const entry = await loadCatalogEntry(env, code)
  if (!entry) return null
  const y = year ?? appYears(entry)[0]?.year
  if (y === undefined || !appYears(entry).some((x) => x.year === y)) return null
  const d = await loadYearSnapshot(env, entry, y)
  if (!d.pop || !d.years[String(y)]) return null
  const v = yearView(d)
  const kan = largestFirst(d.years[String(y)]!.kan)
  const { sum, parts } = perHeadParts(kan, v.total, d.pop)
  return { name: entry.name, year: y, settled: v.word === '決算', total: v.total, perHead: sum, rows: kan.map((k, i) => ({ name: k.name, yen: parts[i]! })) }
}

export async function coverageResponse(env: Env): Promise<Response> {
  try {
    return new Response(JSON.stringify(await loadCoverage(env)), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
  } catch (e) {
    logError(e)
    return errorResponse(new HttpError(502, 'UNAVAILABLE', '風土記の API に繋がりませんでした'))
  }
}

const PROJECT_SITEMAP_SIZE = 1000
const XML_HEADERS = { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }
const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export async function projectSitemapIndexResponse(env: Env): Promise<Response> {
  try {
    const entries = (await catalog(env)).filter(isRecorded)
    const body = entries.map((e) => `<sitemap><loc>https://fudoki.dev/jurisdictions/${e.code}/sitemap.xml</loc></sitemap>`).join('')
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>\n`, { headers: XML_HEADERS })
  } catch {
    return new Response('風土記の API に繋がりませんでした\n', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
  }
}

async function sitemapProjects(env: Env, code: string): Promise<{ path: string; projects: string[] } | null> {
  const entry = await loadCatalogEntry(env, code)
  const latest = entry ? appYears(entry)[0] : undefined
  if (!entry || !latest) return null
  const r = await apiCall(env)('search_project_years', {
    parent: `jurisdictions/${code}/projects/-`,
    fiscal_year: { min: latest.year, max: latest.year },
    order_by: [{ column: latest.kind === 'initial' ? 'budget_yen' : 'settled_yen', desc: true }],
    page_size: PROJECT_SITEMAP_SIZE,
  })
  return { path: entry.path, projects: [...new Set(r.project_years.map((y) => idOf(parentOf(y.name))))] }
}

export async function sitemapProjectsResponse(env: Env, code: string): Promise<Response> {
  try {
    const found = await sitemapProjects(env, code)
    if (!found) return errorResponse(new HttpError(404, 'NOT_FOUND', 'この自治体は収録されていません'))
    return new Response(JSON.stringify({ projects: found.projects }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
  } catch (e) {
    logError(e)
    return errorResponse(new HttpError(502, 'UNAVAILABLE', '風土記の API に繋がりませんでした'))
  }
}

export async function projectSitemapResponse(env: Env, code: string): Promise<Response> {
  try {
    const found = await sitemapProjects(env, code)
    if (!found) return new Response('Not Found\n', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } })
    const base = `https://fudoki.dev${found.path}/${SCREENS.projects.slug}/`
    const body = found.projects.map((id) => `<url><loc>${xmlEscape(base + encodeURIComponent(id))}</loc></url>`).join('')
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>\n`, { headers: XML_HEADERS })
  } catch {
    return new Response('風土記の API に繋がりませんでした\n', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
  }
}

const TOWN_PAGE = 10
const CARD_PAGE = 24
const CARD_CODES = 4
const QUERY_MAX = 50
const CURSOR_MAX = 512
const BROWSER_CACHE = 'public, max-age=300'

const toMapEntry = (e: CatalogEntry): MapEntry => ({ code: e.code, name: e.name, prefecture: e.prefecture, kind: jurisdictionKind(e.code, e.name), path: e.path })

export function prefecturesOf(entries: CatalogEntry[]): { code: string; name: string }[] {
  const towns = Map.groupBy(entries, (e) => e.code.slice(0, 2))
  return [...towns].sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b)).map(([code, [first]]) => ({ code, name: first!.prefecture }))
}

function byPrefecture(entries: CatalogEntry[], prefecture: string | null): CatalogEntry[] {
  const order = prefecturesOf(entries).map((p) => p.code)
  const at = (e: CatalogEntry) => order.indexOf(e.code.slice(0, 2))
  return entries.filter((e) => prefecture === null || e.code.startsWith(prefecture)).sort((a, b) => at(a) - at(b) || a.code.localeCompare(b.code))
}

export async function jurisdictionSearchResponse(env: Env, request: Request): Promise<Response> {
  try {
    await rateLimit(env.VIEW_RATE_LIMIT as RateLimiter | undefined, clientIp(request), VIEW_RATE_LIMIT.period)
    const params = new URL(request.url).searchParams
    const codes = params.getAll('code')
    const cards = params.get('view') === 'card'
    const prefecture = params.get('prefecture')
    const q = (params.get('name') ?? '').trim()
    const cursor = params.get('cursor') ?? undefined
    if (codes.length > (cards ? CARD_CODES : 1) || codes.some((code) => !/^\d{6}$/.test(code)) || (!codes.length && !params.has('name')) || (prefecture !== null && !/^\d{2}$/.test(prefecture)) || q.length > QUERY_MAX || (cursor !== undefined && (cursor.length > CURSOR_MAX || !/^[A-Za-z0-9_-]+$/.test(cursor)))) throw new HttpError(400, 'INVALID_ARGUMENT', '自治体コード・都道府県コード・探す語・続きの印の形が違います')
    const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': BROWSER_CACHE } })
    const view = async (entries: CatalogEntry[]) => (cards ? await townCards(env, entries) : entries.map(toMapEntry))
    if (codes.length) {
      const all = cards ? await catalog(env) : null
      const entries = await Promise.all(codes.map((code) => (all ? all.find((e) => e.code === code) : loadCatalogEntry(env, code))))
      return json(await view(entries.filter((e) => e != null).filter(isRecorded)))
    }
    if (cursor !== undefined && !/^\d+$/.test(cursor)) throw new HttpError(400, 'INVALID_ARGUMENT', '続きの印が古いか、形が違います')
    const start = cursor === undefined ? 0 : Number(cursor)
    const recorded = (await catalog(env)).filter(isRecorded)
    const hits = cards && !q ? byPrefecture(recorded, prefecture) : searchTowns(recorded, q)
    const end = start + (cards ? CARD_PAGE : TOWN_PAGE)
    return json({ entries: await view(hits.slice(start, end)), next: end < hits.length ? String(end) : null })
  } catch (e) {
    if (e instanceof HttpError) return errorResponse(e)
    return errorResponse(new HttpError(502, 'UNAVAILABLE', '風土記の API に繋がりませんでした'))
  }
}

export async function jurisdictionSnapshotResponse(env: Env, request: Request, code: string): Promise<Response> {
  try {
    const yearParam = new URL(request.url).searchParams.get('year') ?? undefined
    if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'INVALID_ARGUMENT', '自治体コードの形が違います')
    if (yearParam !== undefined && !/^\d{4}$/.test(yearParam)) throw new HttpError(400, 'INVALID_ARGUMENT', '年度の形が違います')
    await rateLimit(env.VIEW_RATE_LIMIT as RateLimiter | undefined, clientIp(request), VIEW_RATE_LIMIT.period)
    const entry = await loadCatalogEntry(env, code)
    if (!entry) throw new HttpError(404, 'NOT_FOUND', 'この自治体は収録されていません')
    const year = yearParam === undefined ? appYears(entry)[0]?.year : Number(yearParam)
    if (year === undefined || !appYears(entry).some((y) => y.year === year)) throw new HttpError(404, 'NOT_FOUND', 'この年度は頁にありません')
    return new Response(JSON.stringify(await loadYearSnapshot(env, entry, year)), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': BROWSER_CACHE } })
  } catch (e) {
    if (e instanceof HttpError) return errorResponse(e)
    return errorResponse(new HttpError(502, 'UNAVAILABLE', '風土記の API に繋がりませんでした'))
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const NAME_MAX = 100

const MAX_PROJECT_LINKS = 100

export async function projectLinksResponse(env: Env, request: Request, code: string, yearText: string): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams
    const kind = params.get('kind')
    const ids = [...new Set(params.getAll('detail'))]
    if (!/^\d{6}$/.test(code) || !/^\d{4}$/.test(yearText) || (kind !== 'initial' && kind !== 'settlement')) throw new HttpError(400, 'INVALID_ARGUMENT', '自治体コード・年度・資料の形が違います')
    if (!ids.length || ids.length > MAX_PROJECT_LINKS || ids.some((id) => !UUID.test(id))) throw new HttpError(400, 'INVALID_ARGUMENT', `内訳の ID は 1〜${MAX_PROJECT_LINKS} 件の UUID で渡してください`)
    await rateLimit(env.VIEW_RATE_LIMIT as RateLimiter | undefined, clientIp(request), VIEW_RATE_LIMIT.period)
    return new Response(JSON.stringify(await loadProjectIdsByDetail(env, code, Number(yearText), kind, ids)), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': BROWSER_CACHE } })
  } catch (e) {
    if (e instanceof HttpError) return errorResponse(e)
    return errorResponse(new HttpError(502, 'UNAVAILABLE', '風土記の API に繋がりませんでした'))
  }
}

export async function breakdownsResponse(env: Env, request: Request, code: string, yearText: string): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams
    const [side, kind] = [params.get('side'), params.get('kind')]
    const account = params.get('account') ?? ACCOUNT
    const subject = params.get('subject') ?? undefined
    const setsu = params.get('setsu') ?? undefined
    if (!/^\d{6}$/.test(code) || !/^\d{4}$/.test(yearText) || (kind !== 'initial' && kind !== 'settlement') || (side !== 'expenditure' && side !== 'revenue')) throw new HttpError(400, 'INVALID_ARGUMENT', '自治体コード・年度・資料・歳入か歳出かの形が違います')
    if ((subject !== undefined && !UUID.test(subject)) || [account, setsu].some((name) => name !== undefined && (!name || name.length > NAME_MAX)) || (setsu !== undefined && side !== 'expenditure')) throw new HttpError(400, 'INVALID_ARGUMENT', '会計・目の ID・節の形が違います')
    await rateLimit(env.VIEW_RATE_LIMIT as RateLimiter | undefined, clientIp(request), VIEW_RATE_LIMIT.period)
    const load = side === 'expenditure' ? loadBreakdowns : loadRevenueBreakdowns
    return new Response(JSON.stringify(await load(env, code, Number(yearText), kind, account, { subject, setsu })), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': BROWSER_CACHE } })
  } catch (e) {
    if (e instanceof HttpError) return errorResponse(e)
    if (e instanceof FudokiApiError && e.status === 400) return errorResponse(new HttpError(400, e.code, e.message))
    return errorResponse(new HttpError(502, 'UNAVAILABLE', '風土記の API に繋がりませんでした'))
  }
}
