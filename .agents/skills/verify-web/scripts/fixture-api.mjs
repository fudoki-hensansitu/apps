import { readFileSync } from 'node:fs'

const { jurisdiction, projects } = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'))
const MAX_YEARS = Number(process.env.FIXTURE_SEARCH_YEARS ?? 3)
const LATEST = 2026
const ORIGIN = 'f'.repeat(64)
const parent = jurisdiction.name
const uuid = (kind, n) => `${String(kind).padStart(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`
const projectName = (id) => `${parent}/projects/${id}`
const evaluationName = (year) => `${parent}/evaluations/${uuid(9, year)}`
const expenditureName = (year) => `${parent}/expenditures/${uuid(8, year)}`
const error = (code, message) => Object.assign(new Error(message), { code })
const find = (id) => {
  const p = projects.find((x) => x.id === id)
  if (!p) throw error('NOT_FOUND', `fixtures.json に無い事業です: ${id}`)
  return p
}
const yearsOf = (p) => Object.keys(p.initial).map(Number).sort((a, b) => a - b)
const yearRow = (p, year) => ({
  kind: 'initial',
  name: `${projectName(p.id)}/years/${year}`,
  display_name: p.name,
  initial: { detail: `${expenditureName(year)}/details/${p.id}`, subject: `${expenditureName(year)}/subjects/${uuid(7, 1)}`, amount_yen: p.initial[year] },
})
const inSpan = (span) => {
  if (span.max - span.min + 1 > MAX_YEARS) throw error('INVALID_ARGUMENT', `fiscal_year は最大 ${MAX_YEARS} 年です`)
  return (year) => span.min <= year && year <= span.max
}

const ops = {
  list_jurisdictions: () => ({ jurisdictions: [jurisdiction], next_page_token: null }),
  get_jurisdiction: () => jurisdiction,
  get_project: ({ name }) => {
    const p = find(name.split('/').at(-1))
    const years = yearsOf(p)
    const last = years.at(-1)
    return {
      name,
      display_name: p.name,
      account_name: '一般会計',
      parent_project: p.parent && projectName(p.parent),
      first_year: { kind: 'before_coverage', fiscal_year: years[0] },
      last_year: last === LATEST ? { kind: 'latest' } : { kind: 'confirmed', fiscal_year: last },
    }
  },
  list_project_years: (input) => {
    const p = find(input.parent.split('/').at(-1))
    return { project_years: yearsOf(p).map((y) => yearRow(p, y)), next_page_token: null }
  },
  search_project_years: ({ fiscal_year, where }) => {
    const within = inSpan(fiscal_year)
    const parents = where?.parent_project_id?.eq
    if (!parents) throw error('UNIMPLEMENTED', 'search_project_years は parent_project_id の検索だけに応えます')
    const rows = projects.filter((p) => parents.includes(p.parent)).flatMap((p) => yearsOf(p).filter(within).map((y) => yearRow(p, y)))
    return { project_years: rows.sort((a, b) => b.initial.amount_yen - a.initial.amount_yen), next_page_token: null, origins: [] }
  },
  search_evaluation_sheets: ({ fiscal_year, where }) => {
    const within = inSpan(fiscal_year)
    const ids = where?.project_id?.eq ?? []
    const sheets = projects
      .filter((p) => ids.includes(p.id))
      .flatMap((p) =>
        Object.entries(p.grades ?? {})
          .filter(([year]) => within(Number(year)))
          .map(([year, grade]) => ({
            name: `${evaluationName(year)}/sheets/${uuid(year, projects.indexOf(p))}`,
            display_name: p.name,
            department: null,
            direction: null,
            outlook: { code: 'keep', grade },
            budget_subject: { account_name: '一般会計', kan: null, kou: null, moku: null, project_name: p.name },
            budget_yen: p.initial[year],
            settled_yen: null,
            projects: [projectName(p.id)],
            origin_id: ORIGIN,
            page: Number(year) - 2000,
          }))
      )
    return { sheets, next_page_token: null, origins: sheets.length ? [{ origin_id: ORIGIN, title: '検証用の評価シート', url: 'https://example.com/sheets.pdf', landing_url: null, sha256: ORIGIN }] : [] }
  },
  get_evaluation: ({ name }) => ({ name, fiscal_year: Number(name.slice(-4)), origins: [] }),
  search_expenditure_subjects: ({ parent: expenditure }) => ({
    subjects: [{ level: 'kan', name: `${expenditure}/subjects/${uuid(7, 1)}`, code: '1', display_name: '総務費', parent_subject: null }],
    next_page_token: null,
    origins: [],
  }),
}

const reply = (id, result) => new Response(JSON.stringify({ jsonrpc: '2.0', id, result }), { headers: { 'content-type': 'application/json' } })
const realFetch = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init)
  if (new URL(request.url).host !== 'api.fudoki.dev') return realFetch(input, init)
  const { id, params } = await request.json()
  const { name, arguments: args } = params
  const span = args?.fiscal_year ? ` ${args.fiscal_year.min}-${args.fiscal_year.max}` : ''
  try {
    if (!ops[name]) throw error('UNIMPLEMENTED', `固定の応答に無い操作です: ${name}`)
    const value = ops[name](args)
    console.log(`[fixture-api] ${name}${span} ok`)
    return reply(id, { structuredContent: value, content: [] })
  } catch (e) {
    console.log(`[fixture-api] ${name}${span} ${e.code}`)
    return reply(id, { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: { code: e.code ?? 'INTERNAL', message: e.message } }) }] })
  }
}
