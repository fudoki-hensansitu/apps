import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { Fragment, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { PromptBar } from './prompt-bar'
import { Creature, Firework, HEIGHT, Scene, WIDTH } from './town'

interface Job {
  x: number
  top: number
  town: string
  name: string
  yen: number
  page: number
  href: string
}

const JOBS: Job[] = [
  { x: 107, top: -2, town: '国分寺市', name: 'カラスの巣|撤去委託料', yen: 165_000, page: 82, href: 'https://www.city.kokubunji.tokyo.jp/_res/projects/default_project/_page_/001/033/797/r7ippan1.pdf' },
  { x: 161, top: 15, town: '小金井市', name: 'アライグマ・|ハクビシン|防除委託料', yen: 1_166_000, page: 105, href: 'https://www.city.koganei.lg.jp/shisei/zaiseiyosan/yosan/yosanhensei/R7_Jikouetsu.files/02_R7saisyutu.pdf' },
  { x: 239, top: 14, town: '日の出町', name: 'つるつる温泉|屋根改修工事', yen: 17_913_000, page: 101, href: 'https://www.town.hinode.tokyo.jp/cmsfiles/contents/0000001/1754/R7_yosansyo.pdf' },
  { x: 332, top: 17, town: '西東京市', name: 'トイレトラック', yen: 26_487_000, page: 5, href: 'https://www.city.nishitokyo.lg.jp/siseizyoho/zaisei/yosan/reiwa-7/ippan/R7ippankaikeiyosan.files/r7_07_jikoubetumeisai_09_syoubou.pdf' },
  { x: 412, top: -2, town: '国分寺市', name: '「国分寺×宇宙」|推進事業委託料', yen: 2_365_000, page: 115, href: 'https://www.city.kokubunji.tokyo.jp/_res/projects/default_project/_page_/001/033/797/r7ippan2.pdf' },
  { x: 503, top: 16, town: '神戸市', name: '動物園の|維持管理', yen: 684_924_000, page: 35, href: 'https://www.city.kobe.lg.jp/documents/77626/r7kensetsu2.pdf' },
]

const START = 0.04
const LEAD = 0.72
const DEPTH = 0.4
const WALK = 0.45

const lead = (depth: number) => ({ transform: `translateX(min(0px, calc((${LEAD * 100}cqw - ${JOBS[0]!.x} * var(--u)) * ${depth})))` })

const plain = (job: Job) => job.name.replaceAll('|', '')

const yen = (n: number) => {
  const oku = Math.floor(n / 1e8)
  const man = Math.floor((n % 1e8) / 1e4)
  const rest = n % 1e4
  return `${oku ? `${oku}億` : ''}${man ? `${man.toLocaleString('ja-JP')}万` : ''}${rest ? rest.toLocaleString('ja-JP') : ''}円`
}

const Tag = ({ job, on, off }: { job: Job; on: boolean; off: boolean }) => (
  <span
    className={cn('absolute -translate-x-1/2 -translate-y-full rounded-sm px-2 py-1 text-xs font-medium whitespace-nowrap transition-opacity duration-200 md:text-sm', off ? 'opacity-0' : !on && 'town-tag', on ? 'bg-(--town-gold) text-(--town-ink)' : 'bg-(--town-paper) text-(--town-ink)')}
    style={{ left: `calc(${job.x} * var(--u))`, bottom: `calc(${HEIGHT - job.top - 6} * var(--u))` }}
  >
    {plain(job)}
  </span>
)

export function Hero({ documents }: { documents: number | null }) {
  const track = useRef<HTMLElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const near = useRef<HTMLDivElement>(null)
  const far = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const sky = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(-1)
  const [step, setStep] = useState(0)
  const [there, setThere] = useState(false)
  const [still, setStill] = useState(false)

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setStill(reduce.matches)
    apply()
    reduce.addEventListener('change', apply)
    return () => reduce.removeEventListener('change', apply)
  }, [])

  useEffect(() => {
    const el = track.current
    const box = strip.current
    if (!el || !box) return
    let raf = 0
    const draw = () => {
      raf = 0
      const w = box.clientWidth
      const phone = w < 768
      const u = parseFloat(getComputedStyle(near.current!.firstElementChild!).width) / WIDTH
      const wide = w / u
      const from = Math.max(0, JOBS[0]!.x - wide * LEAD)
      if (still) {
        box.scrollLeft ||= from * u
        return
      }
      const run = el.offsetHeight - innerHeight
      const t = run <= 0 ? 0 : Math.min(1, Math.max(0, -el.getBoundingClientRect().top / run))
      const zoom = phone ? Math.max(1, Math.min(2, (innerHeight * 0.4) / (u * HEIGHT))) : 1
      const grow = 1 + (zoom - 1) * Math.min(1, t / START)
      const view = wide / zoom
      const stop = (i: number) => (i < 0 ? from : Math.min(WIDTH - view, Math.max(0, JOBS[i]!.x - view * (phone ? 0.64 : 0.58))))
      const walked = Math.max(0, (t - START / 2) / (1 - START / 2)) * JOBS.length
      const leg = Math.min(JOBS.length - 1, Math.floor(walked))
      const k = Math.min(1, (walked - leg) / WALK)
      const cam = stop(leg - 1) + (stop(leg) - stop(leg - 1)) * k * k * (3 - 2 * k)
      near.current!.style.transform = `translate3d(${-cam * u}px,0,0)`
      far.current!.style.transform = `translate3d(${-cam * u * DEPTH}px,0,0)`
      sky.current!.style.opacity = `${Math.max(0, 1 - walked / 0.8)}`
      world.current!.style.transform = `scale(${grow})`
      setStep(Math.floor(cam / 3))
      setOn(k > 0.5 ? leg : leg - 1)
      setThere(k === 1)
    }
    const ask = () => { raf ||= requestAnimationFrame(draw) }
    draw()
    addEventListener('scroll', ask, { passive: true })
    const size = new ResizeObserver(ask)
    size.observe(box)
    return () => { removeEventListener('scroll', ask); size.disconnect(); cancelAnimationFrame(raf) }
  }, [still])

  const job = JOBS[on]
  return (
    <section ref={track} className={cn('town-night relative -mt-14', !still && 'h-[480svh]')}>
      <div className={cn('flex h-svh min-h-[36rem] flex-col overflow-hidden bg-(--town-sky) text-(--town-paper)', !still && 'sticky top-0')}>
        <div className="relative z-10 mx-auto w-full max-w-[1360px] px-6 pt-20 md:px-10 md:pt-24">
          <div inert={!!job} className={cn('transition-opacity duration-200', job && 'opacity-0')}>
            <p className="short-hide text-sm text-(--town-soft)">β版{documents ? ` · 自治体の資料 ${documents.toLocaleString('ja-JP')}件を収録` : null}</p>
            <h1 className="town-big mt-3 font-semibold">自治体のデータを<br /><span className="text-(--town-gold)">AI</span> に繋ぐ。</h1>
            <p className="town-lead mt-4 max-w-5xl break-keep md:mt-5">風土記は、<wbr />自治体ごとに<wbr />形の違うデータを<wbr />集めて整理し、<wbr />AI から<wbr />参照しやすい形で<wbr />配る<wbr />プロダクトです。<br />予算・決算・<wbr />事業評価・<wbr />議会を、<wbr />出典つきで<wbr />検索できます。</p>
            <div className="mt-4 md:mt-6"><PromptBar /></div>
          </div>
          <div aria-hidden={!job} inert={!job} className={cn('absolute inset-x-6 top-20 transition-opacity duration-200 md:inset-x-10 md:top-28', !job && 'opacity-0')}>
            {JOBS.map((j, i) => (
              <div key={j.name} className={cn('absolute inset-x-0 top-0', i !== on && 'invisible')}>
                <p className="town-read text-(--town-soft)">たとえば、{j.town}の令和7年度 当初予算</p>
                <p className={cn('town-name mt-3 font-semibold break-keep', j.name.startsWith('「') && '-indent-[0.5em]')}>{j.name.split('|').map((part) => <Fragment key={part}>{part}<wbr /></Fragment>)}</p>
                <p className="town-name town-yen mt-1 font-semibold whitespace-nowrap text-(--town-gold) tabular-nums">{yen(j.yen)}</p>
                <a tabIndex={i === on ? 0 : -1} href={`${j.href}#page=${j.page}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-1 text-base underline underline-offset-4">
                  {j.town}の予算書 PDF {j.page}頁<ArrowUpRightIcon aria-hidden="true" className="size-4" />
                </a>
              </div>
            ))}
          </div>
        </div>
        <div ref={strip} {...(still ? { tabIndex: 0, role: 'group', 'aria-label': '予算の項目でできたまち。横に動かせます' } : {})} className={cn('town-strip relative min-h-40 flex-1', still ? 'overflow-x-auto overflow-y-hidden' : '')}>
          <div ref={world} className="town-scale absolute inset-0 origin-bottom-left">
          <div ref={sky} aria-hidden="true" className={cn('pointer-events-none absolute inset-0', still && 'translate-y-1/3')}>
            <Firework tone="gold" size={27} className="hidden lg:right-[5%] lg:bottom-[88%] lg:block" />
            <Firework tone="shu" size={19} className="hidden lg:right-[24%] lg:bottom-[78%] lg:block" />
            <Firework tone="sakura" size={15} className="right-[56%] bottom-[60%] lg:right-[1%] lg:bottom-[62%]" />
          </div>
          <div ref={far} aria-hidden="true" className="absolute inset-0 will-change-transform" style={still ? undefined : lead(DEPTH)}><Scene far /></div>
          <div ref={near} aria-hidden="true" className="absolute inset-0 will-change-transform" style={still ? undefined : lead(1)}>
            <Scene />
            {JOBS.map((j, i) => <Tag key={j.name} job={j} on={i === on} off={on >= 0 && i !== on} />)}
          </div>
          <Creature pose={there ? 'point' : 'walk'} step={step} className="town-outline absolute left-[5%] w-[calc(12*var(--u))] md:left-[25%] md:w-[calc(20*var(--u))]" style={{ bottom: `calc(${HEIGHT - 46} * var(--u))` }} />
          </div>
        </div>
        {still ? null : (
          <ul className="sr-only" aria-label="まちの仕事と出典">
            {JOBS.map((j, i) => (
              <li key={j.name}>
                <a href={`${j.href}#page=${j.page}`} target="_blank" rel="noreferrer" onFocus={() => {
                  const el = track.current!
                  const run = el.offsetHeight - innerHeight
                  scrollTo(0, el.getBoundingClientRect().top + scrollY + run * (START / 2 + ((i + 0.7) / JOBS.length) * (1 - START / 2)))
                }}>{j.town} {plain(j)} {yen(j.yen)} 出典 PDF {j.page}頁</a>
              </li>
            ))}
          </ul>
        )}
      </div>
      {still ? (
        <ul className="bg-(--town-sky) px-6 pb-16 text-(--town-paper) md:px-10">
          {JOBS.map((j) => (
            <li key={j.name} className="mx-auto flex max-w-[1280px] flex-wrap items-baseline gap-x-6 gap-y-1 border-t border-(--town-mid) py-4 text-base">
              <span className="w-24 text-(--town-soft)">{j.town}</span>
              <span className="town-sum grow font-semibold">{plain(j)}</span>
              <span className="town-sum font-semibold text-(--town-gold) tabular-nums">{yen(j.yen)}</span>
              <a href={`${j.href}#page=${j.page}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">PDF {j.page}頁</a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
