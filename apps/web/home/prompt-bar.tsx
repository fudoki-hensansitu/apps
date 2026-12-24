import { CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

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

export const PasteInto = ({ className }: { className?: string }) => (
  <p className={cn('text-sm', className)}>ChatGPT・Claude・Muse などに貼る</p>
)

export function PromptBar() {
  const [copied, copy] = useCopy(PROMPT)
  return (
    <div className="w-full max-w-3xl">
      <button type="button" onClick={copy} className="group flex w-full cursor-pointer flex-col gap-4 rounded-lg bg-(--town-paper) p-4 text-left text-(--town-ink) outline-none focus-visible:ring-4 focus-visible:ring-(--town-gold) md:flex-row md:items-center md:gap-6 md:p-4 md:pl-5">
        <span className="line-clamp-2 min-w-0 flex-1 text-base leading-[1.7]">{PROMPT}</span>
        <span className="relative inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-(--town-gold) px-6 text-base font-semibold whitespace-nowrap transition-transform duration-150 group-active:scale-95">
          <CopyMark copied={copied} className="size-5" />プロンプトをコピー
        </span>
      </button>
      <PasteInto className="mt-3 text-(--town-soft)" />
    </div>
  )
}
