import { ArrowUpRightIcon, PlusIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Title, titleVariants } from '@/components/ui/title'
import { Creature } from './town'

type Source = readonly [label: string, href?: string]

const SHARE = [
  { town: '三鷹市', part: 44_901_001_222, whole: 86_852_424_416 },
  { town: '八王子市', part: 128_531_094_318, whole: 243_948_213_327 },
]

const YEARS = [
  { year: 'R5', yen: 2_051_210_000, label: '20億5,121万' },
  { year: 'R6', yen: 2_274_770_000, label: '22億7,477万' },
  { year: 'R7', yen: 2_235_000_000, label: '22億3,500万' },
  { year: 'R8', yen: 2_134_400_000, label: '21億3,440万' },
]

function Shares() {
  return (
    <div className="space-y-8">
      {SHARE.map(({ town, part, whole }, i) => {
        const pct = ((part / whole) * 100).toFixed(1)
        return (
          <div key={town}>
            <p className="flex items-baseline justify-between gap-4">
              <span className="text-base font-semibold">{town}</span>
              <span className={cn(titleVariants({ size: 'display' }), 'tabular-nums', i && 'text-primary')}>{pct}<span className="text-[0.5em]">%</span></span>
            </p>
            <div className="mt-2 h-8 bg-(--shade-1)"><div className={cn('h-full', i ? 'bg-primary' : 'bg-(--shade-3)')} style={{ width: `${pct}%` }} /></div>
          </div>
        )
      })}
      <p className="text-sm text-muted-foreground">一般会計の歳出に占める民生費。令和7年度決算。割合は AI の計算</p>
    </div>
  )
}

function Years() {
  const max = Math.max(...YEARS.map((y) => y.yen))
  return (
    <div>
      <p className="mb-6 flex flex-wrap items-baseline gap-x-3 font-semibold"><span className="text-base">R5 から R8 で</span><span className={cn(titleVariants({ size: 'display' }), 'text-primary tabular-nums')}>{((YEARS.at(-1)!.yen / YEARS[0]!.yen - 1) * 100).toFixed(1)}<span className="text-[0.5em]">%増</span></span></p>
      <div className="grid grid-cols-4 items-end gap-2 md:gap-4">
        {YEARS.map(({ year, yen, label }) => (
          <div key={year}>
            <p className={cn('text-xs font-semibold whitespace-nowrap tabular-nums sm:text-base', year === 'R8' && 'text-primary')}>{label}</p>
            <div className={cn('mt-2', year === 'R8' ? 'bg-primary' : 'bg-(--shade-2)')} style={{ height: `${(yen / max) * 10}rem` }} />
            <p className="mt-2 text-base">{year}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">子どもすこやか医療費助成事業。当初予算、円。増減は AI の計算</p>
    </div>
  )
}

function Minutes() {
  return (
    <div>
      <p className={cn(titleVariants({ size: 'display' }), 'text-primary')}>可決</p>
      <blockquote className="mt-5 text-base leading-[1.8]">「御異議なしと認めます。よって議案第八十七号は委員長報告どおり可決いたしました。」</blockquote>
      <p className="mt-3 text-sm text-muted-foreground">石川ナオミ議長。令和8年9月29日 本会議</p>
    </div>
  )
}

const ENDED = [
  ['区民保養所経費', '1億4,525万7,000円'],
  ['区民斎場運営費', '3,413万円'],
  ['フィルムコミッション事業', '560万円'],
  ['配食サービス栄養改善事業', '153万4,000円'],
  ['企業・大学等との連携促進', '109万5,000円'],
] as const

function Ended() {
  return (
    <div>
      <p className={cn(titleVariants({ size: 'display' }), 'text-primary')}>5事業</p>
      <dl className="mt-6">
        {ENDED.map(([name, yen]) => (
          <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-border py-3">
            <dt className="text-base font-semibold">{name}</dt>
            <dd className="text-base tabular-nums">{yen}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">評価の方向性が「事業の廃止」のもの。金額は令和6年度の決算額</p>
    </div>
  )
}

const SHEET = 'https://www.city.shinagawa.tokyo.jp/ct/pdf/20240222105532_36.pdf'

const ASKS: { ask: string; answer: () => React.ReactNode; sources: Source[] }[] = [
  {
    ask: '品川区の子どもの医療費助成、4年でどう変わった？',
    answer: Years,
    sources: (['657/20230208174032_9.pdf#page=126', '656/20240208145918_8.pdf#page=133', '655/2025tousyoyosan_5.pdf#page=47', '654/2026tousyoyosan_3.pdf#page=137'] as const).map(
      (p, i) => [`${YEARS[i]!.year} 予算 ${p.split('=')[1]}頁`, `https://www.city.shinagawa.tokyo.jp/_res/projects/default_project/_page_/001/005/${p}`] as const,
    ),
  },
  {
    ask: '品川区の事業評価で、廃止とされた事業は？',
    answer: Ended,
    sources: [76, 103, 140, 317, 23].map((p) => [`評価シート ${p}頁`, `${SHEET}#page=${p}`] as const),
  },
  {
    ask: '世田谷区議会の印鑑条例の改正、結局どうなった？',
    answer: Minutes,
    sources: [['世田谷区議会 会議録 9月29日-04号']],
  },
  {
    ask: '三鷹と八王子、福祉に使う割合はどっちが大きい？',
    answer: Shares,
    sources: [
      ['三鷹市 決算 155頁', 'https://www.city.mitaka.lg.jp/c_service/087/attached/attach_87972_1.pdf#page=155'],
      ['八王子市 決算 217頁', 'https://www.city.hachioji.tokyo.jp/shisei/001/010/001/003/p037912_d/fil/R7shuyounasesaku.pdf#page=217'],
    ],
  },
]

export function Ask() {
  const [at, setAt] = useState(0)
  return (
    <section id="ask" className="scroll-mt-14 bg-background">
      <div className="mx-auto w-full max-w-[1200px] px-6 py-16 md:px-10 md:py-20">
        <Title size="section" className="relative">
          <Creature pose="page" className="town-day absolute right-0 bottom-3 hidden w-20 lg:block" />
          AI に聞けば、<br className="md:hidden" />出典の頁まで<br className="md:hidden" />返ってくる。
        </Title>
        <div className="mt-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_auto_auto_auto_1fr] lg:gap-x-20">
          {ASKS.map(({ ask, answer: Answer, sources }, i) => {
            const open = i === at
            return [
              <button
                key={ask}
                type="button"
                aria-expanded={open}
                aria-controls={`answer-${i}`}
                onClick={() => setAt(i)}
                className={cn(titleVariants({ size: 'h3' }), 'block w-full cursor-pointer border-t-2 py-5 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring lg:col-start-1', open ? 'border-foreground' : 'border-border text-muted-foreground hover:text-foreground')}
              >
                <span className="flex items-start justify-between gap-6">{ask}<PlusIcon aria-hidden="true" className={cn('mt-1 size-5 shrink-0 text-primary transition-transform duration-200', open && 'rotate-45')} /></span>
              </button>,
              <div key={`${ask}-a`} id={`answer-${i}`} hidden={!open} className="pt-2 pb-10 lg:col-start-2 lg:row-span-5 lg:row-start-1 lg:py-0">
                <Answer />
                <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-muted-foreground">出典</span>
                  {sources.map(([label, href]) => href ? (
                    <a key={label} href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-4">{label}<ArrowUpRightIcon aria-hidden="true" className="size-3" /></a>
                  ) : <span key={label}>{label}</span>)}
                </p>
              </div>,
            ]
          })}
        </div>
      </div>
    </section>
  )
}
