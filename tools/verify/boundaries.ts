import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'

const REPO = resolve(import.meta.dirname, '../..')
const SKIPPED = new Set(['node_modules', 'dist', 'public', '.void', '.wrangler', '.cloudflare'])

async function files(directory: string): Promise<string[]> {
  const items = await readdir(directory, { withFileTypes: true })
  const found = await Promise.all(
    items.map((item) => {
      const path = join(directory, item.name)
      if (item.isDirectory()) return SKIPPED.has(item.name) ? [] : files(path)
      return item.isFile() && /\.(?:ts|tsx|js|mjs)$/.test(item.name) ? [path] : []
    })
  )
  return found.flat()
}

for (const root of ['apps', 'packages'])
  for (const path of await files(join(REPO, root))) {
    const file = relative(REPO, path)
    const own = `${file.split('/').slice(0, 2).join('/')}/`
    const body = await readFile(path, 'utf8')
    for (const match of body.matchAll(/(?:from\s*|import\s*\(?\s*|require\s*\()\s*['"]([^'"]+)['"]/g)) {
      const name = match[1]!
      if (name.startsWith('.') && !relative(REPO, resolve(dirname(path), name)).startsWith(own))
        throw new Error(`自分の package の外を相対 path で import している: ${file} → ${name}`)
      if (/^@fudoki\/(?:web|samples)(?:\/|$)/.test(name)) throw new Error(`app を import している: ${file} → ${name}`)
    }
  }

const CLOUDFLARE_KEYS = new Set(['name', 'routes', 'workers_dev', 'observability', 'cache', 'd1_databases', 'ai', 'services', 'ratelimits', 'analytics_engine_datasets'])
const WORKER_KEYS = new Set(['compatibility_date', 'vars'])
const { default: web } = (await import(join(REPO, 'apps/web/void.config.ts'))) as {
  default: { cloudflare?: Record<string, unknown>; worker?: Record<string, unknown> }
}
for (const key of Object.keys(web.cloudflare ?? {}))
  if (!CLOUDFLARE_KEYS.has(key)) throw new Error(`web に風土記の記録の binding を足さない: cloudflare.${key}`)
for (const d1 of (web.cloudflare?.d1_databases as { binding?: string; database_name?: string }[] | undefined) ?? [])
  if (d1.binding !== 'DB' || !['fudoki-web', 'fudoki-web-preview'].includes(d1.database_name ?? ''))
    throw new Error(`web に風土記の記録の binding を足さない: cloudflare.d1_databases.${d1.binding}`)
for (const key of Object.keys(web.worker ?? {}))
  if (!WORKER_KEYS.has(key)) throw new Error(`web に風土記の記録の binding を足さない: worker.${key}`)
