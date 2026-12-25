import * as React from 'react'
import { useRouter } from '@void/react'
import { MoreDots } from '@/components/more-dots'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Title } from '@/components/ui/title'
import { RequestTown } from '../nav/request-town'
import type { TownCard } from './town-card'
import { TownTile } from './town-cards'
import { useTownSearch } from './towns'

const ARROWS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'] as const

function moveFocus(e: React.KeyboardEvent<HTMLUListElement>) {
  const at = ARROWS.findIndex((key) => key === e.key)
  if (at < 0) return
  const columns = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length
  const links = [...e.currentTarget.querySelectorAll('a')]
  const next = links[links.indexOf(document.activeElement as HTMLAnchorElement) + [1, -1, columns, -columns][at]!]
  if (!next) return
  e.preventDefault()
  next.focus()
}

const GRID = 'grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4'

const Loading = () => (
  <ul className={GRID} aria-label="読み込み中">
    {Array.from({ length: 8 }, (_, i) => <li key={i}><Skeleton className="h-[140px] rounded-2xl" /></li>)}
  </ul>
)

const Failed = ({ retry }: { retry: () => void }) => (
  <div className="flex flex-col items-start gap-3">
    <p className="text-base">まちを読み込めませんでした。</p>
    <Button variant="outline" size="lg" className="h-11 rounded-full px-5" onClick={retry}>もう一度読む</Button>
  </div>
)

export function FoundTowns({ q, entering, onEntered }: { q: string; entering: boolean; onEntered: () => void }) {
  const { visit } = useRouter()
  const { entries, entriesQuery, hasMore, more, moreKey, retry } = useTownSearch<TownCard>(true, q, 'view=card')
  const first = entries?.[0]
  const current = entriesQuery === q
  React.useEffect(() => {
    if (!entering || !entries || !current) return
    onEntered()
    if (first) void visit(first.path)
  }, [entering, entries, current, first, onEntered, visit])
  return (
    <div aria-busy={!current || undefined}>
      <p className="sr-only" role="status">{!entries || !current ? '' : first ? `見つかりました。Enter で${first.name}を開きます` : '見つかりません'}</p>
      {entries === undefined ? <Loading /> : entries === null ? <Failed retry={retry} /> : entries.length ? (
        <ul className={GRID} onKeyDown={moveFocus}>{entries.map((town, i) => <TownTile key={town.code} town={town} first={i === 0} showPrefecture />)}</ul>
      ) : (
        <p className="text-base">見つかりません。まだ収録していないまちかもしれません。</p>
      )}
      {hasMore ? <MoreDots key={moreKey} onVisible={more} /> : null}
      <RequestTown className="mt-5 text-base" />
    </div>
  )
}

const TOKYO_GROUPS: Partial<Record<TownCard['kind'], string>> = { 都道府県: '東京都・23区', 区: '東京都・23区', 市: '東京都の市', 町村: '東京都の町村' }
const groupOf = (t: TownCard) => (t.prefecture === '東京都' && TOKYO_GROUPS[t.kind]) || t.prefecture

export function AllTowns({ prefecture }: { prefecture: string | null }) {
  const { entries, hasMore, more, moreKey, retry } = useTownSearch<TownCard>(true, '', `view=card${prefecture ? `&prefecture=${prefecture}` : ''}`)
  if (entries === undefined) return <Loading />
  if (entries === null) return <Failed retry={retry} />
  return (
    <div className="flex flex-col gap-7">
      {[...Map.groupBy(entries, groupOf)].map(([name, towns]) => (
        <section key={name} aria-label={name}>
          <Title size="headline" as="h3" className="mb-3 border-b pb-2">{name}</Title>
          <ul className={GRID}>{towns.map((town) => <TownTile key={town.code} town={town} />)}</ul>
        </section>
      ))}
      {hasMore ? <MoreDots key={moreKey} onVisible={more} /> : null}
    </div>
  )
}
