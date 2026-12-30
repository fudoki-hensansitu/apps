import { HTTPException } from 'hono/http-exception'
import type { Context } from 'hono'
import { pageHead, type Head, type Opened } from '../../jurisdiction/html'
import { appPageYears, hasDocument, LATEST, screenPath, type PageData, type PageFlow, type TownData, type YearTab } from '../../jurisdiction/types'
import { emblemOf } from '../../jurisdiction/emblems'
import { VISIONS } from '../../jurisdiction/visions'
import type { Env } from '../../server/env'
import type { CatalogEntry } from '../../server/jurisdiction'
import { ACCOUNT, accountTotals, jurisdictionAt, loadCatalogEntry, loadFlowParts, loadRevenue, shownSettlementYears, townBase, type ApiJurisdiction } from '../../server/jurisdiction'
import { loadYearSnapshot } from '../../server/app-data'
import type { FinanceProps } from '../../jurisdiction/finance/page'
import type { HubProps } from '../../jurisdiction/hub/page'
import type { MoneyProps } from '../../jurisdiction/money/page'
import type { ProjectsProps } from '../../jurisdiction/projects/page'
import { apiCall } from '../../server/fudoki-api'
import { siteKey } from '../../server/site-key'
import { loadLocalFinance } from '../../server/local-finance'

export const notFound = () => new Response('Not Found\n', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } })
export const unavailable = () => new Response('風土記の API に繋がりませんでした。少し待ってからもう一度開いてください。\n', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })

export const YEAR_SEGMENT = /^\d{4}$/

export const PAGE_CACHE = 'public, max-age=300'

const fail = (status: 404 | 502) => new HTTPException(status, { res: status === 404 ? notFound() : unavailable() })
const moved = (location: string) => new HTTPException(301, { res: new Response(null, { status: 301, headers: { Location: location } }) })

export type Place = { path: string; year?: string }

export function placeOf(c: Context): Place {
  const [prefecture, name, year] = (['prefecture', 'name', 'year'] as const).map((k) => c.req.param(k) as string | undefined)
  if (name === undefined || !YEAR_SEGMENT.test(name)) return { path: name === undefined ? `/${prefecture}` : `/${prefecture}/${name}`, ...(year === undefined ? {} : { year }) }
  if (year !== undefined) throw fail(404)
  return { path: `/${prefecture}`, year: name }
}

export const townPlace = (c: Context): string => {
  const place = placeOf(c)
  if (place.year !== undefined) throw fail(404)
  return place.path
}

const orUnavailable = <T,>(read: Promise<T>): Promise<T> =>
  read.catch(() => {
    throw fail(502)
  })

const townDataOf = (j: ApiJurisdiction): TownData => {
  const base = townBase(j)
  return { ...base, emblem: emblemOf(base.code), vision: VISIONS[base.code] ?? null }
}

async function jurisdictionOf(c: Context, path: string): Promise<ApiJurisdiction> {
  const found = await orUnavailable(jurisdictionAt(apiCall(c.env as unknown as Env), path))
  if (!found) throw fail(404)
  c.header('Cache-Control', PAGE_CACHE)
  return found
}

async function pageOf(c: Context, path: string): Promise<{ entry: CatalogEntry; data: PageData }> {
  const found = await jurisdictionOf(c, path)
  const town = townDataOf(found)
  const entry = await orUnavailable(loadCatalogEntry(c.env as unknown as Env, town.code, found))
  if (!entry) throw fail(404)
  return { entry, data: { ...town, initialYears: entry.initialYears, settlementYears: shownSettlementYears(entry.settlementYears) } }
}

const accountOf = (c: Context) => new URL(c.req.url).searchParams.get('account') || ACCOUNT

function generalOnly(c: Context) {
  if (accountOf(c) !== ACCOUNT) throw fail(404)
}

function yearOf(segment: string | undefined): number {
  if (segment === undefined || !YEAR_SEGMENT.test(segment)) throw fail(404)
  return Number(segment)
}

function openIn(data: PageData, year: number) {
  if (![...appPageYears(data), ...Object.values(LATEST)].includes(year)) throw fail(404)
}

export async function hubProps(c: Context, path: string): Promise<HubProps> {
  generalOnly(c)
  return { data: townDataOf(await jurisdictionOf(c, path)), sitekey: siteKey(c) }
}

export async function financeProps(c: Context, path: string): Promise<FinanceProps> {
  generalOnly(c)
  const data = townDataOf(await jurisdictionOf(c, path))
  return { data, finance: await loadLocalFinance(c.env as unknown as Env, data.code), sitekey: siteKey(c) }
}

export async function toProjects(c: Context, place: Place): Promise<never> {
  throw moved(screenPath(place.path, 'projects', yearOf(place.year)))
}

export async function toYear(c: Context, place: Place): Promise<never> {
  const year = yearOf(place.year)
  const { data } = await pageOf(c, place.path)
  throw moved(screenPath(place.path, hasDocument(data, year, 'initial') ? 'money' : 'settled', year))
}

const SNAPSHOT_WAIT_MS = 3000
const FLOW_WAIT_MS = 6000

const within = <T,>(p: Promise<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error('deadline')), ms)))
  return Promise.race([p, deadline]).finally(() => clearTimeout(timer))
}

export async function moneyProps(c: Context, place: Place, phase: 'initial' | 'settlement'): Promise<MoneyProps> {
  const year = yearOf(place.year)
  const { entry, data } = await pageOf(c, place.path)
  openIn(data, year)
  const env = c.env as unknown as Env
  const shown = hasDocument(data, year, phase) ? phase : undefined
  const account = accountOf(c)
  const accounts = shown ? accountTotals(entry, year, shown) : []
  if (account !== ACCOUNT && !accounts.some((a) => a.name === account)) throw fail(404)
  const [expenditure, revenue] = await Promise.all([
    shown ? within(loadFlowParts(env, entry.code, year, 'moku', shown, account), FLOW_WAIT_MS)
      .catch(() => undefined) : undefined,
    shown ? within(loadRevenue(env, entry.code, year, shown, account), FLOW_WAIT_MS).catch(() => undefined) : undefined,
  ])
  const flow: PageFlow | undefined = shown && expenditure?.drills.length && revenue !== undefined ? { year, phase: shown, account, ...expenditure, revenue } : undefined
  if (shown && !flow) c.header('Cache-Control', 'no-store')
  const general = accounts.find((a) => a.name === ACCOUNT)
  return { data, year, phase, accounts, ...(shown && general ? { opened: { year, kind: shown, yen: general.yen, originTitle: general.originTitle } } : {}), ...(flow ? { flow } : {}), sitekey: siteKey(c) }
}

export async function projectsProps(c: Context, place: Place): Promise<ProjectsProps> {
  const year = yearOf(place.year)
  generalOnly(c)
  const { entry, data } = await pageOf(c, place.path)
  openIn(data, year)
  if (!appPageYears(data).includes(year)) return { data, year, sitekey: siteKey(c) }
  const env = c.env as unknown as Env
  const snapshot = await within(loadYearSnapshot(env, entry, year, { tab: 'projects' }), SNAPSHOT_WAIT_MS).catch(() => undefined)
  if (!snapshot) c.header('Cache-Control', 'no-store')
  const read = snapshot?.years[String(year)]
  return { data, year, ...(snapshot ? { snapshot } : {}), ...(read ? { opened: { year, kind: read.kind, yen: read.total, originTitle: read.originTitle } } : {}), sitekey: siteKey(c) }
}

export const yearHeadOf = (p: { data: PageData; year: number; opened?: Opened }, tab: YearTab): Head => pageHead(p.data, p.year, { tab }, p.opened)
