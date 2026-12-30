import type { Plugin } from 'vite'
import { z } from 'zod'

const SOURCE = 'https://fudoki.dev/data/coverage.json'
const MODULE = 'virtual:coverage'
const RETRY_MS = [5_000, 20_000]

const Coverage = z.strictObject({
  towns: z.array(z.object({ code: z.string().regex(/^\d{6}$/), name: z.string().min(1), prefecture: z.string().min(1), path: z.string().startsWith('/'), initialYears: z.array(z.int()), settlementYears: z.array(z.int()) })).min(1),
  documents: z.int().positive(),
})
export type Coverage = z.infer<typeof Coverage>

async function readCoverage(): Promise<Coverage> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${SOURCE}?at=${Date.now()}`, { signal: AbortSignal.timeout(30_000) })
      if (!res.ok) throw new Error(`${res.status}`)
      return Coverage.parse(await res.json())
    } catch (e) {
      const wait = RETRY_MS[attempt]
      if (wait === undefined) throw new Error(`収録の数を ${SOURCE} から読めないので、build を止める`, { cause: e })
      await new Promise((resolve) => setTimeout(resolve, wait))
    }
  }
}

export function coverage(): Plugin {
  return {
    name: 'fudoki:coverage',
    resolveId: (id) => (id === MODULE ? `\0${MODULE}` : undefined),
    async load(id) {
      if (id !== `\0${MODULE}`) return
      return `export default ${JSON.stringify(await readCoverage())}`
    },
  }
}
