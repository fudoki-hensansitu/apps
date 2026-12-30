import * as React from 'react'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { TownPalette } from '../nav/town-palette'

export function OtherTowns({ className }: { className?: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full items-center gap-3 rounded-lg border border-input bg-background px-4 text-left text-sm text-muted-foreground transition-colors hover:bg-card"
      >
        <MagnifyingGlassIcon className="size-5 shrink-0" aria-hidden="true" />
        他のまちを探す
      </button>
      <TownPalette open={open} onOpenChange={setOpen} />
    </div>
  )
}
