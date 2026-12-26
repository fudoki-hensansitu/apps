import * as React from 'react'
import { ArrowSquareOutIcon, LinkBreakIcon } from '@phosphor-icons/react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { Source } from './types'

const goneText = (gone: string) => {
  const [y, m, d] = gone.split('-').map(Number)
  return `公式サイトでの公開は終了（${y}年${m}月${d}日に確認）`
}

export function SourceIcon({ src, className }: { src: Source; className?: string }) {
  const Icon = src.gone ? LinkBreakIcon : ArrowSquareOutIcon
  return <Icon aria-hidden="true" className={className} />
}

export function SourceLink({ src, label, className, onClick, children }: {
  src: Source
  label: string
  className?: string
  onClick?: React.MouseEventHandler<HTMLAnchorElement>
  children: React.ReactNode
}) {
  const props = { href: src.href, target: '_blank', rel: 'noopener noreferrer', onClick, className }
  if (!src.gone) return <a {...props} aria-label={label}>{children}</a>
  return (
    <Tooltip>
      <TooltipTrigger delay={100} render={<a {...props} aria-label={`${label}（${goneText(src.gone)}）`} />}>{children}</TooltipTrigger>
      <TooltipContent>{goneText(src.gone)}</TooltipContent>
    </Tooltip>
  )
}
