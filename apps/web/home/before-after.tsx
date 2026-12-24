import { ArrowRightIcon, ChatsCircleIcon, ListBulletsIcon, WalletIcon } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { Title } from '@/components/ui/title'
import { cn } from '@/lib/utils'
import { Logo } from '../nav/brand'

type Side = 'above' | 'above-end' | 'below' | 'right'
type Spot = readonly [x: number, y: number, width: number, height: number, side: Side]

interface Field {
  name: string
  value: string
  spot?: Spot
  strong?: boolean
}

interface Speech {
  who: string
  said: string
  spots: readonly [Spot, Spot]
}

interface Example {
  label: string
  icon: Icon
  paper: string
  src: string
  width: number
  height: number
  faint?: boolean
  alt: string
  fields: Field[]
  speeches?: Speech[]
  source: string
  href?: string
}

const EXAMPLES: Example[] = [
  {
    label: '予算・決算',
    icon: WalletIcon,
    paper: '品川区の予算書（PDF）',
    src: '/landing/budget.webp',
    width: 992,
    height: 632,
    faint: true,
    alt: '品川区 令和7年度予算 事項別明細書の見開き268・269頁。左に3款 民生費・2項 児童福祉費・3目 子育て応援費の予算額、右の説明に子どもすこやか医療費助成事業【子育て応援課】2,235,004千円が並ぶ',
    fields: [
      { name: '自治体', value: '品川区' },
      { name: '年度', value: '令和7年度 当初予算' },
      { name: '款', value: '民生費', spot: [5.8, 1.6, 3.4, 2.2, 'above'] },
      { name: '項', value: '児童福祉費', spot: [7.2, 4, 5.4, 2.2, 'right'] },
      { name: '目', value: '子育て応援費', spot: [3.2, 14, 4.5, 5, 'below'] },
      { name: '事業', value: '子どもすこやか医療費助成事業', spot: [68.6, 49.3, 12.1, 2.9, 'above'], strong: true },
      { name: '金額', value: '22億3,500万円', spot: [94, 49.3, 4.3, 2.9, 'above-end'], strong: true },
      { name: '所管', value: '子育て応援課', spot: [81, 49.3, 5.7, 2.9, 'below'] },
    ],
    source: '品川区 令和7年度予算 事項別明細書 PDF 47頁',
    href: 'https://www.city.shinagawa.tokyo.jp/_res/projects/default_project/_page_/001/005/655/2025tousyoyosan_5.pdf#page=47',
  },
  {
    label: '事業評価',
    icon: ListBulletsIcon,
    paper: '品川区の事務事業評価シート（PDF）',
    src: '/landing/evaluation.webp',
    width: 1200,
    height: 664,
    alt: '品川区 令和7年度 事務事業評価シートの1頁。居宅介護福祉用具費の予算科目（介護保険特別会計・保険給付費・居宅介護サービス等諸費・居宅介護福祉用具費）と担当課（高齢者福祉課）、予算現額27,138千円・決算額24,060千円・執行率88.7%の表',
    fields: [
      { name: '自治体', value: '品川区' },
      { name: '年度', value: '令和6年度' },
      { name: '款', value: '保険給付費', spot: [48.8, 12.9, 8.6, 3.4, 'above'] },
      { name: '項', value: '居宅介護サービス等諸費', spot: [76.9, 12.9, 17.6, 3.4, 'above'] },
      { name: '事業', value: '居宅介護福祉用具費', spot: [15.2, 7, 17.4, 4, 'right'], strong: true },
      { name: '予算', value: '2,714万円', spot: [31.6, 88.6, 5.8, 4, 'above'], strong: true },
      { name: '決算', value: '2,406万円', spot: [46.8, 88.6, 5.8, 4, 'above'], strong: true },
      { name: '執行率', value: '89%', spot: [94, 88.6, 4.8, 4, 'above-end'] },
      { name: '担当課', value: '高齢者福祉課', spot: [48.2, 20.6, 10, 3.8, 'below'] },
      { name: '方向性', value: '継続する事業' },
    ],
    source: '品川区 事務事業評価シート PDF 278頁',
    href: 'https://www.city.shinagawa.tokyo.jp/_res/projects/default_project/_page_/001/005/173/20240222105532_36.pdf#page=278',
  },
  {
    label: '議会',
    icon: ChatsCircleIcon,
    paper: '世田谷区議会の会議録',
    src: '/landing/council.webp',
    width: 672,
    height: 496,
    alt: '世田谷区議会 令和8年9月定例会 10月20日の会議録の頁。見出しのあとに、石川ナオミ議長の発言が3つ並ぶ',
    fields: [
      { name: '議会', value: '世田谷区議会', spot: [0.8, 13, 15.3, 4.6, 'right'] },
      { name: '会議', value: '令和8年 9月定例会', spot: [0.8, 2.1, 33.6, 4.6, 'right'] },
      { name: '日付', value: '2026年10月20日', spot: [0.8, 18.5, 25.5, 4.8, 'right'] },
    ],
    speeches: [
      { who: '石川ナオミ 議長', said: 'ただいまから本日の会議を開きます。', spots: [[3.4, 38.2, 20.9, 4.6, 'above'], [26, 38.2, 42, 4.6, 'right']] },
      { who: '石川ナオミ 議長', said: '直ちに日程に入ります。', spots: [[3.4, 52.3, 20.9, 4.6, 'above'], [26, 52.3, 27, 4.6, 'right']] },
      { who: '石川ナオミ 議長', said: '本五件に関し、決算特別委員長の報告を求めます。', spots: [[3.4, 89.4, 20.9, 4.6, 'above'], [26, 89.4, 57.2, 4.6, 'right']] },
    ],
    source: '世田谷区議会 会議録 10月20日-05号',
  },
]

const TAG = 'inline-block rounded-sm bg-primary px-1 text-xs whitespace-nowrap text-primary-foreground'
const AT: Record<Side, string> = {
  above: 'bottom-full left-0 mb-1',
  'above-end': 'right-0 bottom-full mb-1',
  below: 'top-full left-0 mt-1',
  right: 'left-full top-1/2 ml-1 -translate-y-1/2',
}

function Mark({ name, spot: [x, y, w, h, side] }: { name: string; spot: Spot }) {
  return (
    <span
      aria-hidden="true"
      className="absolute rounded-sm outline-1 outline-primary md:outline-2"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${w}%`,
        height: `${h}%`,
      }}
    >
      <span className={cn('absolute', TAG, AT[side])}>{name}</span>
    </span>
  )
}

function Paper({ src, width, height, faint, alt, fields, speeches = [] }: Example) {
  return (
    <div className="relative overflow-clip rounded-sm border border-border bg-page pt-4">
      <div className="relative">
        <img src={src} width={width} height={height} alt={alt} loading="lazy" decoding="async" className={cn('block h-auto w-full', faint && 'brightness-75 contrast-200')} />
        {fields.map(({ name, spot }) => spot && <Mark key={name} name={name} spot={spot} />)}
        {speeches.map(({ said, spots }) => [
          <Mark key={`${said}-who`} name="発言者" spot={spots[0]} />,
          <Mark key={said} name="発言" spot={spots[1]} />,
        ])}
      </div>
    </div>
  )
}

const HEAD = 'bg-card px-3 py-2 text-left align-middle font-normal'

function Name({ tagged, children }: { tagged?: boolean; children: React.ReactNode }) {
  return <span className={tagged ? TAG : 'px-1 text-xs whitespace-nowrap text-muted-foreground'}>{children}</span>
}

function Sheet({ fields, speeches, source, href }: Example) {
  return (
    <div className="overflow-clip rounded-lg border border-border bg-background">
      <table className="w-full border-collapse text-base">
        <tbody>
          {fields.map(({ name, value, spot, strong }) => (
            <tr key={name} className="border-b border-border">
              <th scope="row" className={cn(HEAD, 'w-20 border-r border-border')}><Name tagged={!!spot}>{name}</Name></th>
              <td className={cn('px-3 py-2', strong && 'font-semibold text-primary')}>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {speeches ? (
        <table className="w-full border-collapse text-base">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className={cn(HEAD, 'w-36 border-r border-border')}><Name tagged>発言者</Name></th>
              <th scope="col" className={HEAD}><Name tagged>発言</Name></th>
            </tr>
          </thead>
          <tbody>
            {speeches.map(({ who, said }) => (
              <tr key={said} className="border-b border-border">
                <td className="border-r border-border px-3 py-2 align-top">{who}</td>
                <td className="px-3 py-2 align-top">{said}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <p className="px-3 py-2 text-xs text-muted-foreground">
        出典 →{' '}
        {href ? <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">{source}</a> : source}
      </p>
    </div>
  )
}

function Comparison(e: Example) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-4 md:grid-cols-[minmax(0,6fr)_2.5rem_minmax(0,5fr)] md:items-start">
      <p className="text-center text-base font-medium text-muted-foreground md:self-end">{e.paper}</p>
      <p className="order-4 md:order-none md:col-start-3 md:self-end"><Logo className="mx-auto block h-7 w-auto text-primary" /></p>
      <div className="order-2 md:order-none"><Paper {...e} /></div>
      <ArrowRightIcon aria-hidden="true" className="order-3 mx-auto size-8 rotate-90 text-primary md:order-none md:rotate-0 md:self-center" />
      <div className="order-5 md:order-none"><Sheet {...e} /></div>
    </div>
  )
}

export function Examples() {
  return (
    <div className="mt-10 w-full space-y-24 text-left md:space-y-32">
      {EXAMPLES.map((e) => (
        <section key={e.label} className="space-y-10">
          <div className="flex flex-col items-center gap-4">
            <span className="grid size-16 place-items-center rounded-2xl bg-accent text-primary" aria-hidden="true">
              <e.icon className="size-8" />
            </span>
            <Title size="h1" as="h3">{e.label}</Title>
          </div>
          <Comparison {...e} />
        </section>
      ))}
    </div>
  )
}
