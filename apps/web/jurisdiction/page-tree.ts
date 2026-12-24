import { computeAccessibleName, getRole, isDisabled } from 'dom-accessibility-api'
import { MAX_PAGE_TREE } from '../chat/history'

const SKIP = 'script, style, noscript, template, [aria-hidden="true"], [hidden], [inert]'
const LEAF = new Set(['button', 'link', 'heading', 'img', 'tab', 'menuitem', 'menuitemradio', 'checkbox', 'radio', 'switch', 'option', 'combobox', 'textbox', 'searchbox'])
const STATES = ['aria-expanded', 'aria-pressed', 'aria-selected', 'aria-checked', 'aria-current', 'aria-sort']
const GAP = '…（長いため省略）'

type Line = { depth: number; text: string; seen: boolean; plain?: boolean }

const clean = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()
const inView = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth

function textRect(node: Node) {
  const range = document.createRange()
  range.selectNodeContents(node)
  return range.getBoundingClientRect()
}

const stateOf = (el: Element) => [
  ...STATES.flatMap((name) => {
    const value = el.getAttribute(name)
    return value === null ? [] : [`${name.slice(5)}=${value}`]
  }),
  ...(isDisabled(el) ? ['disabled'] : []),
]

function hrefOf(el: Element) {
  if (!(el instanceof HTMLAnchorElement)) return ''
  return ` → ${el.origin === location.origin ? el.pathname + el.search : el.href}`
}

function visit(node: Node, depth: number, exclude: (Node | null)[]): Line[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = clean(node.textContent)
    return text ? [{ depth, text, seen: inView(textRect(node)), plain: true }] : []
  }
  if (!(node instanceof Element) || exclude.includes(node) || node.matches(SKIP) || node.checkVisibility?.({ visibilityProperty: true }) === false) return []
  const role = getRole(node)
  if (role && LEAF.has(role)) {
    const state = stateOf(node)
    return [{ depth, text: `${role} "${clean(computeAccessibleName(node))}"${state.length ? ` [${state.join(' ')}]` : ''}${hrefOf(node)}`, seen: inView(node.getBoundingClientRect()) }]
  }
  const name = role ? clean(node.getAttribute('aria-label') ?? (node.hasAttribute('aria-labelledby') ? computeAccessibleName(node) : '')) : ''
  const cell = role === 'cell' || role === 'columnheader' || role === 'rowheader'
  const children = [...node.childNodes].flatMap((child) => visit(child, name ? depth + 1 : depth, exclude))
  const seen = children.some((c) => c.seen)
  if (cell || role === 'row') {
    const state = stateOf(node)
    const text = children.map((c) => c.text).join(cell ? ' ' : ' | ')
    return text ? [{ depth, text: `${cell ? '' : 'row: '}${text}${state.length ? ` [${state.join(' ')}]` : ''}`, seen }] : []
  }
  if (name) return [{ depth, text: `${role} "${name}"`, seen }, ...children]
  return children.reduce<Line[]>((out, line) => {
    const last = out.at(-1)
    if (last?.plain && line.plain && last.depth === line.depth && last.seen === line.seen) out[out.length - 1] = { ...last, text: `${last.text} ${line.text}` }
    else out.push(line)
    return out
  }, [])
}

export function pageTree(root: Element, exclude: (Node | null)[] = [], max = MAX_PAGE_TREE): string {
  const lines = visit(root, 0, exclude).map((l) => ({ seen: l.seen, text: `${'  '.repeat(l.depth)}- ${l.text}${l.seen ? ' *' : ''}` }))
  let left = max
  const kept = new Set<number>()
  for (const seen of [true, false])
    for (const [i, line] of lines.entries()) {
      if (line.seen !== seen) continue
      const cost = line.text.length + GAP.length + 2
      if (cost > left) break
      left -= cost
      kept.add(i)
    }
  return lines.flatMap((line, i) => (kept.has(i) ? [line.text] : i === 0 || kept.has(i - 1) ? [GAP] : [])).join('\n')
}
