import * as React from 'react'
import { MagnifyingGlassIcon, NavigationArrowIcon, WarningCircleIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { withCheckDigit } from '../jurisdiction/code'
import type { MapEntry } from '../jurisdiction/index-table'
import { LocateError, locateMunicipality } from './locate'
import { townOf } from './towns'

type Locate = { busy?: boolean; error?: string; denied?: boolean; hit?: MapEntry }

const NARROW = '(max-width: 767px)'
const UNDER_HEADER = 68

export function SearchBox({ value, onChange, onEnter, onDown, onPick, resultsId }: { value: string; onChange: (value: string) => void; onEnter: () => void; onDown: () => void; onPick: (e: MapEntry) => void; resultsId: string }) {
  const [loc, setLoc] = React.useState<Locate | null>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const asked = React.useRef(0)
  const locate = async () => {
    const id = ++asked.current
    const show = (next: Locate) => id === asked.current && setLoc(next)
    show({ busy: true })
    try {
      const muni = await locateMunicipality()
      const hit = await townOf(withCheckDigit(muni))
      show(hit ? { hit } : hit === undefined ? { error: '現在地のまちは、まだ収録していません' } : { error: '現在地のまちを調べられませんでした' })
    } catch (e) {
      show(e instanceof LocateError ? { error: e.message, denied: e.denied } : { error: '現在地を取得できませんでした' })
    }
  }
  const change = (text: string) => {
    if (text) {
      asked.current++
      setLoc(null)
    }
    onChange(text)
  }
  const lift = () => {
    const el = input.current
    if (el && matchMedia(NARROW).matches) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - UNDER_HEADER })
  }
  const keyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Enter' && value.trim()) {
      e.preventDefault()
      onEnter()
    } else if (e.key === 'ArrowDown' && value.trim()) {
      e.preventDefault()
      onDown()
    } else if (e.key === 'Escape') change('')
  }
  return (
    <div className="mt-6 max-w-[720px] sm:mt-7">
      <div className="relative">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-brand-fill-muted" aria-hidden="true" />
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoComplete="off"
          aria-label="まちを探す"
          aria-controls={resultsId}
          placeholder="まちの名前で探す"
          value={value}
          onChange={(e) => change(e.target.value)}
          onKeyDown={keyDown}
          onFocus={lift}
          className="h-14 w-full rounded-lg bg-brand-fill pr-28 pl-12 text-base text-brand-fill-foreground outline-offset-3 placeholder:text-brand-fill-muted focus:outline-2 focus:outline-brand-foreground"
        />
        {value ? (
          <button
            type="button"
            aria-label="入力を消す"
            onClick={() => {
              change('')
              input.current?.focus()
            }}
            className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-brand-fill-muted hover:text-brand-fill-foreground"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            aria-label="現在地から選ぶ"
            disabled={loc?.busy}
            onClick={() => void locate()}
            className="absolute top-1/2 right-2 inline-flex h-10 -translate-y-1/2 items-center gap-1 rounded-lg border bg-accent px-3 text-sm font-medium text-accent-foreground transition-colors after:absolute after:-inset-2 hover:border-primary"
          >
            <NavigationArrowIcon className="size-4" aria-hidden="true" />
            現在地
          </button>
        )}
      </div>
      {loc ? (
        <div className={cn('town-swap mt-3', !loc.error && 'text-brand-fill-foreground')}>
          <LocateResult loc={loc} onPick={onPick} onRetry={() => void locate()} onClose={() => setLoc(null)} />
        </div>
      ) : null}
    </div>
  )
}

const LOCATION_NOTE = '位置情報は保存されません'

function LocateResult({ loc, onPick, onRetry, onClose }: { loc: Locate; onPick: (e: MapEntry) => void; onRetry: () => void; onClose: () => void }) {
  if (loc.busy)
    return (
      <div role="status" className="flex items-center gap-3 rounded-2xl bg-brand-fill px-4 py-4 shadow-[var(--shadow-pill)] dark:shadow-none text-sm">
        <span className="town-ping relative grid size-9 place-items-center rounded-full bg-secondary text-primary">
          <NavigationArrowIcon className="size-[18px]" />
        </span>
        <span className="flex flex-col gap-1">
          現在地のまちを調べています…
          <span className="text-xs text-brand-fill-muted">{LOCATION_NOTE}</span>
        </span>
      </div>
    )
  if (loc.hit)
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-fill px-4 py-4 shadow-[var(--shadow-pill)] dark:shadow-none">
        <span className="min-w-0 flex-1 text-sm">
          現在地は <b className="text-base">{loc.hit.name}</b> です
        </span>
        <button type="button" onClick={() => onPick(loc.hit!)} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none">
          このまちを選ぶ
        </button>
      </div>
    )
  return (
    <div role="status" className="flex items-start gap-2 text-sm leading-relaxed">
      <WarningCircleIcon className="mt-1 size-4 shrink-0 opacity-80" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{loc.error}。</span>
        {loc.denied ? 'アドレスバーの鍵のアイコンから位置情報を許可するか、まちの名前で探してください。' : 'まちの名前でも探せます。'}
        <button type="button" onClick={onRetry} className="ml-2 underline underline-offset-2 opacity-90 hover:opacity-100">
          もう一度
        </button>
      </p>
      <button type="button" onClick={onClose} aria-label="閉じる" className="-m-1 shrink-0 p-1 opacity-70 hover:opacity-100">
        <XIcon className="size-4" />
      </button>
    </div>
  )
}
