import { CaretDownIcon } from '@phosphor-icons/react'
import { Toggle, toggleVariants } from '@/components/ui/toggle'
import { cn } from '@/lib/utils'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type * as React from 'react'
import { reiwa } from './types'

const RECENT_YEARS = 3

const inPageClick = (e: React.MouseEvent, run: () => void) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  run()
}

export function YearPicker({ years, current, onChange, hrefOf }: { years: number[]; current: number; onChange: (y: number) => void; hrefOf?: (y: number) => string }) {
  const shown = years.length > RECENT_YEARS + 1 ? RECENT_YEARS : years.length
  const recent = years.slice(0, shown)
  const older = years.slice(shown)
  const olderPicked = older.includes(current)
  const pill = cn(toggleVariants({ variant: 'pill', size: 'pill' }))
  return (
    <div role="group" aria-label="年度" className="flex flex-wrap gap-1">
      {older.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger data-on={olderPicked || undefined} className={pill}>
            {olderPicked ? reiwa(current) : 'それより前'}
            <CaretDownIcon className="size-3.5" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-auto">
            <DropdownMenuRadioGroup value={olderPicked ? String(current) : ''} onValueChange={(v) => onChange(Number(v))}>
              {older.map((y) => (
                <DropdownMenuRadioItem key={y} value={String(y)} closeOnClick>{reiwa(y)}</DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {[...recent].reverse().map((y) =>
        hrefOf ? (
          <a key={y} href={hrefOf(y)} aria-current={y === current ? 'page' : undefined} onClick={(e) => inPageClick(e, () => onChange(y))} className={`no-underline ${pill}`}>
            {reiwa(y)}
          </a>
        ) : (
          <Toggle key={y} variant="pill" size="pill" pressed={y === current} onPressedChange={() => onChange(y)}>
            {reiwa(y)}
          </Toggle>
        ),
      )}
    </div>
  )
}
