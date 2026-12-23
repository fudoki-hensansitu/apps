#!/usr/bin/env bun
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const base = process.argv[2] ?? 'https://fudoki.dev'
const root = join(import.meta.dir, '../../../..')
const pages = ['/', '/fiscal', '/tokyo/nakano', '/spending', '/compare']
const dirs = ['apps/web', 'apps/samples'].map((app) => join(root, app, '.cloudflare/output/v1/workers/default/assets'))

const stem = (name: string) => name.replace(/-[\w-]{8}(?=\.(js|css)$)/, '')
const normalize = (text: string) => text.replace(/-[\w-]{8}\.(js|css)/g, '-H.$1').replace(/return`[0-9a-f]{12}`/g, 'return`BUILD`')
const get = async (path: string) => {
  const res = await fetch(base + path, { signal: AbortSignal.timeout(20_000), redirect: 'manual' })
  if (res.status !== 200) throw new Error(`${path}: ${res.status}`)
  return res.text()
}

const built = new Map<string, Set<string>>()
for (const dir of dirs)
  for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(js|css)$/.test(file)) continue
    const key = stem(basename(file))
    built.set(key, (built.get(key) ?? new Set()).add(normalize(readFileSync(join(dir, file), 'utf8'))))
  }

const html = await Promise.all(pages.map(get))
const live = [...new Set(html.flatMap((text) => text.match(/\/(?:samples\/)?assets\/[\w./-]+\.(?:js|css)/g) ?? []))]
const differing = (
  await Promise.all(live.map(async (path) => (built.get(stem(basename(path)))?.has(normalize(await get(path))) ? [] : [path])))
).flat()

console.log(`${base}: ${live.length} 件中 ${live.length - differing.length} 件が手元の build と同じ`)
for (const path of differing) console.log(`違う: ${path}`)
if (live.length === 0 || differing.length > 0) process.exit(1)
