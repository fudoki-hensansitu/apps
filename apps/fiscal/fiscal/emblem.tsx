import * as React from 'react'
import { cn } from '@/lib/utils'

const emblem = (code: string) => `/jurisdictions/${code}/emblem.svg`

export function Emblem({ code, name, className = 'size-10' }: { code: string; name: string; className?: string }) {
  const [failed, setFailed] = React.useState(false)
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-lg border bg-emblem p-2', className)}>
      {failed ? <span className="text-sm text-foreground">{name[0]}</span> : <img src={emblem(code)} alt="" loading="lazy" className="size-full min-h-0 min-w-0 object-contain" onError={() => setFailed(true)} />}
    </span>
  )
}
