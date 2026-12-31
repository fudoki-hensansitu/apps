import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { readCoverage, retried } from '../home/coverage-build'
import { SCREENS } from '../jurisdiction/types'

const ORIGIN = 'https://fudoki.dev'
const ASSETS = fileURLToPath(new URL('../.cloudflare/output/v1/workers/default/assets', import.meta.url))
const Projects = z.strictObject({ projects: z.array(z.string().min(1)) })

const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const xml = (root: 'urlset' | 'sitemapindex', item: 'url' | 'sitemap', locs: string[]) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((loc) => `<${item}><loc>${xmlEscape(loc)}</loc></${item}>`).join('')}</${root}>\n`

const readProjects = (code: string) => {
  const source = `${ORIGIN}/data/jurisdictions/${code}/sitemap-projects.json`
  return retried(`事業の ID（${source}）`, async () => {
    const res = await fetch(source, { signal: AbortSignal.timeout(30_000) })
    if (!res.ok) throw new Error(`${res.status}`)
    return Projects.parse(await res.json()).projects
  })
}

if (!existsSync(ASSETS)) throw new Error(`build の出力が無い: ${ASSETS}`)
const listed: string[] = []
for (const town of (await readCoverage()).towns) {
  const projects = await readProjects(town.code)
  if (projects.length === 0) continue
  const base = `${ORIGIN}${town.path}/${SCREENS.projects.slug}/`
  mkdirSync(`${ASSETS}/jurisdictions/${town.code}`, { recursive: true })
  writeFileSync(`${ASSETS}/jurisdictions/${town.code}/sitemap.xml`, xml('urlset', 'url', projects.map((id) => base + encodeURIComponent(id))))
  listed.push(town.code)
}
writeFileSync(`${ASSETS}/sitemap-projects.xml`, xml('sitemapindex', 'sitemap', listed.map((code) => `${ORIGIN}/jurisdictions/${code}/sitemap.xml`)))
console.log(`事業の sitemap を ${listed.length} 自治体の分、書いた`)
