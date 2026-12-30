import * as React from 'react'
import { useNavigation, useRouter } from '@void/react'
import { ArrowDownIcon, FunnelIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { MoreDots } from '@/components/more-dots'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { useDock } from '../dock'
import type { Opened } from '../html'
import { appPageYears, reiwa, SCREENS, screenPath, type PageData } from '../types'
import { listKey, listPage, type ListQuery } from '../app/api'
import { yearView, type Proj, type Snapshot, type YearView } from '../app/data'
import { Infinite, LoadFailed, Mark, ProjectLink, RowsSkeleton, projectHref, yenText } from '../app/parts'
import { ClientSuspense, FAILED, type Resources } from '../app/resource'
import { NotRecorded, Reload, TownFrame, useTown } from '../app/town'
import { leaveList } from '../project/trail'

export type ProjectsProps = { data: PageData; year: number; snapshot?: Snapshot; opened?: Opened; sitekey: string }

type ListCtx = { v: YearView; res: Resources; base: string; openProject: (id: string, at: number) => void }
const List = React.createContext<ListCtx>(null!)
const useList = () => React.useContext(List)

export function ProjectsScreen({ data, year, snapshot, sitekey }: ProjectsProps) {
  useDock({ name: data.name, code: data.code, sitekey, year, section: SCREENS.projects.label, askLabel: `${SCREENS.projects.label}について質問` })
  const res = useTown(data, snapshot)
  const router = useRouter()
  const idle = useNavigation().state === 'idle'
  const years = React.useMemo(() => appPageYears(data), [data])
  const [filter, setFilter] = React.useState('all')
  const [query, setQuery] = React.useState('')
  React.useEffect(() => {
    if (!idle) return
    const q = new URLSearchParams(location.search)
    const f = q.get('filter')
    if (f && ['all', 'new', 'ended'].includes(f)) setFilter(f)
    if (q.has('q')) setQuery(q.get('q')!.trim())
  }, [idle])
  React.useEffect(() => {
    if (!idle) return
    const q = new URLSearchParams(location.search)
    const set = (k: string, x: string) => (x ? q.set(k, x) : q.delete(k))
    set('q', query)
    set('filter', filter === 'all' ? '' : filter)
    const next = location.pathname + (q.size ? `?${q}` : '') + location.hash
    if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', next)
  }, [idle, query, filter])
  const v = React.useMemo(() => (snapshot?.years[year] ? yearView(snapshot) : undefined), [snapshot, year])
  const openProject = (id: string, at: number) => {
    const href = projectHref(data.path, id, at)
    leaveList(data.path, href)
    void router.visit(href)
  }
  const yearHref = (y: number) => screenPath(data.path, 'projects', y)
  if (!years.includes(year)) {
    const nearby = years[0]
    return (
      <TownFrame data={data} title={SCREENS.projects.label} year={nearby === undefined ? undefined : { years, current: year, hrefOf: yearHref }}>
        <div className="pt-6">
          <NotRecorded label={SCREENS.projects.label} year={year} nearby={nearby === undefined ? undefined : { year: nearby, href: yearHref(nearby) }} />
        </div>
      </TownFrame>
    )
  }
  if (!snapshot) return <Reload />
  return (
    <TownFrame data={data} title={v ? SCREENS.projects.label : undefined} year={{ years, current: year, hrefOf: yearHref }}>
      {v ? (
        <List.Provider value={{ v, res, base: data.path, openProject }}>
          <div className="pt-6">
            <ProjectsTab filter={filter} setFilter={setFilter} q={query} setQ={setQuery} />
          </div>
        </List.Provider>
      ) : null}
    </TownFrame>
  )
}

function Paged<T, P extends { rows: T[]; next: string | null }>({ k, first, next, list }: { k: string; first: () => Promise<P>; next: (token: string) => Promise<P>; list: (rows: T[]) => React.ReactNode }) {
  const { res } = useList()
  const page = React.use(res.get(k, first))
  const [tries, bump] = React.useReducer((x: number) => x + 1, 0)
  const loading = React.useRef(false)
  if (page === FAILED) return <LoadFailed />
  const more = () => {
    if (loading.current || !page.next) return
    loading.current = true
    next(page.next).then(
      (p) => {
        res.set(k, { ...page, rows: [...page.rows, ...p.rows], next: p.next })
        loading.current = false
        bump()
      },
      () => setTimeout(() => {
        loading.current = false
        bump()
      }, 3000),
    )
  }
  return (
    <>
      {list(page.rows)}
      {page.next ? <MoreDots key={`${page.rows.length}:${tries}`} onVisible={more} /> : null}
    </>
  )
}


function ProjectList({ q, pending, empty }: { q: ListQuery; pending: boolean; empty: React.ReactNode }) {
  const table = (rows: Proj[]) => (
    <div aria-busy={pending} className={cn('transition-opacity duration-150 motion-reduce:transition-none', pending && 'opacity-50')}>
      <ProjectTable rows={rows} ended={q.filter === 'ended'} />
    </div>
  )
  return <Paged k={listKey(q)} first={() => listPage(q)} next={(t) => listPage(q, t)} list={(rows: Proj[]) => (rows.length ? table(rows) : empty)} />
}

const projectFeatures = tableFeatures({})
const projectColumn = createColumnHelper<typeof projectFeatures, Proj & { rank: number }>()


function ProjectNameCell({ p }: { p: Proj }) {
  const { v, base } = useList()
  const ended = v.isEnded(p)
  return (
    <span className="block [overflow-wrap:anywhere]">
      {p.id.startsWith('moku:') ? <span>{p.name}</span> : <ProjectLink href={projectHref(base, p.id)}>{p.name}</ProjectLink>}
      {ended || v.isNew(p) ? <span className="ml-2 inline-flex align-middle">{ended ? <Mark kind="ended" label="終了した事業" className="size-5" /> : <Mark kind="new" label="新規の事業" className="size-5" />}</span> : null}
    </span>
  )
}

function ProjectTable({ rows, ended }: { rows: Proj[]; ended?: boolean }) {
  const { v, openProject } = useList()
  const by = ended ? v.year - 1 : v.year
  const amount = `${reiwa(by)} ${v.label(by)}`
  const graded = rows.some((p) => 'grade' in p && p.grade)
  const columns = React.useMemo(() => projectColumn.columns([
    projectColumn.accessor('rank', { header: () => <span className="sr-only">順位</span>, cell: (c) => c.getValue(), meta: { className: 'w-8 pr-0 text-right tabular-nums' } }),
    projectColumn.display({ id: 'name', header: '事業名', cell: (c) => <ProjectNameCell p={c.row.original} />, meta: { className: 'whitespace-normal' } }),
    projectColumn.accessor('yen', { header: () => <span className="inline-flex items-center gap-1">{amount}<ArrowDownIcon className="size-3.5" aria-label="多い順" /></span>, cell: (c) => (c.getValue() == null ? '—' : yenText(c.getValue()!)), meta: { className: 'w-40 text-right tabular-nums' } }),
    ...(graded ? [projectColumn.accessor('grade', { header: '評価', cell: (c) => c.getValue() ?? '', meta: { className: '@max-3xl:hidden w-16 text-center' } })] : []),
  ]), [amount, graded])
  const data = React.useMemo(() => rows.map((p, i) => ({ ...p, rank: i + 1 })), [rows])
  const table = useTable({ features: projectFeatures, columns, data, getRowId: (p) => p.id })
  const cls = (meta: unknown) => (meta as { className?: string } | undefined)?.className
  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((g) => (
          <TableRow key={g.id} className="hover:bg-transparent">
            {g.headers.map((h) => (
              <TableHead key={h.id} aria-sort={h.column.id === 'yen' ? 'descending' : undefined} className={cn('h-9 font-normal', cls(h.column.columnDef.meta))}>
                {h.isPlaceholder ? null : <table.FlexRender header={h} />}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => {
          const moku = row.original.id.startsWith('moku:')
          return (
            <TableRow key={row.id} onClick={moku ? undefined : () => openProject(row.original.id, by)} className={moku ? 'hover:bg-transparent' : 'cursor-pointer hover:bg-card'}>
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className={cn('py-3', cls(cell.column.columnDef.meta))}>
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}


const KINDS = [
  { id: 'all', label: 'すべて', note: null },
  { id: 'new', label: '新規', note: 'この年度に初めて出てきた事業' },
  { id: 'ended', label: '終了', note: '前の年度が最後で、この年度には無い事業' },
] as const

function KindFilter({ filter, setFilter }: { filter: string; setFilter: (f: string) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-3">
      <FunnelIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
      <ToggleGroup aria-label="事業を絞り込む" variant="filter" size="filter" value={[filter]} onValueChange={(x) => x[0] && setFilter(x[0])}>
        {KINDS.map((k) => <ToggleGroupItem key={k.id} value={k.id}>{k.label}</ToggleGroupItem>)}
      </ToggleGroup>
    </div>
  )
}

function SearchField({ text, onText }: { text: string; onText: (t: string) => void }) {
  const input = React.useRef<HTMLInputElement>(null)
  const clear = () => {
    onText('')
    input.current?.focus()
  }
  return (
    <InputGroup className="h-12 border-muted-foreground bg-background dark:bg-background">
      <InputGroupAddon className="pl-3"><MagnifyingGlassIcon className="size-5 text-primary" aria-hidden="true" /></InputGroupAddon>
      <InputGroupInput ref={input} value={text} onChange={(e) => onText(e.target.value)} placeholder="事業名・担当の課で検索" enterKeyHint="search" autoComplete="off" className="h-full md:text-base" aria-label="事業を検索" />
      {text ? <InputGroupAddon align="inline-end"><InputGroupButton size="icon-sm" aria-label="検索を消す" onClick={clear} className="size-10"><XIcon className="size-4" /></InputGroupButton></InputGroupAddon> : null}
    </InputGroup>
  )
}

function NoProjects({ q, kind, clearText, clearKind }: { q: string; kind: string | null; clearText: () => void; clearKind: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-10 text-center">
      <p role="status" className="[overflow-wrap:anywhere]">{kind ? `「${kind}」に、` : ''}{q ? `「${q}」を含む` : kind ? '当てはまる' : ''}事業はありません</p>
      {kind ? <Button variant="outline" size="lg" onClick={clearKind}>絞り込みを外す</Button> : q ? <Button variant="outline" size="lg" onClick={clearText}>検索を消す</Button> : null}
    </div>
  )
}

function ProjectsTab({ filter: picked, setFilter, q, setQ }: { filter: string; setFilter: (f: string) => void; q: string; setQ: (q: string) => void }) {
  const { v, res } = useList()
  const filter = v.comparable ? picked : 'all'
  const [text, setText] = React.useState(q)
  React.useEffect(() => setText((t) => (t.trim() === q ? t : q)), [q])
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const onText = (t: string) => {
    setText(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setQ(t.trim()), t ? 300 : 0)
  }
  const shownKind = React.useDeferredValue(picked)
  const shownText = React.useDeferredValue(q)
  const queryOf = (f: string, t: string) => v.query((v.comparable ? f : 'all') as ListQuery['filter'], t ? { q: t } : {})
  const wanted = queryOf(picked, text.trim())
  const shown = queryOf(shownKind, shownText)
  const pending = !!v.hasProjects && listKey(wanted) !== listKey(shown) && !res.peek(listKey(wanted))
  const kindOf = (f: string) => KINDS.find((k) => k.id === f && k.note)
  const kind = kindOf(filter)
  const empty = <NoProjects q={v.hasProjects ? shownText : q} kind={kindOf(v.hasProjects ? shown.filter : filter)?.label ?? null} clearText={() => onText('')} clearKind={() => setFilter('all')} />
  const body = () => {
    if (!v.hasProjects) {
      const moku = v.mokuRows.filter((p) => !q || p.name.includes(q))
      return moku.length ? <Infinite items={moku} list={(rows) => <ProjectTable rows={rows} />} /> : empty
    }
    return (
      <ClientSuspense fallback={<RowsSkeleton />} ready={!!res.peek(listKey(shown))}>
        <ProjectList q={shown} pending={pending} empty={pending ? <RowsSkeleton /> : empty} />
      </ClientSuspense>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:gap-6">
          <SearchField text={text} onText={onText} />
          {v.comparable ? <KindFilter filter={filter} setFilter={setFilter} /> : null}
        </div>
        {kind ? <p className="text-sm text-muted-foreground">{kind.note}</p> : null}
      </div>
      {v.hasProjects === undefined ? <RowsSkeleton /> : body()}
    </div>
  )
}
