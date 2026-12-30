import * as React from 'react'
import { Link as PlainLink, useRouter } from '@void/react'
import { CaretDownIcon, CaretLeftIcon } from '@phosphor-icons/react'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { toggleVariants } from '@/components/ui/toggle'
import { cn } from '@/lib/utils'
import { Link } from '../../nav/link'
import { RequestTown } from '../../nav/request-town'
import { BackTitle } from '../back-title'
import { YearPicker } from '../year-picker'
import { reiwa, type PageData } from '../types'
import type { Snapshot } from './data'
import { resourcesOf } from './resource'
import '../jurisdiction.css'
import './app.css'

export const filterTrigger = cn(toggleVariants({ variant: 'chip', size: 'chip' }))

export type YearSwitch = { years: number[]; current: number; hrefOf: (y: number) => string }

export function useMove() {
  const router = useRouter()
  return (href: string, { push = false } = {}) => void router.visit(href, { replace: !push, preserveState: true, preserveScroll: true })
}

export function useTown(data: Pick<PageData, 'code'>, snapshot?: Snapshot) {
  const [res] = React.useState(() => resourcesOf(data.code))
  for (const [k, page] of Object.entries(snapshot?.lists ?? {})) if (!res.peek(k)) res.set(k, page)
  return res
}

export function TownFrame({ data, title, year, actions, children }: { data: Pick<PageData, 'name' | 'path'>; title?: React.ReactNode; year?: YearSwitch; actions?: React.ReactNode; children: React.ReactNode }) {
  const move = useMove()
  const pick = (y: number) => {
    if (year && y !== year.current) move(year.hrefOf(y))
  }
  return (
    <div id="j-app" className="@container">
      <div className="mx-auto max-w-[1120px] px-4 pb-48">
        <div className="sticky top-(--site-header) z-20 transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none mx-[calc(50%-50cqw)] px-[calc(50cqw-50%)] glass">
          <Separator className="absolute inset-x-0 bottom-0 data-horizontal:w-auto" />
          <div className={cn('relative z-10 flex min-w-0 items-center', actions ? 'h-14' : 'h-[52px]')}>
            {title !== undefined ? (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <BackTitle href={data.path} town={data.name} title={title} />
                {year ? (
                  <div className="ms-auto shrink-0">
                    <div className="md:hidden"><YearMenu years={year.years} current={year.current} onChange={pick} /></div>
                    <div className="max-md:hidden"><YearPicker years={year.years} current={year.current} onChange={pick} hrefOf={year.hrefOf} /></div>
                  </div>
                ) : null}
                {actions ? <div className="ms-auto flex shrink-0 items-center gap-2 md:gap-3">{actions}</div> : null}
              </div>
            ) : (
              <Breadcrumb className="min-w-0">
                <BreadcrumbList className="flex-nowrap text-sm sm:text-base">
                  <BreadcrumbItem className="shrink-0">
                    <BreadcrumbLink render={<Link href={data.path} />} className="inline-flex items-center gap-1"><CaretLeftIcon className="size-4 shrink-0" aria-hidden="true" />{data.name}</BreadcrumbLink>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            )}
          </div>
        </div>
        {title !== undefined ? children : <p className="pt-6 text-sm text-muted-foreground">データを読み込めませんでした。頁を読み込み直してください。</p>}
      </div>
    </div>
  )
}

export function YearMenu({ years, current, onChange }: { years: number[]; current: number; onChange: (y: number) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-on className={filterTrigger}>
        {reiwa(current)}
        <CaretDownIcon className="size-3.5 shrink-0" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuRadioGroup value={String(current)} onValueChange={(v) => onChange(Number(v))}>
          {years.map((y) => (
            <DropdownMenuRadioItem key={y} value={String(y)} closeOnClick>{reiwa(y)}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function NotRecorded({ label, year, note, nearby }: { label: string; year: number; note?: string; nearby?: { year: number; href: string } }) {
  return (
    <Empty className="flex-none rounded-2xl border border-solid border-border px-4 py-12">
      <p className="text-base font-semibold">{reiwa(year)}の{label}はまだ収録していません</p>
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      {nearby ? (
        <Button nativeButton={false} render={<PlainLink href={nearby.href} />} className="h-11 rounded-full px-5 no-underline">{reiwa(nearby.year)}の{label}を見る</Button>
      ) : null}
      <RequestTown className="text-sm text-muted-foreground">{label}の収録をリクエストする</RequestTown>
    </Empty>
  )
}

const RELOAD_MAX_MS = 30_000

export function Reload() {
  const router = useRouter()
  const [wait, setWait] = React.useState(1000)
  React.useEffect(() => {
    const timer = setTimeout(() => void router.refresh({ preserveState: true, preserveScroll: true }).catch(() => {}).finally(() => setWait((w) => Math.min(w * 2, RELOAD_MAX_MS))), wait)
    return () => clearTimeout(timer)
  }, [router, wait])
  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-3 px-4 py-7" aria-busy="true" aria-label="読み込み中">
      <Skeleton className="h-[108px] rounded-2xl" />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  )
}

export function useMedia(query: string) {
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    const m = matchMedia(query)
    const f = () => setOn(m.matches)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [query])
  return on
}
