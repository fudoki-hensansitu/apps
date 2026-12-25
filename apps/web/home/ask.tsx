import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { Creature } from './town'

const SHINAGAWA = 'https://www.city.shinagawa.tokyo.jp'

const YEARS = [
  { year: 'R5年度', yen: 2_051_208_000, label: '20億5,121万円', page: 126, file: '657/20230208174032_9.pdf' },
  { year: 'R6年度', yen: 2_274_774_000, label: '22億7,477万円', page: 133, file: '656/20240208145918_8.pdf' },
  { year: 'R7年度', yen: 2_235_004_000, label: '22億3,500万円', page: 47, file: '655/2025tousyoyosan_5.pdf' },
  { year: 'R8年度', yen: 2_134_401_000, label: '21億3,440万円', page: 137, file: '654/2026tousyoyosan_3.pdf' },
]

const ENDED = [
  { name: '区民保養所経費', yen: '1億4,525万7,000円', page: 76 },
  { name: '区民斎場運営費', yen: '3,413万円', page: 103 },
  { name: 'フィルムコミッション事業', yen: '560万円', page: 140 },
  { name: '配食サービス栄養改善事業', yen: '153万4,000円', page: 317 },
  { name: '企業・大学等との連携促進', yen: '109万5,000円', page: 23 },
]

const SHARE = [
  { town: '三鷹市', part: 44_901_001_222, whole: 86_852_424_416, page: 155, file: 'https://www.city.mitaka.lg.jp/c_service/087/attached/attach_87972_1.pdf' },
  { town: '八王子市', part: 128_531_094_318, whole: 243_948_213_327, page: 217, file: 'https://www.city.hachioji.tokyo.jp/shisei/001/010/001/003/p037912_d/fil/R7shuyounasesaku.pdf' },
]

const CAPTION = 'text-sm text-muted-foreground'

const Page = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary underline underline-offset-4">{children}<ArrowUpRightIcon aria-hidden="true" className="size-3" /></a>
)

const Sources = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span className="text-muted-foreground">出典</span>{children}</p>
)

function Years() {
  const max = Math.max(...YEARS.map((y) => y.yen))
  return (
    <>
      <p className={CAPTION}>子どもすこやか医療費助成事業の当初予算</p>
      <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-base">
        {YEARS.map(({ year, yen, label }, i) => (
          <div key={year} className="contents">
            <dt>{year}</dt>
            <dd aria-hidden="true"><div className={cn('h-7', i === YEARS.length - 1 ? 'bg-primary' : 'bg-(--shade-2)')} style={{ width: `${(yen / max) * 100}%` }} /></dd>
            <dd className="text-right tabular-nums">{label}</dd>
          </div>
        ))}
      </dl>
      <Sources>{YEARS.map(({ year, page, file }) => <Page key={year} href={`${SHINAGAWA}/_res/projects/default_project/_page_/001/005/${file}#page=${page}`}>{year} 予算 {page}頁</Page>)}</Sources>
    </>
  )
}

function Ended() {
  return (
    <>
      <p className={cn(CAPTION, 'flex justify-between gap-4 pb-2')}><span>評価が「事業の廃止」の事業</span><span>R6年度の決算額</span></p>
      <ul>
        {ENDED.map(({ name, yen, page }) => (
          <li key={name} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-t border-border py-3 text-base">
            <span>{name}</span>
            <span className="tabular-nums">{yen}</span>
            <span className="col-span-2"><Page href={`${SHINAGAWA}/_res/projects/default_project/_page_/001/005/173/20240222105532_36.pdf#page=${page}`}>評価シート {page}頁</Page></span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Minutes() {
  return (
    <>
      <blockquote className="town-quote">「御異議なしと認めます。よって議案第八十七号は委員長報告どおり可決いたしました。」</blockquote>
      <p className={cn(CAPTION, 'mt-3')}>石川ナオミ議長</p>
      <Sources><span>世田谷区議会 会議録 令和8年9月29日 本会議</span></Sources>
    </>
  )
}

function Shares() {
  return (
    <>
      <p className={CAPTION}>歳出に占める福祉（民生費）の割合、R7年度決算</p>
      <dl className="mt-3 space-y-5">
        {SHARE.map(({ town, part, whole }, i) => {
          const pct = `${((part / whole) * 100).toFixed(1)}%`
          return (
            <div key={town} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-y-2">
              <dt className="town-sum font-semibold">{town}</dt>
              <dd className={cn('town-item font-semibold tabular-nums', i && 'text-primary')}>{pct}</dd>
              <dd aria-hidden="true" className="col-span-2 h-7 bg-(--shade-1)"><div className={cn('h-full', i ? 'bg-primary' : 'bg-(--shade-3)')} style={{ width: pct }} /></dd>
            </div>
          )
        })}
      </dl>
      <p className={cn(CAPTION, 'mt-3')}>一般会計。割合は AI の計算</p>
      <Sources>{SHARE.map(({ town, page, file }) => <Page key={town} href={`${file}#page=${page}`}>{town} 決算 {page}頁</Page>)}</Sources>
    </>
  )
}

const TALKS: { topic: string; ask: string; answer: React.ReactNode; more?: string; Proof: () => React.ReactNode }[] = [
  {
    topic: '医療費の助成',
    ask: '品川区の子どもの医療費助成、4年でどう変わった？',
    answer: <>予算は<wbr />R6年度に増え、<wbr /><em>2年続けて<wbr />減りました。</em></>,
    more: 'R8年度は21億3,440万円。R5年度より4.1%多い額です（AI の計算）。',
    Proof: Years,
  },
  {
    topic: '廃止とされた事業',
    ask: '品川区のR7年度の事業評価で、廃止とされた事業は？',
    answer: <><em>5つの事業</em>が、<wbr />廃止と<wbr />されました。</>,
    more: 'R6年度の支出がいちばん多いのは、区民保養所経費です。',
    Proof: Ended,
  },
  {
    topic: '印鑑条例',
    ask: '世田谷区議会の印鑑条例の改正、結局どうなった？',
    answer: <><em>可決</em>されました。</>,
    more: '印鑑登録の保証人になれる人の範囲が変わります。',
    Proof: Minutes,
  },
  {
    topic: '福祉の割合',
    ask: '三鷹と八王子、福祉に使う割合はどっちが大きい？',
    answer: <><em>八王子市</em>です。<wbr />差は1ポイント。</>,
    Proof: Shares,
  },
]

export function Ask() {
  const [at, setAt] = useState(0)
  return (
    <section id="ask" className="scroll-mt-14 bg-background">
      <div className="mx-auto w-full max-w-[1360px] px-6 py-20 md:px-10 md:py-28">
        <h2 className="town-head font-semibold">AI に聞けば、<wbr />出典の頁まで<wbr />返ってくる。</h2>
        <p className="mt-4 town-read leading-[1.8] md:mt-5">風土記を繋いだ AI の、答えの例です。</p>
        <ToggleGroup aria-label="質問" variant="chip" size="chip" value={[`${at}`]} onValueChange={(v) => { if (v[0]) setAt(Number(v[0])) }} className="mt-5 grid w-full grid-cols-2 md:mt-10 md:flex md:w-fit">
          {TALKS.map(({ topic }, i) => <ToggleGroupItem key={topic} value={`${i}`} className="h-11 px-2 text-base md:px-6">{topic}</ToggleGroupItem>)}
        </ToggleGroup>
        {TALKS.map(({ topic, ask, answer, more, Proof }, i) => (
          <div key={topic} hidden={i !== at} className="mt-6 md:mt-10 lg:grid lg:grid-cols-2 lg:gap-x-18">
            <p className="ml-auto w-fit max-w-[300px] rounded-2xl border border-foreground px-4 py-3 text-base lg:max-w-full">{ask}</p>
            <div className="mt-5 flex items-start gap-5 lg:col-start-1">
              <Creature pose="point" className="town-day mt-1 w-11 shrink-0 md:w-14" />
              <div>
                <p className="town-item font-semibold break-keep wrap-anywhere [&_em]:text-primary [&_em]:not-italic">{answer}</p>
                {more ? <p className="mt-2 text-base leading-[1.8]">{more}</p> : null}
              </div>
            </div>
            <div className="mt-6 lg:col-start-2 lg:mt-5"><Proof /></div>
          </div>
        ))}
      </div>
    </section>
  )
}
