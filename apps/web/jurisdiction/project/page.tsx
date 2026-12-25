import * as React from 'react'
import { useRouter } from '@void/react'
import { ArrowSquareOutIcon, CalendarBlankIcon, CaretLeftIcon, ListDashesIcon, type Icon } from '@phosphor-icons/react'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Title } from '@/components/ui/title'
import { cn } from '@/lib/utils'
import { useDock } from '../dock'
import { projectLatest, type ProjectFull, type ProjectKid } from '../app/api'
import { Amt } from '../app/amount'
import { Infinite, LoadFailed, Mark, ProjectLink, RowsSkeleton, projectHref, yenText } from '../app/parts'
import { ClientSuspense, FAILED, resourcesOf, type Loaded, type Resources } from '../app/resource'
import { reiwa, SCREENS } from '../types'
import { YearPicker } from '../year-picker'
import { backToList, listHref, stepInto } from './trail'
import '../jurisdiction.css'
import '../app/app.css'

export type Town = { code: string; name: string; path: string; prefecture: string; prefecturePath: string | null }
export type ProjectProps = { town: Town; id: string; year?: number; project?: ProjectFull; sitekey: string }

const kidYearsOf = (p: ProjectFull) => Object.keys(p.kids).map(Number).sort((a, b) => b - a)
const shownYearOf = (p: ProjectFull, wanted: number | undefined) => (wanted !== undefined && p.y[String(wanted)] ? wanted : (kidYearsOf(p)[0] ?? p.year))

export function ProjectScreen({ town, id, year, project, sitekey }: ProjectProps) {
  const router = useRouter()
  const [view, setView] = React.useState({ id, opened: year, wanted: year })
  if (view.id !== id || view.opened !== year) setView({ id, opened: year, wanted: year })
  const { wanted } = view
  const [res] = React.useState(() => resourcesOf(town.code))
  if (project && [undefined, FAILED].includes(res.peek(projectLatestKey(project.id)))) res.set(projectLatestKey(project.id), project)
  useDock({ name: town.name, code: town.code, sitekey, year: project && shownYearOf(project, wanted), section: SCREENS.projects.label, askLabel: `${SCREENS.projects.label}について質問`, detail: () => describeProject(res.peek<Loaded<ProjectFull>>(projectLatestKey(id)), wanted) })
  const pick = (y: number) => {
    setView({ id, opened: year, wanted: y })
    history.replaceState(history.state, '', projectHref(town.path, id, y) + location.hash)
  }
  const open = (next: string, at?: number) => {
    const href = projectHref(town.path, next, at)
    stepInto(href)
    void router.visit(href)
  }
  const close = () => backToList(() => void router.visit(listHref(town.path)))
  const ready = !!res.peek(projectLatestKey(id))
  return (
    <div id="j-app" className="@container">
      <div className="mx-auto max-w-[1120px] px-4 pb-48">
        <div className="sticky top-(--site-header) z-20 transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none mx-[calc(50%-50cqw)] px-[calc(50cqw-50%)] glass">
          <Separator className="absolute inset-x-0 bottom-0 data-horizontal:w-auto" />
          <div className="relative z-10 flex h-[52px] min-w-0 items-center">
            <ClientSuspense key={id} fallback={<ProjectCrumbs base={town.path} close={close} open={open} />} ready={ready}>
              <ProjectBack res={res} code={town.code} id={id} wanted={wanted} base={town.path} close={close} open={open} />
            </ClientSuspense>
          </div>
        </div>
        <div key={id} className="pt-6">
          <ClientSuspense fallback={<RowsSkeleton n={4} />} ready={ready}>
            <ProjectPageBody res={res} code={town.code} id={id} wanted={wanted} pick={pick} base={town.path} open={open} />
          </ClientSuspense>
        </div>
      </div>
    </div>
  )
}

const DETAIL_SOURCES = 3
export function describeProject(p: Loaded<ProjectFull> | undefined, wanted?: number): string {
  if (!p || p === FAILED) return ''
  const year = shownYearOf(p, wanted)
  const at = year === undefined ? undefined : p.y[String(year)]
  const now = at?.s ?? at?.b
  const source = (label: string, x: { resource: string; fy: number; origin: string; page: number }, name: string) => `${label}: ${reiwa(x.fy)}「${name}」（origin_id ${x.origin}、${x.page}頁、name ${x.resource}）`
  return [
    `開いている事業: ${p.name}（${[p.path.filter(Boolean).join(' > '), p.dept].filter(Boolean).join('、')}）${year === undefined ? '' : now != null ? `、${reiwa(year)}の${at?.s != null ? '決算' : '当初予算'} ${yenText(now)}` : `、${reiwa(year)}`}（name jurisdictions/${p.code}/projects/${p.id}）`,
    ...p.sheets.map((s) => source(`この事業の評価シート（${reiwa(s.fy)}に行った事業の評価）`, s, s.name)).slice(0, DETAIL_SOURCES),
  ].join('\n')
}

function DetailSection({ icon: I, title, actions, children }: { icon: Icon; title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Title size="h3" className="flex items-center gap-2"><I className="size-5 text-muted-foreground" aria-hidden="true" />{title}</Title>
        {actions}
      </div>
      {children}
    </section>
  )
}
function ProjectTitle({ p, mark }: { p: Pick<ProjectFull, 'name'>; mark: 'new' | 'stop' | null }) {
  const m = mark === 'stop' ? <Mark kind="stop" label="やめた事業" className="size-7" /> : mark === 'new' ? <Mark kind="new" label="新しく始める事業" className="size-7" /> : null
  return (
    <Title size="h2" className="mb-2 flex items-start gap-2">
      {m ? <span className="flex h-[1lh] shrink-0 items-center">{m}</span> : null}
      <span className="min-w-0">{p.name}</span>
    </Title>
  )
}

const projectLatestKey = (id: string) => `project-latest:${id}`

function ProjectBack({ res, code, id, wanted, base, close, open }: { res: Resources; code: string; id: string; wanted: number | undefined; base: string; close: () => void; open: (id: string, at?: number) => void }) {
  const p = React.use(res.get(projectLatestKey(id), () => projectLatest(code, id)))
  return <ProjectCrumbs base={base} close={close} open={open} {...(p === FAILED ? {} : { ancestors: p.ancestors, year: shownYearOf(p, wanted) })} />
}
function ProjectCrumbs({ base, close, open, year, ancestors = [] }: { base: string; close: () => void; open: (id: string, at?: number) => void; year?: number; ancestors?: ProjectFull['ancestors'] }) {
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap text-sm sm:text-base">
        <BreadcrumbItem className="shrink-0">
          <BreadcrumbLink href={`${base}/${SCREENS.projects.slug}`} onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); close() }} className="inline-flex cursor-pointer items-center gap-1"><CaretLeftIcon className="size-4 shrink-0" aria-hidden="true" />{SCREENS.projects.label}</BreadcrumbLink>
        </BreadcrumbItem>
        {ancestors.map((a) => (
          <React.Fragment key={a.id}>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-[3em]">
              <BreadcrumbLink href={projectHref(base, a.id)} onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); open(a.id, year) }} className="min-w-0 cursor-pointer truncate">{a.name}</BreadcrumbLink>
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

function GradeLink({ grade, href, label }: { grade?: string; href?: string; label: string }) {
  if (!grade) return null
  if (!href) return <>{grade}</>
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={`${label}（評価 ${grade}）`} className="inline-flex items-center gap-1 text-foreground no-underline hover:text-primary hover:underline">
      {grade}
      <ArrowSquareOutIcon className="size-3 text-muted-foreground" aria-hidden="true" />
    </a>
  )
}

function SourceAmt({ yen, href, label }: { yen: number | null | undefined; href?: string; label: string }) {
  if (yen == null || !href) return <Amt yen={yen} />
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={`${label}（${yenText(yen)}）`} className="inline-flex items-center gap-1 text-foreground no-underline hover:text-primary hover:underline">
      <Amt yen={yen} />
      <ArrowSquareOutIcon className="size-3 text-muted-foreground" aria-hidden="true" />
    </a>
  )
}

function ProjectPageBody({ res, code, id, wanted, pick, base, open }: { res: Resources; code: string; id: string; wanted: number | undefined; pick: (y: number) => void; base: string; open: (id: string, at?: number) => void }) {
  const p = React.use(res.get(projectLatestKey(id), () => projectLatest(code, id)))
  if (p === FAILED || p.year === undefined || !p.kind) return <LoadFailed />
  const year = shownYearOf(p, wanted)!
  const kidYears = kidYearsOf(p)
  const rows = Object.keys(p.y).map(Number).sort((a, b) => b - a)
  const graded = Object.keys(p.grades ?? {}).length > 0
  return (
    <>
      <ProjectTitle p={p} mark={p.ended != null ? 'stop' : p.started === p.year ? 'new' : null} />
      <DetailSection icon={CalendarBlankIcon} title="年度ごと">
        <div className={cn('grid max-w-xl text-base', graded ? 'grid-cols-[auto_1fr_1fr_auto]' : 'grid-cols-[auto_1fr_1fr]')}>
          <span className="py-2" /><span className="py-2 text-right text-muted-foreground">当初予算</span><span className="px-1 py-2 text-right text-muted-foreground">決算</span>
          {graded ? <span className="px-2 py-2 text-center text-muted-foreground">評価</span> : null}
          {rows.map((y) => (
            <div key={y} className={cn('col-span-full grid grid-cols-subgrid', y === year && 'bg-card')}>
              <Separator className="col-span-full" />
              <span className={cn('px-1 py-2', y === year && 'font-semibold text-primary')}>{reiwa(y)}</span>
              <span className="py-2 text-right"><SourceAmt yen={p.y[String(y)]?.b} href={p.src?.[String(y)]?.b} label={`${reiwa(y)}の当初予算の出典`} /></span>
              <span className="px-1 py-2 text-right"><SourceAmt yen={p.y[String(y)]?.s} href={p.src?.[String(y)]?.s} label={`${reiwa(y)}の決算の出典`} /></span>
              {graded ? <span className="px-2 py-2 text-center"><GradeLink grade={p.grades?.[String(y)]} href={p.gradeSrc?.[String(y)]} label={`${reiwa(y)}の事業評価の評価シート`} /></span> : null}
            </div>
          ))}
        </div>
      </DetailSection>
      {kidYears.length ? (
        <DetailSection icon={ListDashesIcon} title={`${reiwa(year)}の内訳`} actions={kidYears.some((y) => y !== year) ? <YearPicker years={kidYears} current={year} onChange={pick} /> : null}>
          {p.kids[String(year)] ? <Kids key={year} kids={p.kids[String(year)]!} base={base} open={(kid) => open(kid, year)} /> : <p className="py-3 text-muted-foreground">この年度の内訳は、資料にありません。</p>}
        </DetailSection>
      ) : null}
    </>
  )
}

function Kids({ kids, base, open }: { kids: ProjectKid[]; base: string; open: (id: string) => void }) {
  const amounts = ([{ key: 'b', label: '当初予算' }, { key: 's', label: '決算' }] as const).filter(({ key }) => kids.some((k) => k[key] != null))
  return (
    <Infinite items={kids} step={10} list={(shown) => (
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-9 font-normal">事業名</TableHead>
            {amounts.map(({ key, label }) => <TableHead key={key} className="h-9 text-right font-normal sm:w-40">{label}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((k) => (
            <TableRow key={k.id} onClick={() => open(k.id)} className="cursor-pointer hover:bg-card">
              <TableCell className="whitespace-normal py-3 [overflow-wrap:anywhere]"><ProjectLink href={projectHref(base, k.id)}>{k.name}</ProjectLink></TableCell>
              {amounts.map(({ key }) => <TableCell key={key} className="py-3 text-right tabular-nums">{k[key] == null ? '—' : yenText(k[key])}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )} />
  )
}
