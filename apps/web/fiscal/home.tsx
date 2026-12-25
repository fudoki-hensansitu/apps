import * as React from 'react'
import { useRouter } from '@void/react'
import { CaretRightIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Title } from '@/components/ui/title'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Footer } from '../nav/footer'
import { FISCAL } from '../nav/links'
import { RequestTown } from '../nav/request-town'
import { useRecentTowns } from './recent-towns'
import { SearchBox } from './search-box'
import type { TownCard } from './town-card'
import { FlowingTowns, RecentTown, RecentTownSkeleton } from './town-cards'
import { AllTowns, FoundTowns } from './town-results'
import './home.css'

export interface HomeProps {
  prefectures: { code: string; name: string }[]
  featured: TownCard[]
}

const WIDE = 'mx-auto w-full max-w-[1120px] px-4'
const RESULTS = 'towns'
const EVERYWHERE = 'all'

function RecentTowns() {
  const { count, towns } = useRecentTowns()
  if (!count || towns?.length === 0) return null
  return (
    <section aria-labelledby="recent-towns" className={`${WIDE} pt-10 sm:pt-12`}>
      <Title id="recent-towns">最近見たまち</Title>
      <ul className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4">
        {towns ? towns.map((town) => <RecentTown key={town.code} town={town} />) : Array.from({ length: count }, (_, i) => <RecentTownSkeleton key={i} />)}
      </ul>
    </section>
  )
}

function usePlace(prefectures: HomeProps['prefectures']) {
  const [place, setPlace] = React.useState<string | null>(null)
  React.useEffect(() => {
    const hash = location.hash.slice(1)
    if (hash === EVERYWHERE || prefectures.some((p) => p.code === hash)) setPlace(hash)
  }, [prefectures])
  const show = (next: string) => {
    setPlace(next)
    history.replaceState(history.state, '', `#${next}`)
  }
  return [place, show] as const
}

function Towns({ prefectures, featured, place, onPlace }: HomeProps & { place: string | null; onPlace: (place: string) => void }) {
  const shown = place ?? (featured.length ? null : EVERYWHERE)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const showAll = () => {
    onPlace(EVERYWHERE)
    heading.current?.focus({ preventScroll: true })
  }
  return (
    <section aria-labelledby="town-list" className="pt-10 sm:pt-14">
      <div className={`${WIDE} flex items-center justify-between gap-4`}>
        <Title id="town-list" ref={heading} tabIndex={-1} className="outline-none">まちの一覧</Title>
        {shown ? null : (
          <Button variant="link" size="inline" className="min-h-11 font-semibold" onClick={showAll}>
            すべてのまちを見る
            <CaretRightIcon aria-hidden="true" />
          </Button>
        )}
      </div>
      {shown ? (
        <div className={WIDE}>
          {prefectures.length > 1 ? (
            <ToggleGroup aria-label="都道府県" variant="chip" size="chip" value={[shown]} onValueChange={(v) => onPlace((v[0] as string | undefined) ?? EVERYWHERE)} className="mt-3 mb-7 w-full flex-wrap">
              <ToggleGroupItem value={EVERYWHERE}>すべて</ToggleGroupItem>
              {prefectures.map((p) => <ToggleGroupItem key={p.code} value={p.code}>{p.name}</ToggleGroupItem>)}
            </ToggleGroup>
          ) : null}
          <AllTowns key={shown} prefecture={shown === EVERYWHERE ? null : shown} />
        </div>
      ) : (
        <FlowingTowns towns={featured} />
      )}
      <div className={WIDE}>
        <RequestTown className="mt-6 text-base" />
      </div>
    </section>
  )
}

export function Home({ prefectures, featured }: HomeProps) {
  const { visit, refresh } = useRouter()
  const [q, setQ] = React.useState('')
  const [entering, setEntering] = React.useState(false)
  const entered = React.useCallback(() => setEntering(false), [])
  const [place, showPlace] = usePlace(prefectures)
  const results = React.useRef<HTMLDivElement>(null)
  const typed = q.trim() !== ''
  const loaded = prefectures.length > 0
  const type = (text: string) => {
    setQ(text)
    setEntering(false)
  }
  return (
    <main className="flex min-h-[calc(100svh-57px)] w-full flex-col pb-10">
      <div className="bg-brand text-brand-foreground">
        <div className={`${WIDE} py-8 sm:pt-12 sm:pb-14`}>
          <Title size="section" as="h1">{FISCAL.name}</Title>
          <p className="mt-2 text-base">{FISCAL.description}</p>
          {loaded ? <SearchBox value={q} onChange={type} onEnter={() => setEntering(true)} onDown={() => results.current?.querySelector<HTMLElement>('li a')?.focus()} onPick={(e) => void visit(e.path)} resultsId={RESULTS} /> : null}
        </div>
      </div>
      <div id={RESULTS} ref={results}>
        {!loaded ? (
          <div className={`${WIDE} flex flex-col items-start gap-3 pt-10`}>
            <p className="text-base">今はまちの一覧を読み込めません。少し時間をおいて、もう一度お試しください。</p>
            <Button variant="outline" size="lg" className="h-11 rounded-full px-5" onClick={() => void refresh()}>もう一度読む</Button>
          </div>
        ) : typed ? (
          <div className={`${WIDE} pt-6`}>
            <FoundTowns q={q} entering={entering} onEntered={entered} />
          </div>
        ) : (
          <>
            <RecentTowns />
            <Towns prefectures={prefectures} featured={featured} place={place} onPlace={showPlace} />
          </>
        )}
      </div>
      <div className={`${WIDE} mt-auto`}>
        <Footer />
      </div>
    </main>
  )
}
