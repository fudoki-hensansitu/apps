import { describe, expect, test } from 'bun:test'
import { changePct, formatYen, kanChanges, reiwa, type FlowDepth, type YearTotal } from '../jurisdiction/types'
import { fetchRoute } from './routes.testing'
import type { ApiCall } from './fudoki-api'
import { jurisdictionAt, loadFlow, loadSettlementSummary, type CatalogEntry } from './jurisdiction'
import { financeProps, hubProps, moneyProps, placeOf, projectsProps, toProjects, toYear, townPlace } from '../pages/[prefecture]/_loader'
import { Hono } from 'hono'
import type { Context } from 'hono'
import { searchBody } from './api-schema.testing'
import type { Env } from './env'
import { appYears } from './app-data'
import { searchTowns } from './town-name'
import { populationsOf } from './population'
import type { TownCard } from '../fiscal/town-card'

const id = (n: number) => n.toString(16).padStart(64, '0')
type Row = Record<string, unknown> & { node_id: string; fiscal_year: number }
const node = (over: Record<string, unknown>): Row => ({ document_kind: 'settlement', jurisdiction_code: '131148', account_name: '一般会計', axis: '科目', is_subject: true, parent_node_id: null, origin_id: 'o1', source_page: 1, amount_source_page: 2, kan_name: null, kou_name: null, node_id: '', fiscal_year: 0, ...over })
const KAN = [node({ node_id: id(1), node_kind: '款', name: '子ども教育費', amount_yen: 600, fiscal_year: 2025 }), node({ node_id: id(2), node_kind: '款', name: '総務費', amount_yen: 400, fiscal_year: 2025 }), node({ node_id: id(3), node_kind: '款', name: '子ども教育費', amount_yen: 500, fiscal_year: 2024 })]
const MOKU_2025 = [
  node({ node_id: id(10), node_kind: '目', name: '積立金', amount_yen: 900, fiscal_year: 2025, kan_name: '諸支出金', kou_name: '積立金' }),
  node({ node_id: id(11), parent_node_id: id(20), node_kind: '目', name: '保育園費', amount_yen: 300, fiscal_year: 2025, kan_name: '子ども教育費', kou_name: '子ども費' }),
]
const MOKU_2024 = [node({ node_id: id(12), node_kind: '目', name: '保育園費', amount_yen: 200, fiscal_year: 2024, kan_name: '子ども教育費', kou_name: '子ども費' })]
const CHILDREN: Record<string, Record<string, Row[]>> = {
  [id(1)]: { 科目: [node({ node_id: id(20), parent_node_id: id(1), node_kind: '項', name: '子ども費', amount_yen: 600, fiscal_year: 2025 })] },
  [id(2)]: { 科目: [node({ node_id: id(21), parent_node_id: id(2), node_kind: '項', name: '総務管理費', amount_yen: 400, fiscal_year: 2025 })] },
  [id(20)]: { 科目: [node({ node_id: id(11), parent_node_id: id(20), node_kind: '目', name: '保育園費', amount_yen: 300, fiscal_year: 2025 })] },
  [id(11)]: { 節: [node({ node_id: id(30), parent_node_id: id(11), axis: '節', is_subject: false, node_kind: '節', name: '扶助費', amount_yen: 250, fiscal_year: 2025 }), node({ node_id: id(31), parent_node_id: id(11), axis: '節', is_subject: false, node_kind: '節', name: '委託料', amount_yen: 50, fiscal_year: 2025 })] },
}

const expenditureId = (code: unknown, fy: unknown, kind: unknown) => `${code}${fy}${kind === 'settlement' ? 1 : 0}`.padStart(64, '0')
const expenditureOf = (r: Record<string, unknown>) => `jurisdictions/${r.jurisdiction_code}/expenditures/${expenditureId(r.jurisdiction_code, r.fiscal_year, r.document_kind)}`
const toSubject = ({ node_id, parent_node_id, node_kind, axis: _, is_subject: __, ...rest }: Row) => ({ ...rest, expenditure_id: expenditureId(rest.jurisdiction_code, rest.fiscal_year, rest.document_kind), subject_id: node_id, parent_subject_id: parent_node_id, level: ({ 款: 'kan', 項: 'kou', 目: 'moku' } as Record<string, string>)[String(node_kind)] ?? node_kind })
const toDetail = ({ node_id, parent_node_id, axis, is_subject: _, ...rest }: Row) => ({ ...rest, expenditure_id: expenditureId(rest.jurisdiction_code, rest.fiscal_year, rest.document_kind), detail_id: node_id, parent_detail_id: null, subject_id: parent_node_id, breakdown: axis === '備考' ? 'project' : axis === '節' ? 'setsu' : 'other', depth: 1 })
const printed = (name: unknown) => ({ code: null, name: String(name ?? '') })
const locationOf = ({ source_page, amount_source_page, ...rest }: Record<string, unknown>) => ({ ...rest, location: { format: 'pdf', name: { page: source_page, box: null }, amount: { page: amount_source_page, box: null } } })
const named = ({ jurisdiction_code, fiscal_year, document_kind, account_name: _, expenditure_id: __, subject_id, parent_subject_id, detail_id, parent_detail_id: ___, name, ...n }: Record<string, unknown>) => {
  const root = expenditureOf({ jurisdiction_code, fiscal_year, document_kind })
  const subject = (sid: unknown) => (sid ? `${root}/subjects/${sid}` : null)
  return detail_id ? { ...n, name: `${root}/details/${detail_id}`, display_name: name, subject: subject(subject_id), parent_detail: null } : { ...n, name: subject(subject_id), display_name: name, parent_subject: subject(parent_subject_id) }
}
const subjectOut = ({ kan_name, kou_name, ...n }: Record<string, unknown>) =>
  locationOf({ ...named(n), ...(n.level === 'kan' ? {} : { kan: printed(kan_name) }), ...(n.level === 'moku' ? { kou: kou_name == null ? null : printed(kou_name) } : {}) })
const detailOut = ({ kan_name, kou_name, breakdown, ...n }: Record<string, unknown>) =>
  locationOf({ ...named(n), kan: printed(kan_name), kou: kou_name == null ? null : printed(kou_name), moku: null, breakdown: breakdown === 'setsu' ? { kind: 'setsu', setsu: null } : { kind: breakdown } })
const subjectSearch = searchBody('search_expenditure_subjects')
const detailSearch = searchBody('search_expenditure_details')

const fail = (status: number, code: string, message: string) => ({ ok: false as const, status, code, message })
const fiscal = (call: (op: string, input: never) => { ok: true; value: unknown } | ReturnType<typeof fail>): Pick<Env, 'FISCAL'> => ({
  FISCAL: { call: async (name, input) => call(name, input as never) as never, tools: async () => [] },
})

const TOKYO = { prefecture_code: '13', prefecture_name: '東京都', prefecture_slug: 'tokyo', official_url: null }
const SLUGS: Record<string, string> = { '131148': 'nakano' }

function fixtureApi({ code = '131148', name = '中野区', extraNodes = [] as Row[], documents = ['settlement'] } = {}) {
  const rows = [...new Map([...Object.values(CHILDREN).flatMap((axes) => Object.values(axes).flat()), ...KAN, ...MOKU_2025, ...MOKU_2024, ...extraNodes].map((n): [string, Row] => [n.node_id, { ...n, jurisdiction_code: code }])).values()]
  const subjects = rows.filter((n) => n.is_subject).map(toSubject) as Record<string, unknown>[]
  const details = rows.filter((n) => !n.is_subject).map(toDetail) as Record<string, unknown>[]
  const jurisdictions = [
    { name: `jurisdictions/${code}`, display_name: name, slug: SLUGS[code] ?? 'fixture', ...TOKYO },
    { name: 'jurisdictions/131016', display_name: '千代田区', slug: 'chiyoda', ...TOKYO },
    { name: 'jurisdictions/130001', display_name: '東京都', slug: 'tokyo', ...TOKYO },
  ]
  const expenditures = [2024, 2025].flatMap((fiscal_year) => documents.map((document_kind) => ({ name: `jurisdictions/${code}/expenditures/${expenditureId(code, fiscal_year, document_kind)}`, fiscal_year, document_kind, account_name: '一般会計', origins: [{ origin_id: `${document_kind}-${fiscal_year}` }] })))
  type Input = { name?: string; parent?: string; prefecture_code?: string; slug?: string; code?: string; page_size?: number; page_token?: string; document_kind?: string }
  const page = <T,>(key: string, hits: T[], { page_size = 100, page_token }: Input) => {
    const at = Number(page_token?.replace('p', '') ?? 0)
    return { ok: true as const, value: { [key]: hits.slice(at, at + page_size), next_page_token: at + page_size < hits.length ? `p${at + page_size}` : null } }
  }
  const search = (kind: 'subjects' | 'details', { parent = 'jurisdictions/-/expenditures/-', ...input }: Input) => {
    const [, j, , e] = parent.split('/')
    const parsed = (kind === 'subjects' ? subjectSearch : detailSearch).safeParse(input)
    if (!parsed.success) return fail(400, 'INVALID_ARGUMENT', parsed.error.message)
    const body = parsed.data
    const matches = (kind === 'subjects' ? subjects : details).filter((n) => (j === '-' || n.jurisdiction_code === j) && (e === '-' || n.expenditure_id === e) && Number(n.fiscal_year) >= body.fiscal_year.min && Number(n.fiscal_year) <= body.fiscal_year.max && Object.entries(body.where ?? {}).every(([key, cond]) => {
      const eq = (cond as { eq?: unknown } | undefined)?.eq
      return eq === undefined || (Array.isArray(eq) ? eq.includes(n[key]) : eq === n[key])
    })).sort((a, b) => Number(b.amount_yen ?? 0) - Number(a.amount_yen ?? 0))
    const offset = Number(body.page_token?.slice(8) ?? 0)
    return { ok: true as const, value: { [kind]: matches.slice(offset, offset + body.page_size).map(kind === 'subjects' ? subjectOut : detailOut), next_page_token: offset + body.page_size < matches.length ? `fixture_${offset + body.page_size}` : null, origins: [{ origin_id: 'o1', title: '令和7年度決算書' }] } }
  }
  return fiscal((op, input: Input) => {
    if (op === 'list_jurisdictions') return page('jurisdictions', jurisdictions.filter((j) => j.name.startsWith(`jurisdictions/${input.code ?? input.prefecture_code ?? ''}`) && (input.slug === undefined || j.slug === input.slug)), input)
    if (op === 'get_jurisdiction') {
      const j = jurisdictions.find((x) => x.name === input.name)
      return j ? { ok: true, value: j } : fail(404, 'NOT_FOUND', '')
    }
    if (['list_expenditures', 'list_evaluations'].includes(op) && input.parent !== 'jurisdictions/-' && !jurisdictions.some((j) => j.name === input.parent)) return fail(404, 'NOT_FOUND', '')
    if (op === 'list_expenditures') return page('expenditures', expenditures.filter((e) => (input.parent === 'jurisdictions/-' || e.name.startsWith(`${input.parent}/`)) && (input.document_kind === undefined || e.document_kind === input.document_kind)), input)
    if (op === 'list_evaluations') return page('evaluations', [], input)
    if (op === 'list_revenues') return page('revenues', [{ origins: [{ origin_id: 'settlement-2025' }, { origin_id: 'revenue-2025' }] }], input)
    if (op === 'search_expenditure_subjects') return search('subjects', input)
    if (op === 'search_expenditure_details') return search('details', input)
    return fail(404, 'NOT_FOUND', op)
  })
}
const API = fixtureApi()
const DOWN = fiscal(() => fail(500, 'INTERNAL', 'x'))
const env: Env = { ...API, VIEW_RATE_LIMIT: { limit: async () => ({ success: true }) } }
const get = (path: string, e: Env = env) => fetchRoute(new Request(`https://fudoki.dev${path}`), e)

test('formatYen は1万円未満を円、1億円未満を万円、それ以上を億円で出す', () => {
  const cases: [number, string][] = [
    [0, '0円'],
    [1_000, '1,000円'],
    [9_999, '9,999円'],
    [10_000, '1万円'],
    [40_959_000, '4,096万円'],
    [100_000_000, '1億円'],
    [20_238_266_000, '202億円'],
    [-3_000, '-3,000円'],
    [-3_000_000, '-300万円'],
  ]
  expect(cases.map(([yen]) => formatYen(yen))).toEqual(cases.map(([, text]) => text))
})

describe('自治体の個別ページ', () => {
  test('API に繋がらなくても、sitemap は build で読んだ自治体の頁を全部載せる', async () => {
    const sitemap = await get('/sitemap.xml', DOWN)
    expect(sitemap.status).toBe(200)
    const xml = await sitemap.text()
    expect(xml).toContain('<loc>https://fudoki.dev/compare</loc>')
    expect(xml).toContain('<loc>https://fudoki.dev/compare/debt-per-person</loc>')
    expect([...xml.matchAll(/<loc>https:\/\/fudoki\.dev(\/tokyo[^<]*)<\/loc>/g)].map((m) => m[1])).toEqual([
      '/tokyo/nakano', '/tokyo/nakano/finance', '/tokyo/nakano/2025/projects', '/tokyo/nakano/2025/budget', '/tokyo/nakano/2024/projects', '/tokyo/nakano/2024/settlement',
      '/tokyo/chiyoda', '/tokyo/chiyoda/finance', '/tokyo/chiyoda/2025/projects', '/tokyo/chiyoda/2025/budget',
    ])
  })
  test('本番に出すときに読む事業の ID は、最新年度の金額の大きい順に1度ずつ返し、CDN に置かせない', async () => {
    const seen: unknown[] = []
    const year = (id: string) => ({ name: `jurisdictions/131148/projects/${id}/years/2025` })
    const FISCAL: Env['FISCAL'] = {
      call: async (name, input) => {
        if (name !== 'search_project_years') return API.FISCAL!.call(name, input)
        seen.push(input)
        return { ok: true, value: { project_years: [year('b'), year('a'), year('b')], next_page_token: null } as never }
      },
      tools: async () => [],
    }
    const res = await get('/data/jurisdictions/131148/sitemap-projects.json', { ...env, FISCAL })
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(await res.json()).toEqual({ projects: ['b', 'a'] })
    expect(seen).toEqual([{ parent: 'jurisdictions/131148/projects/-', fiscal_year: { min: 2025, max: 2025 }, order_by: [{ column: 'settled_yen', desc: true }], page_size: 1000 }])
    expect((await get('/data/jurisdictions/999999/sitemap-projects.json', { ...env, FISCAL })).status).toBe(404)
    const down = await get('/data/jurisdictions/131148/sitemap-projects.json', DOWN)
    expect(down.status).toBe(502)
    expect(down.headers.get('Cache-Control')).toBe('no-store')
  })
  test('収録の数は、予算か決算のある自治体とその年度、重ねて数えない出典で答え、読めなければ数を出さない', async () => {
    const res = await get('/data/coverage.json')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ towns: [{ code: '131148', name: '中野区', prefecture: '東京都', path: '/tokyo/nakano', initialYears: [], settlementYears: [2024, 2025] }], documents: 3 })
    const down = await get('/data/coverage.json', DOWN)
    expect(down.status).toBe(502)
    expect(down.headers.get('Cache-Control')).toBe('no-store')
  })
  test('頁に出す年度は、予算と決算のどちらかがある新しい3年度で、決算があれば決算の年度とする', () => {
    expect(appYears({ initialYears: [2024, 2025, 2026], settlementYears: [2025] })).toEqual([
      { year: 2026, kind: 'initial' },
      { year: 2025, kind: 'settlement' },
      { year: 2024, kind: 'initial' },
    ])
    expect(appYears({ initialYears: [2019, 2025], settlementYears: [2018] }).map((y) => y.year)).toEqual([2025, 2019, 2018])
    expect(appYears({ initialYears: [2026], settlementYears: [] })).toEqual([{ year: 2026, kind: 'initial' }])
    expect(appYears({ initialYears: [], settlementYears: [] })).toEqual([])
  })
})

describe('頁の path から自治体を引く', () => {
  const row = (code: string, slug: string) => ({ name: `jurisdictions/${code}`, slug, prefecture_slug: 'tochigi' })
  const asked: unknown[] = []
  const call = (async (_: string, input: { slug?: string; code?: string }) => {
    asked.push(input)
    return { jurisdictions: [row('090000', 'tochigi'), row('092037', 'tochigi')].filter((j) => (input.code ? j.name.endsWith(input.code) : j.slug === input.slug)) }
  }) as unknown as ApiCall
  const at = async (path: string) => (await jurisdictionAt(call, path))?.name ?? null
  test('都道府県と同じローマ字の市を取り違えず、自治体コードの path も受ける', async () => {
    expect(await at('/tochigi')).toBe('jurisdictions/090000')
    expect(await at('/tochigi/tochigi')).toBe('jurisdictions/092037')
    expect(await at('/tochigi/092037')).toBe('jurisdictions/092037')
    expect(await at('/tochigi/090000')).toBeNull()
    expect(await at('/tochigi/sano')).toBeNull()
  })
  test('都道府県で始まらない path と、ローマ字でもコードでもない名前は API を呼ばない', async () => {
    asked.length = 0
    for (const path of ['/wp-admin/setup', '/tochigi/a.php', '/tochigi/Sano', `/tochigi/${'a'.repeat(51)}`]) expect(await at(path)).toBeNull()
    expect(asked).toEqual([])
  })
})

describe('お金の流れ', () => {
  test('全款を返し、1000件を超える項を省略しない', async () => {
    const north: Env = { ...env, ...fixtureApi({ code: '131172', name: '北区', extraNodes: Array.from({ length: 1001 }, (_, i) => node({ node_id: id(1000 + i), parent_node_id: id(2), node_kind: '項', name: `追加項${i}`, amount_yen: 0, fiscal_year: 2025 })) }) }
    const flows = await loadFlow(north, '131172', 2025, 'moku')
    expect(flows).toHaveLength(2)
    expect(flows.find((flow) => flow.kan.id === id(2))!.kou).toHaveLength(1002)
    expect(flows.find((flow) => flow.kan.id === id(1))!.kou[0]!.moku.map((m) => m.name)).toEqual(['保育園費'])
  })

  test('印字のない項金額と印字された0円を区別して返す', async () => {
    const missing: Env = { ...env, ...fixtureApi({ code: '132012', name: '八王子市', extraNodes: [
      node({ node_id: id(20), parent_node_id: id(1), node_kind: '項', name: '子ども費', amount_yen: null, fiscal_year: 2025 }),
      node({ node_id: id(21), parent_node_id: id(2), node_kind: '項', name: '総務管理費', amount_yen: 0, fiscal_year: 2025 }),
    ] }) }
    for (const depth of ['kou', 'moku']) {
      const flows = await loadFlow(missing, '132012', 2025, depth as FlowDepth)
      expect(flows.find((flow) => flow.kan.id === id(1))!.kou[0]!.amountMissing).toBe(true)
      expect(flows.find((flow) => flow.kan.id === id(2))!.kou[0]!.amountMissing).toBeUndefined()
      expect(flows.find((flow) => flow.kan.id === id(2))!.kou[0]!.yen).toBe(0)
    }
  })
  test('決算の要約は印字の款を金額の多い順に並べ、総額は款の和になる', async () => {
    const summary = await loadSettlementSummary({ ...env, ...fixtureApi({ code: '132012', name: '八王子市' }) }, '132012', 2025)
    expect(summary.kan.length).toBeGreaterThan(1)
    expect(summary.kan.map((k) => k.yen)).toEqual(summary.kan.map((k) => k.yen).sort((a, b) => b - a))
    expect(summary.yen).toBe(summary.kan.reduce((s, k) => s + k.yen, 0))
  })
})

describe('自治体の検索（/api/jurisdictions）', () => {
  test('語に当たる自治体だけを返し、引数の形が違えば 400、流量の binding が無ければ 503', async () => {
    const hits = (await (await get('/api/jurisdictions?name=中野')).json()) as { entries: { name: string; path: string }[]; next: string | null }
    expect(hits.entries.map((h) => [h.name, h.path])).toEqual([['中野区', '/tokyo/nakano']])
    expect(hits.next).toBeNull()
    expect(await (await get('/api/jurisdictions?name=存在しない')).json()).toEqual({ entries: [], next: null })
    expect(await (await get('/api/jurisdictions?name=&cursor=1')).json()).toEqual({ entries: [], next: null })
    expect((await get('/api/jurisdictions?name=中野&cursor=a%2Fb')).status).toBe(400)
    expect((await get('/api/jurisdictions?name=中野&cursor=p1')).status).toBe(400)
    expect((await get(`/api/jurisdictions?name=中野&cursor=${'a'.repeat(513)}`)).status).toBe(400)
    expect(((await (await get('/api/jurisdictions?code=131148')).json()) as { name: string }[]).map((h) => h.name)).toEqual(['中野区'])
    expect(await (await get('/api/jurisdictions?code=131016')).json()).toEqual([])
    expect(await (await get('/api/jurisdictions?code=131024')).json()).toEqual([])
    expect((await get('/api/jurisdictions?code=nakano')).status).toBe(400)
    expect((await get(`/api/jurisdictions?name=${'あ'.repeat(51)}`)).status).toBe(400)
    expect((await get('/api/jurisdictions?q=中野')).status).toBe(400)
    expect((await get('/api/jurisdictions?name=中野', API)).status).toBe(503)
  })
  test('view=card は、最新の資料の総額・1人あたり・款を多い順に足し、最新の頁へ繋ぐ', async () => {
    const rich: Env = { ...env, ...fixtureApi({ extraNodes: [node({ node_id: id(4), node_kind: '款', name: '福祉費', amount_yen: 99_999_999_000, fiscal_year: 2025 })] }) }
    const [card] = (await (await get('/api/jurisdictions?view=card&code=131148&code=131016', rich)).json()) as TownCard[]
    expect(card).toEqual({
      code: '131148', name: '中野区', prefecture: '東京都', kind: '区', path: '/tokyo/nakano',
      budget: { label: 'R7年度 決算', yen: 100_000_000_000, perHead: Math.round(100_000_000_000 / populationsOf('131148').at(-1)!.people), kan: [{ name: '福祉費', yen: 99_999_999_000 }, { name: '子ども教育費', yen: 600 }, { name: '総務費', yen: 400 }] },
      doors: [{ screen: 'money', href: '/tokyo/nakano/2025/budget' }, { screen: 'settled', href: '/tokyo/nakano/2025/settlement' }, { screen: 'projects', href: '/tokyo/nakano/2025/projects' }, { screen: 'finance', href: '/tokyo/nakano/finance' }],
    })
    expect(((await (await get('/api/jurisdictions?view=card&name=')).json()) as { entries: TownCard[] }).entries.map((t) => [t.name, t.budget?.yen])).toEqual([['中野区', 1000]])
    expect(((await (await get('/api/jurisdictions?view=card&name=&prefecture=09')).json()) as { entries: TownCard[] }).entries).toEqual([])
    expect((await get('/api/jurisdictions?code=131148&code=131016')).status).toBe(400)
    expect((await get('/api/jurisdictions?view=card&name=&prefecture=x')).status).toBe(400)
  })
  test.each([
    ['しながわ', '品川区'], ['シナガワ', '品川区'], ['shinagawaku', '品川区'], ['しなg', '品川区'], ['東京都品川区', '品川区'], ['おおた', '大田区'], ['こうとう', '江東区'],
    ['ふっさ', '福生市'], ['はちおうじ', '八王子市'], ['くるめ', '東久留米市'], ['京都', ''], ['とうきょうと', '東京都・品川区・大田区・江東区・福生市・八王子市・東久留米市'],
  ])('「%s」で %s が当たる', (q, names) => {
    const towns = [['130001', '東京都', '/tokyo'], ['131091', '品川区', '/tokyo/shinagawa'], ['131113', '大田区', '/tokyo/ota'], ['131083', '江東区', '/tokyo/koto'], ['132187', '福生市', '/tokyo/fussa'], ['132012', '八王子市', '/tokyo/hachioji'], ['132225', '東久留米市', '/tokyo/higashikurume']]
    const entries = towns.map(([code, name, path]) => ({ code, name, path, prefecture: '東京都' }) as CatalogEntry)
    expect(searchTowns(entries, q).map((e) => e.name).sort().join('・')).toBe(names.split('・').sort().join('・'))
  })
  test('予算だけの自治体も、検索に出る', async () => {
    const budgetOnly: Env = { ...env, ...fixtureApi({ documents: ['initial'] }) }
    expect(((await (await get('/api/jurisdictions?name=中野', budgetOnly)).json()) as { entries: { name: string }[] }).entries.map((h) => h.name)).toEqual(['中野区'])
  })
})

describe('事業の読み込み（/api/projects）', () => {
  const H = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  const query = { code: '131148', year: 2025, kind: 'settlement', filter: 'all' }
  const post = (body: unknown, e: Env = env) => fetchRoute(new Request('https://fudoki.dev/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), e)
  test('内部の RPC で読み、引数の形が違えば 400、流量の binding が無ければ 503', async () => {
    const seen: unknown[] = []
    const FISCAL: Env['FISCAL'] = {
      call: async (name, input) => (seen.push([name, input]), { ok: true, value: { project_years: [], next_page_token: null } as never }),
      tools: async () => [],
    }
    const ok = await post({ query }, { ...env, FISCAL })
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ rows: [], next: null })
    expect(seen.map((s) => (s as [string])[0])).toEqual(['search_project_years'])
    expect((await post({ query: { ...query, code: 'nakano' } })).status).toBe(400)
    expect((await post({ query: { ...query, subjects: ['x'] } })).status).toBe(400)
    expect((await post({ query, token: 'a'.repeat(513) })).status).toBe(400)
    expect((await get(`/api/projects/${H}?year=2025&kind=other`)).status).toBe(400)
    expect((await get('/api/projects/xyz?year=2025&kind=settlement')).status).toBe(400)
    expect((await get(`/api/projects?detail=${H}&year=20255&kind=initial`)).status).toBe(400)
    expect((await post({ query }, API)).status).toBe(503)
  })
  test('まちの札（/api/jurisdictions/:code）は形が違えば 400、未収録・頁に無い年度は 404、API に繋がらなければ 502', async () => {
    expect((await get('/api/jurisdictions/nakano?year=2025')).status).toBe(400)
    expect((await get('/api/jurisdictions/131148?year=25')).status).toBe(400)
    expect((await get('/api/jurisdictions/131016')).status).toBe(404)
    expect((await get('/api/jurisdictions/131024')).status).toBe(404)
    expect((await get('/api/jurisdictions/131148?year=1999')).status).toBe(404)
    expect((await get('/api/jurisdictions/131148?year=2025', { ...env, ...DOWN })).status).toBe(502)
  })
})

describe('最初の画面に要らない分', () => {
  test('目の内訳（/api/jurisdictions/:code/:year/breakdowns）は、開いた目の節と事業だけを返し、形が違えば 400、流量の binding が無ければ 503、API に繋がらなければ 502', async () => {
    const uuid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
    const detail = (n: number, moku: number, axis: string, name: string, amount_yen: number) => node({ node_id: uuid(n), parent_node_id: uuid(moku), axis, is_subject: false, node_kind: axis, name, amount_yen, fiscal_year: 2025 })
    const open: Env = { ...env, ...fixtureApi({ extraNodes: [detail(1, 90, '備考', '保育園の運営', 300), detail(2, 90, '節', '委託料', 100), detail(3, 90, '節', '扶助費', 200), detail(4, 91, '備考', '予備費', 5)] }) }
    const at = (q: string, e: Env = open) => get(`/api/jurisdictions/131148/2025/breakdowns?${q}`, e)
    const read = async (q: string) => (await (await at(q)).json()) as Record<string, { setsu: { name: string; detailId?: string }[]; projects?: { name: string }[] }>
    const one = await read(`side=expenditure&kind=settlement&subject=${uuid(90)}`)
    expect(Object.keys(one)).toEqual([uuid(90)])
    expect(one[uuid(90)]!.setsu.map((s) => s.name)).toEqual(['扶助費', '委託料'])
    expect(one[uuid(90)]!.projects!.map((s) => s.name)).toEqual(['保育園の運営'])
    const all = await read('side=expenditure&kind=settlement')
    expect(all[uuid(91)]!.setsu).toEqual([expect.objectContaining({ name: '予備費', detailId: uuid(4) })])
    for (const q of ['kind=settlement', 'side=expenditure&kind=other', 'side=expenditure&kind=settlement&subject=x', 'side=expenditure&kind=settlement&account=', 'side=revenue&kind=settlement&setsu=委託料']) expect((await at(q)).status).toBe(400)
    expect((await at('side=expenditure&kind=settlement', API)).status).toBe(503)
    expect((await at('side=expenditure&kind=settlement', { ...env, ...DOWN })).status).toBe(502)
  })
  test('事業の行の事業の ID（/api/jurisdictions/:code/:year/project-links）は形・資料の種類・内訳の ID が違えば 400、流量の binding が無ければ 503', async () => {
    const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
    expect((await get(`/api/jurisdictions/nakano/2025/project-links?kind=initial&detail=${id}`)).status).toBe(400)
    expect((await get(`/api/jurisdictions/131148/2025/project-links?kind=other&detail=${id}`)).status).toBe(400)
    expect((await get('/api/jurisdictions/131148/2025/project-links?kind=initial')).status).toBe(400)
    expect((await get('/api/jurisdictions/131148/2025/project-links?kind=initial&detail=x')).status).toBe(400)
    expect((await get(`/api/jurisdictions/131148/2025/project-links?kind=initial&${Array.from({ length: 101 }, (_, i) => `detail=${i.toString(16).padStart(64, '0')}`).join('&')}`)).status).toBe(400)
    expect((await get(`/api/jurisdictions/131148/2025/project-links?kind=initial&detail=${id}`, API)).status).toBe(503)
  })
})

describe('町の頁の URL の振り分け', () => {
  const town = new Hono<{ Bindings: Env }>()
  const ok = (p: unknown) => Response.json(p)
  town.get('/:prefecture/finance', async (c) => ok(await financeProps(c, townPlace(c))))
  town.get('/:prefecture/:name/finance', async (c) => ok(await financeProps(c, townPlace(c))))
  town.get('/:prefecture/:name/budget', async (c) => ok(await moneyProps(c, placeOf(c), 'initial')))
  town.get('/:prefecture/:name/settlement', async (c) => ok(await moneyProps(c, placeOf(c), 'settlement')))
  town.get('/:prefecture/:name/projects', async (c) => ok(await projectsProps(c, placeOf(c))))
  town.get('/:prefecture/:name/:year/budget', async (c) => ok(await moneyProps(c, placeOf(c), 'initial')))
  town.get('/:prefecture/:name/:year/settlement', async (c) => ok(await moneyProps(c, placeOf(c), 'settlement')))
  town.get('/:prefecture/:name/:year/projects', async (c) => ok(await projectsProps(c, placeOf(c))))
  town.get('/:prefecture/:name/fields/:field', (c) => toProjects(c, placeOf(c)))
  town.get('/:prefecture/:name/:year/fields/:field', (c) => toProjects(c, placeOf(c)))
  town.get('/:prefecture/:name/:year/finance', () => new Response(null, { status: 404 }))
  town.get('/:prefecture/:name/:year', (c) => toYear(c, placeOf(c)))
  town.get('/:prefecture/:name', async (c) => {
    const place = placeOf(c)
    return place.year === undefined ? ok(await hubProps(c, place.path)) : toYear(c, place)
  })
  const settledOnly: Env = { ...fixtureApi(), VIEW_RATE_LIMIT: env.VIEW_RATE_LIMIT }
  const budgetOnly: Env = { ...fixtureApi({ documents: ['initial'] }), VIEW_RATE_LIMIT: env.VIEW_RATE_LIMIT }
  const withBudget: Env = { ...fixtureApi({ documents: ['initial', 'settlement'] }), VIEW_RATE_LIMIT: env.VIEW_RATE_LIMIT }
  const down: Env = { ...env, ...DOWN }
  const open = async (path: string, e: Env) => {
    const res = await town.request(`https://fudoki.dev${path}`, {}, e)
    return `${res.status} ${res.headers.get('Location') ?? ''}`.trim()
  }
  test.each([
    ['/tokyo/nakano/budget', withBudget, '404'],
    ['/tokyo/nakano/settlement', withBudget, '404'],
    ['/tokyo/nakano/projects', withBudget, '404'],
    ['/tokyo/nakano/2025', withBudget, '301 /tokyo/nakano/2025/budget'],
    ['/tokyo/nakano/2025', settledOnly, '301 /tokyo/nakano/2025/settlement'],
    ['/tokyo/nakano', budgetOnly, '200'],
    ['/tokyo/nakano/finance', budgetOnly, '200'],
    ['/tokyo/nakano/2025', budgetOnly, '301 /tokyo/nakano/2025/budget'],
    ['/tokyo/nakano/fields/other', withBudget, '404'],
    ['/tokyo/nakano', down, '502'],
    ['/tokyo/sumida', withBudget, '404'],
    ['/tokyo/chiyoda', withBudget, '200'],
    ['/tokyo/chiyoda/finance', withBudget, '200'],
    ['/tokyo/chiyoda/2026/budget', withBudget, '200'],
    ['/tokyo/chiyoda/2025/settlement', withBudget, '200'],
    ['/tokyo/chiyoda/2026/projects', withBudget, '200'],
    ['/tokyo/chiyoda/2024/budget', withBudget, '404'],
    ['/tokyo/nakano/1999/settlement', withBudget, '404'],
    ['/tokyo/nakano/2024/fields/other', withBudget, '301 /tokyo/nakano/2024/projects'],
    ['/tokyo/nakano/2025/finance', withBudget, '404'],
    ['/tokyo/2025/finance', withBudget, '404'],
    ['/tokyo/nakano/1999', withBudget, '301 /tokyo/nakano/1999/settlement'],
    ['/tokyo/nakano/abc', withBudget, '404'],
    ['/tokyo/nakano?account=x', withBudget, '404'],
    ['/tokyo/nakano/finance?account=x', withBudget, '404'],
    ['/tokyo/nakano/2025/projects?account=x', withBudget, '404'],
  ] as const)('%s', async (path, e, want) => {
    expect(await open(path, e)).toBe(want)
  })
  test.each([['/tokyo/nakano', ['list_jurisdictions']], ['/tokyo/nakano/finance', ['list_jurisdictions']], ['/tokyo/nakano/budget', []], ['/tokyo/budget', []]] as [string, string[]][])('%s が API を呼ぶのは %p だけ', async (path, want) => {
    const asked: string[] = []
    const FISCAL: Env['FISCAL'] = { ...env.FISCAL!, call: async (name, input) => (asked.push(name), env.FISCAL!.call(name, input)) }
    await open(path, { ...env, FISCAL })
    expect(asked).toEqual(want)
  })
})
