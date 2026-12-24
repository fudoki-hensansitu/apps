import { ArrowUpRightIcon, PlusIcon } from '@phosphor-icons/react'
import { DOCS } from '../nav/links'
import { CopyMark, OpenIn, PROMPT, useCopy } from './prompt-bar'
import { Creature } from './town'

const ADDRESS = 'https://api.fudoki.dev/mcp'

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-4">{children}<ArrowUpRightIcon aria-hidden="true" className="size-4" /></a>
)

const BY_HAND: { name: string; steps: React.ReactNode[]; docs: string }[] = [
  {
    name: 'ChatGPT',
    steps: [
      <>パソコンのブラウザで、ChatGPT の<Out href="https://chatgpt.com/plugins">プラグイン</Out>を開く。</>,
      '「＋」から「カスタム MCP サーバーを追加」を選び、名前と URL を入れる。認証は「なし」。「理解したうえで続行」、「プラグインとして作成」の順に押す。',
      'できたプラグインをインストールして、新しい会話で聞く。',
    ],
    docs: 'chatgpt',
  },
  {
    name: 'Claude',
    steps: [
      <>Claude の設定で、<Out href="https://claude.ai/customize/connectors">コネクタ</Out>を開く。</>,
      'カスタムコネクタの追加を選び、URL を貼る。会派や職場の契約では、管理者が追加する。',
      'いつもの会話で、そのまま聞く。',
    ],
    docs: 'claude',
  },
  {
    name: 'そのほか',
    steps: [
      <>お使いの AI の設定で、「コネクタ」「連携」「MCP」と書かれた所を開く。</>,
      '自分で追加する欄があれば、URL を貼る。認証は「なし」。欄が無い AI では、まだ使えません。',
      '有効にして、会話で聞く。',
    ],
    docs: 'mcp',
  },
]

const PUSH = 'relative inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-(--town-gold) px-5 text-base font-semibold text-(--town-ink) outline-none transition-transform duration-150 focus-visible:ring-4 focus-visible:ring-ring active:scale-95'

const Talk = ({ pose, ask, answer, note }: { pose: 'point' | 'cheer'; ask: string; answer: string; note?: string }) => (
  <div aria-hidden="true" className="grid content-start gap-4 rounded-lg bg-background p-4 lg:row-span-2 lg:grid-rows-subgrid">
    <p className="ml-auto grid w-fit items-center rounded-2xl bg-primary px-4 py-3 text-base text-primary-foreground">{ask}</p>
    <div className="flex items-start gap-4">
      <Creature pose={pose} className="town-day w-12 shrink-0" />
      <p className="text-base">{answer}{note ? <span className="block text-sm text-muted-foreground">{note}</span> : null}</p>
    </div>
  </div>
)

export function Connect() {
  const [copied, copy] = useCopy(PROMPT)
  const [copiedAddress, copyAddress] = useCopy(ADDRESS)
  const steps = [
    ['プロンプトをコピーする。', (
      <div className="flex flex-col gap-4 rounded-lg bg-background p-4 lg:row-span-2">
        <p className="line-clamp-3 text-base leading-[1.7]">{PROMPT}</p>
        <button type="button" onClick={copy} className={PUSH}><CopyMark copied={copied} className="size-5" />プロンプトをコピー</button>
        <OpenIn copy={copy} className="-my-1 [&>span]:w-full" />
      </div>
    )],
    [<>いつもの AI に貼る。<br />あとは AI が案内する。</>, <Talk pose="point" ask="風土記を、あなたから使えるようにしてください…" answer="設定の画面を開いてください。何が見えますか？" />],
    ['新しい会話で、まちのことを聞く。', <Talk pose="cheer" ask="品川区の事業評価で、廃止とされた事業は？" answer="5つあります。" note="出典 事務事業評価シート 76頁 ほか" />],
  ] as const
  return (
    <section id="connect" className="scroll-mt-14 bg-accent">
      <div className="mx-auto w-full max-w-[1360px] px-6 py-20 md:px-10 md:py-28">
        <h2 className="town-head font-semibold">貼るだけで、<br />AI が進める。</h2>
        <ol className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12 md:mt-14 lg:grid-cols-3 lg:grid-rows-[auto_auto_auto_1fr] lg:gap-x-10 lg:gap-y-5">
          {steps.map(([words, picture], i) => (
            <li key={i} className="flex flex-col gap-5 lg:row-span-4 lg:grid lg:grid-cols-[minmax(0,1fr)] lg:grid-rows-subgrid">
              <span aria-hidden="true" className="town-figure font-semibold text-primary tabular-nums">{i + 1}</span>
              <p className="town-read leading-[1.8] font-semibold">{words}</p>
              {picture}
            </li>
          ))}
        </ol>
        <details className="group mt-10 border-y border-foreground">
          <summary className="town-read flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold outline-none focus-visible:ring-4 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            うまくいかないときは、自分で追加する
            <PlusIcon aria-hidden="true" className="size-6 shrink-0 text-primary transition-transform duration-200 group-open:rotate-45" />
          </summary>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
            <button type="button" onClick={copyAddress} className={PUSH}><CopyMark copied={copiedAddress} className="size-5" />URL をコピー</button>
            <code className="font-mono text-sm break-all">{ADDRESS}</code>
          </div>
          <div className="grid gap-10 pt-8 pb-10 md:grid-cols-3">
            {BY_HAND.map(({ name, steps, docs }) => (
              <div key={name}>
                <h3 className="town-read font-semibold">{name}</h3>
                <ol className="mt-3 list-decimal space-y-3 pl-6 text-base leading-[1.8]">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
                <a href={`${DOCS}/${docs}`} className="mt-2 inline-flex min-h-11 items-center text-base underline underline-offset-4">{name === 'そのほか' ? 'くわしい手順' : `${name} のくわしい手順`}</a>
              </div>
            ))}
          </div>
        </details>
        <a href="mailto:support@fudoki.dev" className="mt-6 inline-flex min-h-11 items-center text-base underline underline-offset-4">繋がらないときは、無料で手伝います</a>
      </div>
    </section>
  )
}
