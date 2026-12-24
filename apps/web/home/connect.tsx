import { ArrowUpRightIcon, PlusIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { DOCS } from '../nav/links'
import { CopyMark, PROMPT, useCopy } from './prompt-bar'
import { Creature } from './town'

const ADDRESS = 'https://api.fudoki.dev/mcp'

interface Way {
  name: string
  paste?: string
  reply?: string
  open: React.ReactNode
  add: React.ReactNode
  use: string
  docs: string
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-4">{children}<ArrowUpRightIcon aria-hidden="true" className="size-4" /></a>
)

const WAYS: Way[] = [
  {
    name: 'ChatGPT',
    open: <>パソコンのブラウザで、ChatGPT の<Out href="https://chatgpt.com/plugins">プラグイン</Out>を開く。</>,
    add: '「＋」から「カスタム MCP サーバーを追加」を選び、名前と URL を入れる。認証は「なし」。「理解したうえで続行」、「プラグインとして作成」の順に押す。',
    use: 'できたプラグインをインストールして、新しい会話で聞く。',
    docs: 'chatgpt',
  },
  {
    name: 'Claude',
    open: <>Claude の設定で、<Out href="https://claude.ai/customize/connectors">コネクタ</Out>を開く。</>,
    add: 'カスタムコネクタの追加を選び、URL を貼る。会派や職場の契約では、管理者が追加する。',
    use: 'いつもの会話で、そのまま聞く。',
    docs: 'claude',
  },
  {
    name: 'Muse',
    paste: '貼る。Muse が、風土記のコネクターを作る。',
    reply: '風土記のコネクターを作ります。',
    open: <><Out href="https://muse.ai/">Muse</Out> か、スマホの Muse のアプリで、新しい会話を開く。</>,
    add: '「この URL のカスタムコネクターを作って」と書き、URL を貼って送る。あとは Muse の案内どおりに進める。',
    use: 'できたら、そのまま会話で聞く。',
    docs: 'mcp',
  },
  {
    name: 'Claude Code・Codex',
    paste: '貼る。設定は、AI が自分で終える。',
    reply: '追加しました。自治体の一覧も取れました。',
    open: <>ターミナルを開く。</>,
    add: <><code className="font-mono text-sm break-all">claude mcp add --transport http --scope user fudoki {ADDRESS}</code>（Codex は <code className="font-mono text-sm break-all">codex mcp add fudoki --url {ADDRESS}</code>）を実行する。</>,
    use: '新しい会話を始めて、聞く。',
    docs: 'claude-code',
  },
  {
    name: 'そのほか',
    open: <>お使いの AI の設定で、「コネクタ」「連携」「MCP」と書かれた所を開く。</>,
    add: '自分で追加する欄があれば、URL を貼る。認証は「なし」。欄が無い AI では、まだ使えません。',
    use: '有効にして、会話で聞く。',
    docs: 'mcp',
  },
]


function Copy({ text, label }: { text: string; label: string }) {
  const [copied, copy] = useCopy(text)
  return (
    <button type="button" onClick={copy} className="relative inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-(--town-gold) px-5 text-base font-semibold text-(--town-ink) outline-none transition-transform duration-150 focus-visible:ring-4 focus-visible:ring-ring active:scale-95">
      <CopyMark copied={copied} className="size-5" />{label}
    </button>
  )
}

const Prompt = () => (
  <div className="flex flex-col gap-4 rounded-lg bg-background p-4">
    <p className="line-clamp-3 text-base leading-[1.7]">{PROMPT}</p>
    <Copy text={PROMPT} label="プロンプトをコピー" />
  </div>
)

const Talk = ({ ask, answer, note }: { ask: string; answer: string; note?: string }) => (
  <div aria-hidden="true" className="space-y-4 rounded-lg bg-background p-4">
    <p className="ml-auto w-fit rounded-2xl bg-primary px-4 py-3 text-base text-primary-foreground">{ask}</p>
    <div className="flex items-end gap-3">
      <Creature className="town-day w-12 shrink-0" />
      <p className="text-base">{answer}{note ? <span className="block text-sm text-muted-foreground">{note}</span> : null}</p>
    </div>
  </div>
)

export function Connect() {
  const [at, setAt] = useState(0)
  const way = WAYS[at]!
  const steps = [
    ['プロンプトをコピーする。', <Prompt key="p" />],
    [way.paste ?? '貼る。押す場所を、AI が1つずつ案内する。', <Talk key="t" ask="風土記を、あなたから使えるように…" answer={way.reply ?? '設定の画面を開いてください。何が見えますか？'} />],
    ['新しい会話で、まちのことを聞く。', <Talk key="a" ask="品川区の事業評価で、廃止とされた事業は？" answer="5つあります。" note="出典 事務事業評価シート 76頁 ほか" />],
  ] as const
  return (
    <section id="connect" className="scroll-mt-14 bg-accent">
      <div className="mx-auto w-full max-w-[1360px] px-6 py-20 md:px-10 md:py-28">
        <h2 className="town-head font-semibold">貼るだけで、<br />AI が進める。</h2>
        <div role="group" aria-label="お使いの AI" className="mt-10 flex flex-wrap gap-2 md:mt-14">
          {WAYS.map((w, i) => (
            <button key={w.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={cn('h-12 cursor-pointer rounded-full px-5 town-read font-semibold outline-none focus-visible:ring-4 focus-visible:ring-(--town-gold) md:h-14 md:px-8', i === at ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground hover:text-primary')}>{w.name}</button>
          ))}
        </div>
        <ol className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-3 md:grid-rows-[auto_auto_auto] md:gap-x-10 md:gap-y-5">
          {steps.map(([words, picture], i) => (
            <li key={i} className="flex flex-col gap-5 md:row-span-3 md:grid md:grid-rows-subgrid">
              <span aria-hidden="true" className="town-figure font-semibold text-primary tabular-nums">{i + 1}</span>
              <p className="town-read leading-[1.8] font-semibold">{words}</p>
              {picture}
            </li>
          ))}
        </ol>
        <details className="group mt-10 border-y border-foreground">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 town-read font-semibold outline-none focus-visible:ring-4 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            {way.name} に手動で追加する
            <PlusIcon aria-hidden="true" className="size-6 shrink-0 text-primary transition-transform duration-200 group-open:rotate-45" />
          </summary>
          <ol className="max-w-3xl list-decimal space-y-3 pb-6 pl-6 text-base leading-[1.8]">
            <li>{way.open}</li><li>{way.add}</li><li>{way.use}</li>
          </ol>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-8">
            <Copy text={ADDRESS} label="URL をコピー" />
            <a href={`${DOCS}/${way.docs}`} className="inline-flex min-h-11 items-center text-base underline underline-offset-4">くわしい手順</a>
          </div>
        </details>
        <a href="mailto:support@fudoki.dev" className="mt-6 inline-flex min-h-11 items-center text-base underline underline-offset-4">繋がらないときは、無料で手伝います</a>
      </div>
    </section>
  )
}
