import { CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'

const START = 'fudoki.dev/start.md'
const ASK = 'を読んで設定して'

export function useCopy(text: string) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2500)
    return () => clearTimeout(t)
  }, [copied])
  return [copied, () => void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false))] as const
}

export function CopyMark({ copied, className }: { copied: boolean; className?: string }) {
  const Icon = copied ? CheckIcon : CopyIcon
  return (
    <>
      <Icon aria-hidden="true" weight={copied ? 'bold' : 'regular'} className={className} />
      <span role="status" className="sr-only">{copied ? 'コピーしました' : ''}</span>
    </>
  )
}

export function PromptBar() {
  const [copied, copy] = useCopy(`https://${START} ${ASK}`)
  return (
    <div>
      <p className="town-faq font-semibold">この1行を、いつもの AI に渡す</p>
      <button type="button" onClick={copy} className="group mt-3 flex h-15 w-full cursor-pointer items-center gap-2 rounded-lg bg-(--town-deep) pr-2 pl-4 text-left outline-none focus-visible:ring-4 focus-visible:ring-(--town-gold) md:mt-4 md:h-20 md:w-fit md:gap-12 md:pr-4 md:pl-6">
        <span className="min-w-0 flex-1 truncate town-line"><span className="max-md:hidden">https://</span>{START} {ASK}</span>
        <span className="relative grid size-11 md:size-12 shrink-0 place-items-center rounded-lg bg-(--town-gold) text-(--town-ink) transition-transform duration-150 group-active:scale-95"><CopyMark copied={copied} className="size-6" /><span className="sr-only">コピー</span></span>
      </button>
    </div>
  )
}
