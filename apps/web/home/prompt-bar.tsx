import { CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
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

const Step = ({ n, note, children }: { n: number; note?: React.ReactNode; children: React.ReactNode }) => (
  <li>
    <div className="flex items-center gap-3 lg:min-h-12">
      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-(--town-sky) text-sm font-semibold text-(--town-paper)">{n}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
    {note && <p className="mt-1 pl-9 text-sm whitespace-nowrap md:text-base lg:-mt-1">{note}</p>}
  </li>
)

export function PromptBar() {
  const [copied, copy] = useCopy(PROMPT)
  return (
    <div className="w-full rounded-lg bg-(--town-paper) p-5 text-(--town-ink) md:w-fit md:px-6">
      <p className="town-sum font-semibold">いつもの AI で風土記を使う</p>
      <ol className="mt-4 flex flex-col gap-4 lg:flex-row lg:gap-8">
        <Step n={1}>
          <button type="button" onClick={copy} className="relative inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-(--town-gold) px-5 town-read font-semibold whitespace-nowrap transition-transform duration-150 outline-none focus-visible:ring-4 focus-visible:ring-ring active:scale-95">
            <CopyMark copied={copied} className="size-6" />設定用の文をコピー
          </button>
        </Step>
        <Step n={2} note={<AiNames />}>
          <p className="town-read font-semibold whitespace-nowrap">AI に貼る</p>
        </Step>
        <Step n={3} note="終われば、まちのことを聞ける">
          <p className="town-read font-semibold whitespace-nowrap">AI の案内で設定する</p>
        </Step>
      </ol>
    </div>
  )
}
