import * as React from 'react'
import type { TownCard } from './town-card'

const KEY = 'fudoki:recent-towns'
const KEPT = 2

function readCodes(): string[] {
  try {
    const codes: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(codes) ? codes.filter((c): c is string => typeof c === 'string' && /^\d{6}$/.test(c)).slice(0, KEPT) : []
  } catch {
    return []
  }
}

export function rememberTown(code: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([code, ...readCodes().filter((c) => c !== code)].slice(0, KEPT)))
  } catch {}
}

const readCards = (codes: string[]): Promise<TownCard[]> =>
  fetch(`/api/jurisdictions?${new URLSearchParams([['view', 'card'], ...codes.map((c) => ['code', c])])}`)
    .then((r) => (r.ok ? (r.json() as Promise<TownCard[]>) : []))
    .catch(() => [])

export function useRecentTowns(): { count: number; towns: TownCard[] | undefined } {
  const [count, setCount] = React.useState(0)
  const [towns, setTowns] = React.useState<TownCard[]>()
  React.useEffect(() => {
    const codes = readCodes()
    if (!codes.length) return
    setCount(codes.length)
    let live = true
    void readCards(codes).then((cards) => live && setTowns(cards))
    return () => void (live = false)
  }, [])
  return { count, towns }
}
