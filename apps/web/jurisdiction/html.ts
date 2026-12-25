import { FISCAL } from '../nav/links'
import type { CatalogEntry } from '../server/jurisdiction'
import { assetPath } from './assets'
import { appPageYears, formatYen, hasDocument, isRecorded, SCREENS, type PageData, type YearTab } from './types'
import { QUESTIONS } from '@fudoki/compare'
import type { ProjectFull } from './app/api'
import type { Town } from './project/page'
import { EMBLEMS } from './emblems'

const ORIGIN = 'https://fudoki.dev'
const LICENSE_URL = 'https://docs.fudoki.dev/terms'
const inlineJson = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

export type Head = {
  title: string
  meta: { name?: string; property?: string; content: string }[]
  link: { rel: string; href: string }[]
  script?: { src?: string; innerHTML?: string; [key: string]: string | undefined }[]
}

const head = (title: string, description: string, canonical: string, extra: Partial<Head> = {}): Head => ({
  title,
  meta: [
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: canonical },
    ...(extra.meta ?? []),
  ],
  link: [{ rel: 'canonical', href: canonical }],
  ...(extra.script ? { script: extra.script } : {}),
})

export const reiwaFull = (year: number) => (year < 2019 ? `${year}年度` : year === 2019 ? '令和元年度' : `令和${year - 2018}年度`)

const docsOf = (d: PageData) => [...(d.initialYears.length ? ['予算書'] : []), ...(d.settlementYears.length ? ['決算書'] : [])].join('・')

export type Opened = { year: number; kind: 'settlement' | 'initial'; yen: number; originTitle: string | null }

export type Section = { tab: YearTab }

const amountsOf = (d: PageData, year: number, opened?: Opened) => ({
  budget: opened?.year === year && opened.kind === 'initial' && opened.yen > 0 ? opened.yen : d.headline?.budget?.year === year ? d.headline.budget.yen : null,
  settlement: opened?.year === year && opened.kind === 'settlement' ? opened.yen : d.headline?.settlement?.year === year ? d.headline.settlement.yen : null,
})

function pageTitle(d: PageData, year: number, { tab }: Section): string {
  const subject = tab === 'projects' ? 'の事業一覧' : tab === 'money' ? 'の当初予算' : 'の決算'
  const docs = tab === 'money' ? '予算書' : tab === 'settled' ? '決算書' : docsOf(d)
  return `${d.name}${subject}（${reiwaFull(year)}）｜${docs}を事業の単位で｜風土記`
}

function pageDescription(d: PageData, year: number, { tab }: Section, opened?: Opened): string {
  const y = reiwaFull(year)
  const { budget, settlement } = amountsOf(d, year, opened)
  if (tab === 'projects')
    return `${d.name}の${y}の事業を、金額の大きい順に並べています。新しく始める事業・やめた事業や事業評価も、出典の資料と並べて見られます。`
  if (tab === 'money')
    return `${d.name}の${y}当初予算（一般会計）の歳出${budget ? `は約${formatYen(budget)}。` : '。'}歳入と歳出を、款・項・目ごとに図と表で見られます。予算書の頁と並べて確かめられます。`
  return `${d.name}の${y}決算（一般会計）の歳出${settlement ? `は約${formatYen(settlement)}。` : '。'}歳入と歳出を、款・項・目ごとに図と表で見られます。決算書の頁と並べて確かめられます。`
}

function datasetName(d: PageData, year: number, latest: boolean, opened?: Opened): string {
  if (latest) {
    const budget = d.headline?.budget?.year
    const settled = d.settlementYears.at(-1)
    const docs = [...(budget === undefined ? [] : [`${reiwaFull(budget)}当初予算`]), ...(settled === undefined ? [] : [`${reiwaFull(settled)}決算`])]
    return `${d.name}の歳出（${[...docs, '一般会計'].join('・')}）`
  }
  const { budget, settlement } = amountsOf(d, year, opened)
  return settlement || budget ? `${d.name}の歳出（${reiwaFull(year)}${settlement ? '決算' : '当初予算'}・一般会計）` : `${d.name}の事業（${reiwaFull(year)}）`
}

const sectionPath = (section: Section) => `/${SCREENS[section.tab].slug}`

export function pageHead(d: PageData, year: number, section: Section, opened?: Opened): Head {
  const years = appPageYears(d)
  const latest = year === years[0]
  const title = pageTitle(d, year, section)
  const canonical = `${ORIGIN}${d.path}/${year}${sectionPath(section)}`
  const { doc } = SCREENS[section.tab]
  if (doc && !hasDocument(d, year, doc))
    return head(title, `${d.name}の${reiwaFull(year)}${doc === 'initial' ? '当初予算' : '決算'}はまだ収録していません。`, canonical, { meta: [{ name: 'robots', content: 'noindex' }] })
  const description = pageDescription(d, year, section, opened)
  const lastYear = d.headline?.budget?.year ?? d.settlementYears.at(-1) ?? year
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: datasetName(d, year, latest, opened),
    keywords: [...(d.settlementYears.length ? [`${d.name} 決算`] : []), ...(d.initialYears.length ? [`${d.name} 予算`] : []), '歳出', '一般会計'],
    temporalCoverage: latest ? `${Math.min(...d.settlementYears, ...years)}-04-01/${lastYear + 1}-03-31` : `${year}-04-01/${year + 1}-03-31`,
    description,
    url: canonical,
    inLanguage: 'ja',
    license: LICENSE_URL,
    isAccessibleForFree: true,
    spatialCoverage: { '@type': 'Place', name: `${d.prefecture === d.name ? '' : d.prefecture}${d.name}`, address: { '@type': 'PostalAddress', addressCountry: 'JP', addressRegion: d.prefecture } },
    creator: { '@type': 'Organization', name: '風土記', url: `${ORIGIN}/` },
    ...(opened?.originTitle ? { isBasedOn: opened.originTitle } : {}),
  }
  const parent = d.prefecturePath ? [{ name: d.prefecture, path: d.prefecturePath }] : []
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: '風土記', path: '/' }, { name: FISCAL.name, path: FISCAL.path }, ...parent, { name: d.name, path: d.path }].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${ORIGIN}${c.path}` })),
  }
  const own = latest && d.emblem && (d.headline?.settlement?.kan.length ?? 0) > 0
  const meta = own ? [{ property: 'og:image', content: `${ORIGIN}${assetPath(d.code, 'og.png')}` }] : []
  return head(title, description, canonical, { meta, script: [{ type: 'application/ld+json', innerHTML: inlineJson([ld, breadcrumb]) }] })
}

export function projectHead(d: Town, p: ProjectFull): Head {
  const latest = Object.keys(p.y).map(Number).sort((a, b) => b - a)[0]
  const at = latest === undefined ? undefined : p.y[String(latest)]
  const y = latest === undefined ? '' : reiwaFull(latest)
  const title = `${d.name}の${p.name}${y ? `（${y}）` : ''}｜風土記`
  const amount = at?.s != null ? `${y}決算は約${formatYen(at.s)}${at.b != null ? `（当初予算は約${formatYen(at.b)}）` : ''}。` : at?.b != null ? `${y}当初予算は約${formatYen(at.b)}。` : ''
  const where = [p.dept ? `担当は${p.dept}` : null, p.path.filter(Boolean).length ? `科目は${p.path.filter(Boolean).join('・')}` : null].filter(Boolean).join('、')
  const description = `${d.name}の${p.name}。${amount}${where ? `${where}。` : ''}年度ごとの予算・決算を、予算書・決算書の頁と並べて見られます。`
  const path = `${d.path}/${SCREENS.projects.slug}/${encodeURIComponent(p.id)}`
  const parent = d.prefecturePath ? [{ name: d.prefecture, path: d.prefecturePath }] : []
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: '風土記', path: '/' }, { name: FISCAL.name, path: FISCAL.path }, ...parent, { name: d.name, path: d.path }, { name: p.name, path }].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${ORIGIN}${c.path}` })),
  }
  const settled = Object.values(p.y).some((v) => v.s != null)
  const meta = EMBLEMS[d.code] && settled ? [{ property: 'og:image', content: `${ORIGIN}${assetPath(d.code, 'og.png')}` }] : []
  return head(title, description, `${ORIGIN}${path}`, { meta, script: [{ type: 'application/ld+json', innerHTML: inlineJson(breadcrumb) }] })
}

export const projectFallbackHead = (d: Town, id: string): Head =>
  head(`${d.name}の事業｜風土記`, `${d.name}の事業の予算・決算を、予算書・決算書の頁と並べて見られます。`, `${ORIGIN}${d.path}/${SCREENS.projects.slug}/${encodeURIComponent(id)}`)

export const emptyHead = (e: CatalogEntry): Head =>
  head(`${e.name}｜風土記`, `${e.name}の歳出は風土記にまだ収録されていません。`, `${ORIGIN}${e.path}`, { meta: [{ name: 'robots', content: 'noindex' }] })

export function financeHead(d: PageData): Head {
  const source = d.code.slice(2, 5) === '000' ? '地方財政状況調査' : '市町村別決算状況調'
  return head(`${d.name}の財政（借金・貯金）｜風土記`, `${d.name}の借金と貯金、事業に回ったお金を、総務省の${source}から年度を並べて見られます。`, `${ORIGIN}${d.path}/${SCREENS.finance.slug}`)
}

export const townHead = (d: PageData): Head =>
  head(`${d.name}のいま｜風土記`, `借金は多い？貯金はなぜ使わない？${d.name}のお金について気になる問いに、AI が${docsOf(d)}の数字で答えます。`, `${ORIGIN}${d.path}`)

export const sitemapXml = (entries: CatalogEntry[], yearsOf: (e: CatalogEntry) => number[] = appPageYears) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${ORIGIN}/</loc></url><url><loc>${ORIGIN}${FISCAL.path}</loc></url><url><loc>${ORIGIN}/compare</loc></url>${QUESTIONS.map((q) => `<url><loc>${ORIGIN}/compare/${q.slug}</loc></url>`).join('')}${entries
    .filter(isRecorded)
    .flatMap((e) => {
      const base = e.path
      const years = yearsOf(e)
      return [base, `${base}/${SCREENS.finance.slug}`, ...years.flatMap((y) => {
        const page = `${base}/${y}`
        return [`${page}/${SCREENS.projects.slug}`, ...(e.initialYears.includes(y) ? [`${page}/${SCREENS.money.slug}`] : []), ...(e.settlementYears.includes(y) ? [`${page}/${SCREENS.settled.slug}`] : [])]
      })]
    })
    .map((path) => `<url><loc>${ORIGIN}${path}</loc></url>`)
    .join('')}</urlset>\n`
