import { useState } from 'react'
import { ArrowRightIcon, ArrowUpRightIcon, PlayIcon, PlusIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Title, titleVariants } from '@/components/ui/title'
import { cn } from '@/lib/utils'
import { Link } from '../nav/link'
import { Logo } from '../nav/brand'
import { FEEDBACK } from '../nav/feedback'
import { DOCS, FISCAL, PLATFORM } from '../nav/links'
import { Ask } from './ask'
import { Connect } from './connect'
import { ConnectBar } from './connect-bar'
import { PromptBar } from './prompt-bar'
import { Examples } from './before-after'
import { Hero } from './hero'
import { JAPAN_MAP, TOKYO_MAP } from './map.generated'
import { Creature, Crow, HEIGHT, Scene } from './town'

export interface LandingProps {
  towns: { code: string; name: string; prefecture: string; path: string }[]
  documents: number | null
}

const WRAP = 'mx-auto w-full max-w-[1200px] px-6 md:px-10'
const AWARD = 'https://www.metro.tokyo.lg.jp/information/press/2026/10/2026102010'
const FINAL = 'ABHPUTt3NCA'
const FINAL_TITLE = '都知事杯オープンデータ・ハッカソン2026 Final Stage'
const BIG = 'h-12 gap-2 rounded-lg px-6 text-base font-semibold'
const LEAD = 'mt-4 max-w-3xl text-base leading-[1.8]'

function BeforeAfter() {
  return (
    <section id="compare" className="bg-card">
      <div className={cn(WRAP, 'py-16 md:py-20')}>
        <Title size="section">PDF を、<br className="md:hidden" />AI が読める形に。</Title>
        <p className={LEAD}>読みづらい資料を、風土記が項目ごとに整えて AI に渡します。</p>
        <Examples />
      </div>
    </section>
  )
}

function Code({ children }: { children: React.ReactNode }) {
  return <pre className="overflow-x-auto font-mono text-sm leading-[1.9] whitespace-pre-wrap md:whitespace-pre"><code>{children}</code></pre>
}

function Develop() {
  return (
    <section id="develop" className="town-dev bg-card">
      <div className={cn(WRAP, 'py-16 md:py-20')}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-2 lg:gap-12">
          <div>
            <Title size="section">あなたも、作れる。</Title>
            <p className={LEAD}>開発者の方へ。同じ記録を、自分のコードから API で呼べます。</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button nativeButton={false} render={<a href={PLATFORM} />} className={cn(BIG, 'hover:bg-primary')}>API キーを発行<ArrowRightIcon aria-hidden="true" className="size-5" /></Button>
              <a href={`${DOCS}/rest`} className="inline-flex min-h-11 items-center text-base underline underline-offset-4">呼び方を見る</a>
            </div>
            <p className="mt-10 mb-2 text-base font-semibold">開発ツールに MCP で足す</p>
            <ConnectBar />
          </div>
          <div className="flex min-w-0 flex-col">
            <Crow className="town-crow mr-6 w-24 self-end" />
            <div className="rounded-lg border bg-background p-6 md:p-8">
              <p className="mb-3 text-base font-semibold">名前に「カラス」と付く事業を探すと</p>
              <Code>POST /v1/jurisdictions/-/<wbr />expenditures/-/<wbr />details:search{`
{
  "document_kind": "initial",
  "fiscal_year": { "min": 2025, "max": 2025 },
  "where": { "display_name": { "contains": "カラス" } }
}`}</Code>
              <div className="my-6 h-0.5 bg-foreground" />
              <p className="mb-3 text-base font-semibold">事業の名前と金額が返ってくる</p>
              <Code>{`"display_name": "カラスの巣撤去委託料",
"amount_yen": 165000`}</Code>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const TERMS = [
  ['無料枠あり', 'まずは無料で試せます。'],
  ['使った分だけ', '使った回数に応じた料金です。月額はありません。'],
  ['勝手に課金しない', '無料枠を使い切ったら、止まるだけです。'],
] as const

function Price() {
  return (
    <section id="price" className="town-night scroll-mt-14 overflow-hidden bg-(--town-sky) text-(--town-paper) [--u:5px] md:[--u:6px]">
      <div className={cn(WRAP, 'py-16 md:py-20')}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <h2 className="town-big font-semibold">サブスク、<br className="md:hidden" />なし。</h2>
          <Creature pose="cheer" className="hidden w-[calc(20*var(--u))] lg:block" />
        </div>
        <dl className="mt-10 grid gap-8 border-t-2 border-(--town-paper) pt-8 md:mt-12 md:grid-cols-3">
          {TERMS.map(([head, body]) => (
            <div key={head}>
              <dt className={cn(titleVariants({ size: 'h3' }), 'text-(--town-gold)')}>{head}</dt>
              <dd className="mt-2 text-base leading-[1.8]">{body}</dd>
            </div>
          ))}
        </dl>
        <Button nativeButton={false} render={<a href={PLATFORM} />} className={cn(BIG, 'mt-10 bg-(--town-gold) text-(--town-ink) hover:bg-(--town-gold) max-md:w-full')}>無料ではじめる<ArrowRightIcon aria-hidden="true" className="size-5" /></Button>
      </div>
    </section>
  )
}

const isPrefecture = (code: string) => code.slice(2, 5) === '000'

function CoverageMap({ towns }: Pick<LandingProps, 'towns'>) {
  const byCode = new Map(towns.map((t) => [t.code, t]))
  const prefs = new Map<string, { name: string; towns: LandingProps['towns'] }>()
  for (const t of towns) {
    if (isPrefecture(t.code)) continue
    const p = prefs.get(t.code.slice(0, 2)) ?? { name: t.prefecture, towns: [] }
    p.towns.push(t)
    prefs.set(t.code.slice(0, 2), p)
  }
  const tokyo = [...TOKYO_MAP.municipalities, ...TOKYO_MAP.islands]
  const whole = (code: string) => code === '13' && tokyo.every((m) => byCode.has(m.code))
  const [ix, iy, iw, ih] = JAPAN_MAP.inset
  const [fx, fy, fw, fh] = JAPAN_MAP.focus
  const [zx, zy, zw, zh] = JAPAN_MAP.zoom
  const summary = [...prefs.entries()].map(([code, p]) => `${p.name} ${whole(code) ? 'すべての市区町村' : `${p.towns.length} 市区町村`}`).join('、')
  return (
    <figure className="mx-auto w-full max-w-xl lg:mr-0">
      <svg role="img" aria-label={`収録している自治体の地図。${summary}`} viewBox={`0 0 ${JAPAN_MAP.width} ${JAPAN_MAP.height}`} className="block w-full overflow-visible">
        {JAPAN_MAP.prefectures.map((p) => {
          const hit = prefs.get(p.code)
          return <path key={p.code} d={p.d} className={hit ? (whole(p.code) ? 'fill-primary stroke-background' : 'fill-(--shade-3) stroke-background') : 'fill-(--town-blank) stroke-background'} strokeWidth={0.8} />
        })}
        <rect x={ix} y={iy} width={iw} height={ih} rx={4} className="fill-none stroke-border" />
        <rect x={fx - 3} y={fy - 3} width={fw + 6} height={fh + 6} rx={3} className="fill-none stroke-foreground" strokeWidth={0.8} />
        <path d={`M${fx + fw + 3} ${fy + fh + 3}L${zx} ${zy}`} className="fill-none stroke-foreground" strokeWidth={0.8} />
        <rect x={zx} y={zy} width={zw} height={zh} rx={6} className="fill-background stroke-foreground" strokeWidth={0.8} />
        <svg x={zx + 6} y={zy + 6} width={zw - 12} height={zh - 12} viewBox={`0 0 ${TOKYO_MAP.width} ${TOKYO_MAP.height}`}>
          {TOKYO_MAP.municipalities.map((m) => (
            <path key={m.code} d={m.d} vectorEffect="non-scaling-stroke" className={byCode.has(m.code) ? 'fill-primary stroke-background' : 'fill-(--town-blank) stroke-background'} strokeWidth={0.6} />
          ))}
        </svg>
        <Creature pose="flag" className="town-day" at={{ x: zx + zw - 96, y: zy - 47, width: 58, height: 47.125 }} />
      </svg>
      <figcaption className="mt-4 text-xs text-muted-foreground">地図は国土数値情報（行政区域）と地球地図日本（国土地理院）を加工して作成</figcaption>
    </figure>
  )
}

function Coverage({ towns }: Pick<LandingProps, 'towns'>) {
  return (
    <section id="coverage" className="overflow-hidden bg-background">
      <div className={cn(WRAP, 'grid items-center gap-10 py-16 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-16 md:py-20')}>
        <div>
          <Title size="section">あなたのまちは、<br />もうある？</Title>
          <p className={LEAD}>いま {towns.length} の自治体を収録しています。<br />無ければ、リクエストしてください。</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Button nativeButton={false} render={<a href={FEEDBACK} target="_blank" rel="noopener noreferrer" />} className={cn(BIG, 'hover:bg-primary')}>地域をリクエスト</Button>
            <Link href={FISCAL.path} className="inline-flex min-h-11 items-center gap-1 text-base underline underline-offset-4">収録中のまちを見る</Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm whitespace-nowrap text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-sm bg-primary" aria-hidden="true" />
          すべての市区町村
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-sm bg-(--shade-3)" aria-hidden="true" />
          一部の市区町村
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-sm bg-(--town-blank)" aria-hidden="true" />
          まだ無い
        </span>
      </div>
        </div>
        {towns.length ? <CoverageMap towns={towns} /> : null}
      </div>
    </section>
  )
}

const SPEND = [
  ['民生費', 114_315_076], ['総務費', 36_060_317], ['土木費', 32_550_034], ['教育費', 28_671_916], ['衛生費', 16_917_459], ['そのほか', 6_248_198],
] as const

function River({ width, to, tall, gap, type, className }: { width: number; to: number; tall: number; gap: number; type: number; className?: string }) {
  const total = SPEND.reduce((a, [, v]) => a + v, 0)
  const high = tall + gap * (SPEND.length - 1) + 12
  const tones = ['fill-(--shade-5)', 'fill-(--shade-4)', 'fill-(--shade-3)', 'fill-(--shade-3)', 'fill-(--shade-2)', 'fill-(--shade-2)']
  let a = (high - tall) / 2
  let b = 0
  return (
    <svg role="img" aria-label="品川区 令和7年度 当初予算の歳出が、民生費・総務費・土木費・教育費・衛生費などに分かれる流れ" viewBox={`0 0 ${width} ${high}`} className={cn('block w-full font-sans', className)}>
      {SPEND.map(([name, v], i) => {
        const h = (v / total) * tall
        const y0 = a
        const y1 = b
        a += h
        b += h + gap
        return (
          <g key={name}>
            <path d={`M0 ${y0}C${to / 2} ${y0},${to / 2} ${y1},${to} ${y1}L${to} ${y1 + h}C${to / 2} ${y1 + h},${to / 2} ${y0 + h},0 ${y0 + h}Z`} className={tones[i]} />
            <text x={to + type * 0.75} y={y1 + h / 2 + type / 3} className="fill-foreground font-semibold" fontSize={type}>{name}</text>
          </g>
        )
      })}
    </svg>
  )
}

function Apps() {
  return (
    <section id="apps" className="overflow-hidden bg-background">
      <div className={cn(WRAP, 'py-16 md:py-20')}>
        <Title size="section">この記録で、<br className="md:hidden" />アプリも作れる。</Title>
        <p className={LEAD}>これは、風土記の記録で作った<span className="whitespace-nowrap">「町の家計簿」</span>。まちの予算と決算を、事業の単位まで見られる web アプリです。</p>
        <Button nativeButton={false} render={<Link href={FISCAL.path} />} className={cn(BIG, 'mt-8 max-md:w-full')}>町の家計簿を開く<ArrowRightIcon aria-hidden="true" className="size-5" /></Button>
        <Link href={FISCAL.path} tabIndex={-1} aria-hidden="true" className="mt-10 ml-[calc(50%-50vw)] block"><River width={1200} to={1040} tall={190} gap={16} type={16} className="hidden lg:block" /><River width={800} to={660} tall={200} gap={16} type={16} className="hidden md:block lg:hidden" /><River width={520} to={330} tall={300} gap={28} type={20} className="md:hidden" /></Link>
        <p className="mt-4 text-sm text-muted-foreground">品川区 令和7年度 当初予算（一般会計の歳出）</p>
      </div>
    </section>
  )
}

const FAQ = [
  ['お金はかかりますか', '無料の枠があります。使い切っても、勝手に有料には切り替わりません。'],
  ['数字は合っていますか', '金額には出典の資料と頁が付くので、自分で確かめられます。読み取りの誤りはあり得るので、大事な判断の前は出典を見てください。'],
  ['AI が数字を作ってしまいませんか', '風土記が渡すのは、資料から取り込んだ数字です。一部は内訳を足した額です。AI が計算した値や説明は、出典と見比べてください。'],
  ['無料の分を使い切ったら、どうなりますか', '枠が戻るまで止まります。'],
  ['自治体の公式サービスですか', 'いいえ。自治体が公開した資料をもとに、風土記が作っています。'],
] as const

function Faq() {
  return (
    <section id="faq" className="bg-background">
      <div className={cn(WRAP, 'grid gap-8 py-16 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-20 md:py-20')}>
        <div>
          <Title size="section">よくある質問。</Title>
        </div>
        <div className="border-t-2 border-foreground">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-semibold outline-none focus-visible:ring-4 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                {q}
                <PlusIcon aria-hidden="true" className="size-6 shrink-0 text-primary transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="max-w-2xl pb-8 text-base leading-[1.8]">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function FinalVideo() {
  const [playing, setPlaying] = useState(false)
  const frame = 'aspect-video w-full rounded-2xl outline-none'
  if (playing) return <iframe src={`https://www.youtube-nocookie.com/embed/${FINAL}?autoplay=1`} title={FINAL_TITLE} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen ref={(el) => el?.focus()} className={frame} />
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`${FINAL_TITLE} の動画を再生する`} className={cn(frame, 'group relative block cursor-pointer overflow-hidden bg-(--town-ink) focus-visible:ring-4 focus-visible:ring-ring')}>
      <img src="/landing/final.webp" alt="" width={1280} height={720} loading="lazy" className="size-full object-cover" />
      <span className="absolute inset-0 m-auto grid h-12 w-17 place-items-center rounded-lg bg-(--shu) text-(--town-paper) transition-transform duration-150 group-hover:scale-110 md:h-16 md:w-23"><PlayIcon aria-hidden="true" weight="fill" className="size-6 md:size-8" /></span>
    </button>
  )
}

function Award() {
  return (
    <section id="award" className="bg-card">
      <div className={cn(WRAP, 'grid items-center gap-8 py-16 md:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16')}>
        <div>
          <p className="text-sm whitespace-nowrap">都知事杯オープンデータ・<wbr />ハッカソン2026 で受賞</p>
          <Title size="section" className="mt-2">データ活用賞。</Title>
          <a href={AWARD} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-1 text-base text-primary underline underline-offset-4">東京都の発表<ArrowUpRightIcon aria-hidden="true" className="size-4" /></a>
        </div>
        <FinalVideo />
      </div>
    </section>
  )
}

function Morning() {
  return (
    <section id="start" className="town-night relative overflow-hidden bg-(--town-sky) text-(--town-paper) [--u:5px] md:[--u:8px]">
      <div className={cn(WRAP, 'relative z-10 pt-16 md:pt-20')}>
        <h2 className="town-big font-semibold">AI とデータを<br />繋ぎましょう。</h2>
        <div className="mt-8 md:mt-10"><PromptBar /></div>
      </div>
      <div className="relative mt-10 h-[calc(44*var(--u))] md:mt-4 md:h-[calc(46*var(--u))]">
        <span aria-hidden="true" className="absolute right-[12%] bottom-[40%] size-[calc(26*var(--u))] rounded-full bg-(--town-gold) md:right-[16%]" />
        <Scene far />
        <div className="absolute inset-0 -translate-x-[calc(476*var(--u))] md:-translate-x-[calc(440*var(--u))]"><Scene /></div>
        <Creature pose="plug" className="town-outline absolute left-[74%] w-[calc(14*var(--u))] md:left-[47%] md:w-[calc(20*var(--u))]" style={{ bottom: `calc(${HEIGHT - 46} * var(--u))` }} />
      </div>
    </section>
  )
}

function LandingFooter() {
  const links = [
    ['ドキュメント', DOCS],
    ['利用規約', `${DOCS}/terms`],
    ['プライバシーポリシー', `${DOCS}/privacy`],
    ['お問い合わせ', 'mailto:support@fudoki.dev'],
  ] as const
  return (
    <footer>
            <div className={`mx-auto w-full max-w-[1200px] px-6 md:px-10 flex flex-wrap items-center justify-between gap-6 py-10 text-sm text-muted-foreground`}>
        <span className="flex items-center gap-4">
          <Logo className="h-7.5 w-auto text-primary" />
          <span className="text-xs">© 2026 風土記</span>
        </span>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="フッター">
          {links.map(([label, href]) => (
            <a key={label} href={href} className="hover:text-foreground">{label}</a>
          ))}
        </nav>
      </div>
    </footer>
  )
}

export function Landing({ towns, documents }: LandingProps) {
  return (
    <>
      <main>
        <Hero documents={documents} />
        <Ask />
        <BeforeAfter />
        <Coverage towns={towns} />
        <Price />
        <Connect />
        <Apps />
        <Develop />
        <Faq />
        <Award />
        <Morning />
      </main>
      <LandingFooter />
    </>
  )
}
