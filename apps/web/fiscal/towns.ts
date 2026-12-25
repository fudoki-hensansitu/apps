import * as React from 'react'
import type { MapEntry } from '../jurisdiction/index-table'

export type TownPage<T extends MapEntry = MapEntry> = { entries: T[]; next: string | null }

const searchTowns = <T extends MapEntry>(q: string, params: string, cursor: string | null, signal?: AbortSignal): Promise<TownPage<T> | null> =>
  fetch(`/api/jurisdictions?${new URLSearchParams({ name: q, ...Object.fromEntries(new URLSearchParams(params)), ...(cursor ? { cursor } : {}) })}`, { signal })
    .then((r) => (r.ok ? (r.json() as Promise<TownPage<T>>) : null))
    .then((p) => (p && Array.isArray(p.entries) ? p : null))
    .catch(() => null)

const TYPING_MS = 150

export function useTownSearch<T extends MapEntry = MapEntry>(open: boolean, q: string, params = '') {
  const [page, setPage] = React.useState<(TownPage<T> & { q: string }) | null | undefined>(undefined)
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)
  const loading = React.useRef<AbortController | null>(null)
  const [tries, bump] = React.useReducer((n: number) => n + 1, 0)
  React.useEffect(() => {
    loading.current?.abort()
    loading.current = null
    if (!open) return
    const controller = new AbortController()
    const timer = setTimeout(() => void searchTowns<T>(q, params, null, controller.signal).then((p) => !controller.signal.aborted && setPage(p && { ...p, q })), q ? TYPING_MS : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
      loading.current?.abort()
      loading.current = null
    }
  }, [open, q, params, attempt])
  const next = page?.next ?? null
  const more = () => {
    if (loading.current || !page || next === null) return
    const word = page.q
    const controller = new AbortController()
    loading.current = controller
    void searchTowns<T>(word, params, next, controller.signal).then((p) => {
      if (controller.signal.aborted) return
      if (p) setPage((cur) => (cur && cur.q === word && cur.next === next ? { q: word, entries: [...cur.entries, ...p.entries], next: p.next } : cur))
      setTimeout(() => {
        if (loading.current === controller) loading.current = null
        bump()
      }, p ? 0 : 3000)
    })
  }
  const entries = page === undefined || (page && page.entries.length === 0 && next !== null) ? undefined : (page?.entries ?? null)
  return { entries, entriesQuery: page?.q, hasMore: next !== null, more, moreKey: `${page?.entries.length ?? 0}:${tries}`, retry }
}

export const townOf = (code: string): Promise<MapEntry | undefined | null> =>
  fetch(`/api/jurisdictions?${new URLSearchParams({ code })}`)
    .then((r) => (r.ok ? (r.json() as Promise<MapEntry[]>).then((x) => x[0]) : null))
    .catch(() => null)
