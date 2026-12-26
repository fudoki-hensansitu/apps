import { mock } from 'bun:test'
import { Hono } from 'hono'
import type { Env } from './env'

mock.module('virtual:coverage', () => ({
  default: {
    towns: [
      { code: '131148', name: '中野区', prefecture: '東京都', path: '/tokyo/nakano', initialYears: [2025], settlementYears: [2024] },
      { code: '131016', name: '千代田区', prefecture: '東京都', path: '/tokyo/chiyoda', initialYears: [2025], settlementYears: [] },
    ],
    documents: 3,
  },
}))

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'] as const
const dir = new URL('../routes/', import.meta.url).pathname

export async function routesApp() {
  const app = new Hono<{ Bindings: Env }>()
  for (const file of [...new Bun.Glob('**/*.ts').scanSync({ cwd: dir, dot: true })].sort()) {
    const path = `/${file.replace(/\.ts$/, '').replace(/\[([^\]]+)\]/g, ':$1')}`
    const mod = (await import(`${dir}${file}`)) as Partial<Record<(typeof METHODS)[number], Parameters<typeof app.on>[2]>>
    for (const m of METHODS) if (mod[m]) app.on(m, path, mod[m])
  }
  return app
}

let app: ReturnType<typeof routesApp> | undefined
export const fetchRoute = async (request: Request, env: Env) => (await (app ??= routesApp())).fetch(request, env)
