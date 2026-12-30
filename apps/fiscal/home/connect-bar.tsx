import { useState } from 'react'
import { cn } from '@/lib/utils'
import { DOCS } from '../nav/links'
import { CopyMark, useCopy } from './prompt-bar'

const URL = 'https://api.fudoki.dev/mcp'

const WAYS = [
  { name: 'Claude Code', copy: `claude mcp add --transport http --scope user fudoki ${URL}`, hint: 'ターミナルに貼る', docs: 'claude-code' },
  { name: 'Codex', copy: `codex mcp add fudoki --url ${URL}`, hint: 'ターミナルに貼る', docs: 'codex' },
  { name: 'Cursor', copy: `"fudoki": { "url": "${URL}" }`, hint: 'mcp.json の mcpServers に足す', docs: 'cursor' },
  { name: 'MCP の URL', copy: URL, hint: 'リモート MCP（HTTP）', docs: 'mcp' },
] as const

const BAR = 'group flex h-16 w-full cursor-pointer items-center gap-3 rounded-lg bg-(--town-paper) pr-2 pl-4 sm:gap-4 sm:pl-5 text-left text-(--town-ink) outline-none focus-visible:ring-4 focus-visible:ring-(--town-gold)'
const PUSH = 'relative inline-flex h-12 shrink-0 items-center gap-2 rounded-lg bg-(--town-gold) px-4 text-base font-semibold sm:px-5 text-(--town-ink) transition-transform duration-150 group-active:scale-95'

function CopyBar({ text }: { text: string }) {
  const [copied, copy] = useCopy(text)
  return (
    <button type="button" className={BAR} onClick={copy}>
      <code className="min-w-0 flex-1 truncate font-mono text-xs min-[380px]:text-sm sm:text-base">{text}</code>
      <span className={PUSH}><CopyMark copied={copied} className="size-5" />コピー</span>
    </button>
  )
}

export function ConnectBar() {
  const [at, setAt] = useState(0)
  const way = WAYS[at]!
  return (
    <div className="w-full max-w-2xl">
      <div role="group" aria-label="お使いの開発ツール" className="-mx-1 mb-1 sm:-mx-3 flex flex-wrap">
        {WAYS.map((w, i) => (
          <button
            key={w.name}
            type="button"
            aria-pressed={i === at}
            onClick={() => setAt(i)}
            className={cn('h-11 rounded-lg px-1 text-xs min-[380px]:text-sm whitespace-nowrap underline-offset-8 outline-none focus-visible:ring-2 focus-visible:ring-(--town-gold) sm:px-3 sm:text-base', i === at ? 'font-semibold text-(--town-on) underline decoration-(--town-gold) decoration-4' : 'text-(--town-soft) hover:text-(--town-on)')}
          >
            {w.name}
          </button>
        ))}
      </div>
      <CopyBar key={way.name} text={way.copy} />
      <p className="short-hide mt-3 flex flex-wrap gap-x-5 text-sm text-(--town-soft)">
        <span>{way.hint}</span>
        <a href={`${DOCS}/${way.docs}`} className="underline underline-offset-4 hover:text-(--town-on)">手順</a>
      </p>
    </div>
  )
}
