import * as React from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Title } from '@/components/ui/title'
import { cn } from '@/lib/utils'
import { SCREEN_ICONS } from '../jurisdiction/screen-icons'
import { formatShare, formatYen, SCREENS } from '../jurisdiction/types'
import { Link } from '../nav/link'
import { Emblem } from './emblem'
import { useFlowDrag } from './flow-drag'
import type { TownBudget, TownCard } from './town-card'

function Bar({ budget, className }: { budget: TownBudget; className: string }) {
  return (
    <span className={cn('town-bar flex', className)} aria-hidden="true">
      {budget.kan.map((k, i) => (
        <span key={k.name} className={cn('min-w-0.5 rounded-sm', i ? 'bg-(--shade-2)' : 'bg-primary')} style={{ flex: `${k.yen} 0 0` }} />
      ))}
    </span>
  )
}

const shareOf = (budget: TownBudget, yen: number) => formatShare(yen, budget.yen)

export function RecentTown({ town }: { town: TownCard }) {
  const { budget } = town
  return (
    <li className="rounded-2xl bg-card px-4 pt-4 pb-2 sm:px-6 sm:pt-6 sm:pb-3">
      <Link href={town.path} className="group flex items-center gap-3 text-foreground no-underline sm:gap-4">
        <Emblem code={town.code} name={town.name} className="size-12 sm:size-14" />
        <span className="min-w-0 flex-1">
          <Title as="span" className="block group-hover:underline group-hover:underline-offset-4">{town.name}</Title>
          {budget ? <span className="block text-sm text-muted-foreground">{budget.label}</span> : null}
        </span>
        {budget ? (
          <span className="shrink-0 text-right">
            <Title as="span" className="block">{formatYen(budget.yen)}</Title>
            {budget.perHead === null ? null : <span className="block text-sm text-muted-foreground">1人あたり {formatYen(budget.perHead)}</span>}
          </span>
        ) : null}
      </Link>
      {budget ? (
        <>
          <Bar budget={budget} className="mt-4 h-4 sm:mt-5" />
          <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
            {budget.kan.slice(0, 3).map((k, i) => (
              <span key={k.name} className="whitespace-nowrap">
                <span className={i ? undefined : 'font-semibold'}>{k.name}</span> {shareOf(budget, k.yen)}
              </span>
            ))}
          </p>
        </>
      ) : null}
      <nav aria-label={`${town.name}のことを見る`} className="-mx-4 mt-4 grid grid-cols-4 border-t px-2 pt-2 sm:-mx-6 sm:px-3">
        {town.doors.map(({ screen, href }) => {
          const Icon = SCREEN_ICONS[screen]
          return (
            <Link key={screen} href={href} className="flex min-h-12 items-center justify-center gap-1 rounded-lg text-sm font-medium text-foreground no-underline transition-colors hover:bg-accent sm:gap-2">
              <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
              {SCREENS[screen].label}
            </Link>
          )
        })}
      </nav>
    </li>
  )
}

export const RecentTownSkeleton = () => (
  <li>
    <Skeleton className="h-[218px] rounded-2xl sm:h-[235px]" />
  </li>
)

export function TownTile({ town, first, showPrefecture }: { town: TownCard; first?: boolean; showPrefecture?: boolean }) {
  const { budget } = town
  const top = budget?.kan[0]
  return (
    <li>
      <Link href={town.path} className={cn('block h-full rounded-2xl p-3 text-foreground no-underline transition-colors hover:bg-accent sm:p-4', first ? 'bg-accent' : 'bg-card')}>
        <span className="flex items-center gap-2 sm:gap-3">
          <Emblem code={town.code} name={town.name} className="size-9 p-1 sm:size-10" />
          <span className="min-w-0">
            <span className="block text-base leading-snug font-semibold">{town.name}</span>
            {budget ? <span className="block text-sm leading-snug">{formatYen(budget.yen)}</span> : null}
          </span>
        </span>
        <span className="mt-2 block text-xs text-muted-foreground">{[...(showPrefecture && town.kind !== '都道府県' ? [town.prefecture] : []), ...(budget ? [budget.label] : [])].join('・')}</span>
        {budget && top ? (
          <>
            <Bar budget={budget} className="mt-2 h-2" />
            <span className="mt-1 block text-sm">{top.name} {shareOf(budget, top.yen)}</span>
          </>
        ) : null}
      </Link>
    </li>
  )
}

function FlowCard({ town, copy }: { town: TownCard; copy: boolean }) {
  const { budget } = town
  return (
    <li aria-hidden={copy || undefined}>
      <Link href={town.path} prefetch={false} tabIndex={copy ? -1 : undefined} className="block h-full rounded-2xl bg-card p-6 text-foreground no-underline transition-colors hover:bg-accent focus-visible:-outline-offset-2">
        <span className="flex items-center gap-4">
          <Emblem code={town.code} name={town.name} className="size-14" />
          <span className="min-w-0">
            <Title as="span" size="h3" className="block">{town.name}</Title>
            {budget ? <span className="block text-sm text-muted-foreground">{budget.label}</span> : null}
          </span>
        </span>
        {budget ? (
          <>
            <Title as="span" className="mt-4 block">{formatYen(budget.yen)}</Title>
            <Bar budget={budget} className="mt-2 h-3" />
            <span className="mt-3 block text-sm">
              {budget.kan.slice(0, 3).map((k, i) => (
                <span key={k.name} className={cn('flex justify-between gap-3', !i && 'font-semibold')}>
                  <span className="min-w-0 truncate">{k.name}</span>
                  <span>{shareOf(budget, k.yen)}</span>
                </span>
              ))}
            </span>
          </>
        ) : null}
      </Link>
    </li>
  )
}

const COPIES = [-1, 0, 1]

export function FlowingTowns({ towns }: { towns: TownCard[] }) {
  const list = React.useRef<HTMLUListElement>(null)
  useFlowDrag(list, towns.length)
  return (
    <div className="mt-4 overflow-x-clip">
      <ul ref={list} className="town-flow" style={{ '--towns': towns.length } as React.CSSProperties}>
        {COPIES.flatMap((copy) => towns.map((town) => <FlowCard key={`${copy}:${town.code}`} town={town} copy={copy !== 0} />))}
      </ul>
    </div>
  )
}
