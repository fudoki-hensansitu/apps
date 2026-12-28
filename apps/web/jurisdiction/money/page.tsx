import * as React from 'react'
import { Link as PlainLink, useNavigation, useRouter } from '@void/react'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Title } from '@/components/ui/title'
import { toggleVariants } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { RequestTown } from '../../nav/request-town'
import { FlowTable, openedAt, type Expanded, type Jump } from '../flow-table'
import { useDock } from '../dock'
import type { Opened } from '../html'
import { appPageYears, DOC_SCREENS, hasDocument, reiwa, SCREENS, screenPath, type AccountTotal, type Drill, type Moku, type BreakdownState, type MokuBreakdowns, type PageData, type PageFlow, type Screen } from '../types'
import { breakdowns, projectLinks } from '../app/api'
import { MoneyDetail } from '../app/money-detail'
import { projectHref } from '../app/parts'
import { FAILED, type Resources } from '../app/resource'
import { TownFrame, useMove, useMedia, useTown, YearMenu } from '../app/town'
import { forgetList } from '../project/trail'
import { NarrowFlow, WideFlow } from './flow-chart'
import { expenditureNodes, revenueNodes, type FlowNode, type FlowSide } from './flow-layout'
import { TotalSwitch, WideTotals, type Total } from './totals'

type Phase = 'initial' | 'settlement'
export type MoneyProps = { data: PageData; year: number; phase: Phase; accounts: AccountTotal[]; opened?: Opened; flow?: PageFlow; sitekey: string }

const TAB_OF = { initial: 'money', settlement: 'settled' } as const
const GENERAL = '一般会計'
const SEGMENT = 'h-10 rounded-full bg-secondary p-1'
const SEGMENT_ITEM = 'h-8 rounded-full! text-secondary-foreground'

export function MoneyScreen({ data, year, phase, accounts, flow, sitekey }: MoneyProps) {
  const label = SCREENS[TAB_OF[phase]].label
  useDock({ name: data.name, code: data.code, sitekey, year, section: label, askLabel: `${label}について質問` })
  const res = useTown(data)
  const navigation = useNavigation()
  const move = useMove()
  const years = React.useMemo(() => appPageYears(data), [data])
  const hrefOf = (y: number, screen: Screen = TAB_OF[phase]) => screenPath(data.path, screen, y)
  const recorded = hasDocument(data, year, phase)
  const nearby = recorded ? undefined : (phase === 'initial' ? data.initialYears : data.settlementYears).filter((y) => years.includes(y)).toSorted((a, b) => Math.abs(a - year) - Math.abs(b - year) || b - a)[0]
  const pickAccount = (account: string) => {
    const q = new URLSearchParams([...new URLSearchParams(location.search)].filter(([k]) => k === 'exp_q' || k === 'rev_q'))
    if (account !== GENERAL) q.set('account', account)
    move(hrefOf(year) + (q.size ? `?${q}` : ''))
  }
  return (
    <TownFrame
      data={data}
      title={<>{data.name}<span className="sr-only">の{label}</span></>}
      actions={
        <>
          <nav aria-label="予算と決算" className={cn('flex items-center', SEGMENT)}>
            {DOC_SCREENS.map((s) => (
              <PlainLink key={s} href={hrefOf(year, s)} aria-current={s === TAB_OF[phase] ? 'page' : undefined} className={cn(toggleVariants({ variant: 'pill', size: 'pill' }), s !== TAB_OF[phase] && 'text-secondary-foreground', 'no-underline md:px-4')}>{SCREENS[s].label}</PlainLink>
            ))}
          </nav>
          <YearMenu years={years} current={year} onChange={(y) => { if (y !== year) move(hrefOf(y)) }} />
        </>
      }
    >
      <div className="pt-6">
        {recorded ? (
          <MoneyBody key={`${year}-${phase}`} phase={phase} year={year} accounts={accounts} res={res} page={data} flow={flow} flowFailed={!flow && navigation.state === 'idle'} pickAccount={pickAccount} />
        ) : (
          <Empty className="flex-none rounded-2xl border border-solid border-border px-4 py-12">
            <p className="text-base font-semibold">{reiwa(year)}の{label}はまだ収録していません</p>
            {phase === 'settlement' ? <p className="text-sm text-muted-foreground">決算は年度が終わったあとに公開されます</p> : null}
            {nearby !== undefined ? (
              <Button nativeButton={false} render={<PlainLink href={hrefOf(nearby)} />} className="h-11 rounded-full px-5 no-underline">{reiwa(nearby)}の{label}を見る</Button>
            ) : null}
            <RequestTown className="text-sm text-muted-foreground">{label}の収録をリクエストする</RequestTown>
          </Empty>
        )}
      </div>
    </TownFrame>
  )
}

function AccountChips({ accounts, account, setAccount }: { accounts: AccountTotal[]; account: string; setAccount: (a: string) => void }) {
  if (accounts.length <= 1) return null
  return (
    <div className="-m-1 overflow-x-auto p-1 [scrollbar-width:none]">
      <ToggleGroup aria-label="会計" variant="chip" size="chip" value={[account]} onValueChange={(v) => { if (v[0]) setAccount(v[0] as string) }} className="@4xl:w-full @4xl:flex-wrap">
        {accounts.map((x) => (
          <ToggleGroupItem key={x.name} value={x.name} className={cn('max-w-none', x.name !== account && 'border-secondary bg-secondary text-secondary-foreground hover:bg-accent')}>{x.name}</ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

type SideRead = { byMoku: Record<string, BreakdownState>; all?: MokuBreakdowns | 'loading' | 'failed' }

const breakdownOf = ({ byMoku, all }: SideRead, moku: string): BreakdownState | undefined => (typeof all === 'object' ? (all[moku] ?? { setsu: [] }) : byMoku[moku])

const withBreakdowns = (drills: Drill[], read: SideRead): Drill[] =>
  drills.map((k) => ({ ...k, kou: k.kou.map((o) => ({ ...o, moku: o.moku.map((m) => ({ ...m, breakdown: breakdownOf(read, m.id) })) })) }))

function readBreakdowns(res: Resources, code: string, { year, phase, account }: PageFlow, part: { side: FlowSide; subject?: string; setsu?: string }) {
  const query = { ...part, kind: phase, account }
  const key = `breakdowns:${code}:${year}:${JSON.stringify(query)}`
  res.forgetFailed(key)
  return res.get(key, () => breakdowns(code, year, query))
}

function useBreakdowns(res: Resources, code: string, flow: PageFlow) {
  const [read, setRead] = React.useState<Record<FlowSide, SideRead>>({ revenue: { byMoku: {} }, expenditure: { byMoku: {} } })
  const change = (side: FlowSide, next: (s: SideRead) => SideRead) => setRead((r) => ({ ...r, [side]: next(r[side]) }))
  const load = (side: FlowSide, moku: string) => {
    const put = (state: BreakdownState) => change(side, (s) => ({ ...s, byMoku: { ...s.byMoku, [moku]: state } }))
    put('loading')
    void readBreakdowns(res, code, flow, { side, subject: moku }).then((x) => put(x === FAILED ? 'failed' : (x[moku] ?? { setsu: [] })))
  }
  const loadAll = (side: FlowSide) => {
    const put = (all: SideRead['all']) => change(side, (s) => ({ ...s, all }))
    put('loading')
    void readBreakdowns(res, code, flow, { side }).then((x) => put(x === FAILED ? 'failed' : x))
  }
  return { read, load, loadAll }
}

type BodyProps = { phase: Phase; year: number; accounts: AccountTotal[]; res: Resources; page: PageData; flow?: PageFlow; flowFailed: boolean; pickAccount: (account: string) => void }

function MoneyBody({ phase, year, accounts, res, page, flow, flowFailed, pickAccount }: BodyProps) {
  const router = useRouter()
  const [account, setAccountState] = React.useState(flow?.account ?? GENERAL)
  React.useEffect(() => setAccountState(flow?.account ?? GENERAL), [flow?.account])
  const setAccount = (a: string) => {
    setAccountState(a)
    pickAccount(a)
  }
  const shown = flow && flow.year === year && flow.phase === phase && flow.account === account ? flow : undefined
  const total = accounts.find((x) => x.name === account)?.yen ?? 0
  return (
    <div className="flex flex-col gap-6">
      <AccountChips accounts={accounts} account={account} setAccount={setAccount} />
      {shown ? (
        <Breakdown key={account} res={res} flow={shown} total={total} pop={account === GENERAL ? (page.population?.people ?? 0) : 0} page={page} />
      ) : flowFailed ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 py-6 text-sm text-destructive">
          <p>歳入と歳出を読み込めませんでした。</p>
          <Button variant="outline" onClick={() => void router.refresh({ preserveState: true, preserveScroll: true })}>もう一度読み込む</Button>
        </div>
      ) : (
        <FlowSkeleton />
      )}
    </div>
  )
}

const QUERY_KEY: Record<FlowSide, string> = { revenue: 'rev_q', expenditure: 'exp_q' }
const TITLE: Record<FlowSide, string> = { revenue: '歳入', expenditure: '歳出' }

function Breakdown({ res, flow, total, pop, page }: { res: Resources; flow: PageFlow; total: number; pop: number; page: PageData }) {
  const router = useRouter()
  const { revenue } = flow
  const drills: Record<FlowSide, Drill[]> = { revenue: revenue?.drills ?? [], expenditure: flow.drills }
  const { read, load, loadAll } = useBreakdowns(res, page.code, flow)
  const [side, setSide] = React.useState<FlowSide>('expenditure')
  const [selected, setSelected] = React.useState<Record<FlowSide, string | undefined>>({ revenue: drills.revenue[0]?.kan.id, expenditure: drills.expenditure[0]?.kan.id })
  const [expanded, setExpanded] = React.useState<Record<FlowSide, Expanded>>({ revenue: openedAt(drills.revenue[0]), expenditure: openedAt(drills.expenditure[0]) })
  const [jump, setJump] = React.useState<Jump>()
  const [legalSetsu, setLegalSetsu] = React.useState<string>()
  const wide = useMedia('(min-width: 768px)')

  const [query, setQuery] = React.useState<Record<FlowSide, string>>({ revenue: '', expenditure: '' })
  const [urlRead, setUrlRead] = React.useState(false)
  React.useEffect(() => {
    const q = new URLSearchParams(location.search)
    const found = { revenue: q.get('rev_q') ?? '', expenditure: q.get('exp_q') ?? '' }
    setQuery(found)
    if (revenue && found.revenue && !found.expenditure) setSide('revenue')
    setUrlRead(true)
  }, [])
  React.useEffect(() => {
    if (!urlRead) return
    const q = new URLSearchParams(location.search)
    for (const s of ['revenue', 'expenditure'] as const) {
      const term = query[s].trim()
      if (term) q.set(QUERY_KEY[s], term)
      else q.delete(QUERY_KEY[s])
    }
    const next = location.pathname + (q.size ? `?${q}` : '') + location.hash
    if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', next)
  }, [urlRead, query])

  const searching = !!query[side].trim()
  React.useEffect(() => {
    if (searching && !read[side].all) loadAll(side)
  }, [searching, side])

  const revenueSide = React.useMemo(() => revenueNodes(revenue?.drills ?? []), [revenue])
  const expenditureSide = React.useMemo(() => expenditureNodes(flow.drills, revenue ? revenue.total - total : 0), [flow.drills, revenue, total])
  const pick = (to: FlowSide, node: FlowNode) => {
    const id = node.jump ?? node.id
    setSide(to)
    setSelected((s) => ({ ...s, [to]: node.id }))
    setExpanded((e) => ({ ...e, [to]: node.jump ? {} : openedAt(drills[to].find((d) => d.kan.id === id)) }))
    setQuery((q) => ({ ...q, [to]: '' }))
    setJump({ id })
  }
  const totals: { revenue: Total | null; expenditure: Total } = {
    revenue: revenue && { yen: revenue.total },
    expenditure: { yen: total, ...(pop ? { perHead: total / pop } : {}) },
  }
  const allMoku = React.useMemo(() => [...flow.drills.flatMap((k) => k.kou.flatMap((o) => o.moku)), ...flow.loose], [flow])
  const tableDrills = React.useMemo(() => withBreakdowns(drills[side], read[side]), [drills[side], read[side]])
  const openProject = (id: string) => {
    forgetList()
    void router.visit(projectHref(page.path, id, flow.year))
  }
  const project = React.useMemo(() => ({ href: (id: string) => projectHref(page.path, id), open: openProject, load: (detailIds: string[]) => projectLinks(page.code, flow.year, flow.phase, detailIds) }), [page.path, page.code, flow.year, flow.phase])
  const loadSetsu = React.useCallback((setsu: string) => readBreakdowns(res, page.code, flow, { side: 'expenditure', setsu }), [res, page.code, flow])
  const active = selected[side]
  const chart = { revenue: revenueSide, expenditure: expenditureSide, selected: active ? { side, id: active } : undefined, onPick: pick }
  return (
    <>
      <div className="flex flex-col gap-6 @4xl:hidden">
        <TotalSwitch {...totals} side={side} onSide={setSide} />
        <NarrowFlow {...chart} side={side} />
      </div>
      <div className="hidden flex-col gap-6 @4xl:flex">
        <WideTotals {...totals} />
        <WideFlow {...chart} />
      </div>
      <div className={cn('flex items-center justify-between gap-2', revenue && '@4xl:h-10')}>
        <Title size="h3" as="h2"><span className={revenue ? '@4xl:sr-only' : undefined}>{TITLE[side]}の</span>内訳</Title>
        {revenue ? (
          <ToggleGroup aria-label="内訳の向き" value={[side]} onValueChange={(v) => { if (v[0]) setSide(v[0] as FlowSide) }} spacing={0} className={cn('hidden @4xl:flex', SEGMENT)}>
            {(['revenue', 'expenditure'] as const).map((s) => <ToggleGroupItem key={s} value={s} className={cn(SEGMENT_ITEM, 'px-4!')}>{TITLE[s]}</ToggleGroupItem>)}
          </ToggleGroup>
        ) : null}
      </div>
      <FlowTable
        key={side}
        title={TITLE[side]}
        drills={tableDrills}
        total={side === 'revenue' ? (revenue?.total ?? 0) : total}
        query={query[side]}
        onQuery={(x) => setQuery((q) => ({ ...q, [side]: x }))}
        selected={active}
        expanded={expanded[side]}
        onExpanded={(x) => setExpanded((e) => ({ ...e, [side]: x }))}
        jump={jump}
        onSetsu={side === 'expenditure' ? setLegalSetsu : undefined}
        project={side === 'expenditure' ? project : undefined}
        onBreakdown={(moku) => load(side, moku)}
        searching={typeof read[side].all === 'string' ? read[side].all : undefined}
        onSearchAgain={() => loadAll(side)}
      />
      <MoneyDetail legalSetsu={legalSetsu} onClose={() => setLegalSetsu(undefined)} wide={wide} moku={allMoku} load={loadSetsu} />
    </>
  )
}

function FlowSkeleton() {
  return (
    <div role="status" aria-label="歳入と歳出を読み込んでいます" className="flex flex-col gap-6">
      <div className="flex justify-between gap-2">
        <Skeleton className="h-24 w-40 rounded-lg" />
        <Skeleton className="h-24 w-40 rounded-lg" />
      </div>
      <Skeleton className="h-[540px] rounded-2xl" />
      <Skeleton className="h-10 rounded-lg" />
    </div>
  )
}
