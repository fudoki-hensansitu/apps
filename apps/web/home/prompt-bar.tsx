import { CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { AiNames } from './ai-names'

export const PROMPT = `風土記（自治体の予算・決算・事業評価・議会の記録）を、あなたから使えるようにしてください。専門用語は使わずにお願いします。

接続先: https://api.fudoki.dev/mcp （リモート MCP・HTTP、名前は fudoki、読み取りだけ。ログインの画面が出たら、私が進めます）
手順: ChatGPT は https://docs.fudoki.dev/chatgpt 、Claude は https://docs.fudoki.dev/claude 、ほかは https://docs.fudoki.dev/mcp

1. 自分でコネクターを作れる、またはコマンドや設定ファイルを扱えるなら、いつでも使えるように自分で追加し、自治体の一覧を取れるか確かめてください。
2. どちらもできないなら、パソコンの画面で押す場所を1つずつ案内し、私の返事を待ってください。
3. 最後に、新しい会話で使える質問の例を3つ渡してください。風土記を呼べるまでは、つながったと言わないでください。`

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

export const WorksWith = ({ className }: { className?: string }) => (
  <p className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:text-base', className)}>使える AI<AiNames /></p>
)

export function PromptBar() {
  const [copied, copy] = useCopy(PROMPT)
  return (
    <div className="w-full max-w-3xl">
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-4">
        <p className="text-base font-semibold break-keep">いつもの AI に<wbr />貼ると、<wbr />風土記への<wbr />繋ぎ方を<wbr />案内します。</p>
        <WorksWith className="shrink-0 text-(--town-soft)" />
      </div>
      <button type="button" onClick={copy} className="group flex w-full cursor-pointer flex-col gap-4 rounded-lg bg-(--town-paper) p-4 text-left text-(--town-ink) outline-none focus-visible:ring-4 focus-visible:ring-(--town-gold) md:flex-row md:items-center md:gap-6 md:p-5 md:pl-6">
        <span className="line-clamp-1 min-w-0 flex-1 md:line-clamp-2 text-base leading-[1.7]">{PROMPT}</span>
        <span className="relative inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-lg bg-(--town-gold) px-6 town-read font-semibold whitespace-nowrap transition-transform duration-150 group-active:scale-95">
          <CopyMark copied={copied} className="size-6" />この文をコピー
        </span>
      </button>
    </div>
  )
}
