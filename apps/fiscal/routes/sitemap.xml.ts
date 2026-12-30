import { defineHandler } from 'void'
import coverage from 'virtual:coverage'
import { sitemapXml } from '../jurisdiction/html'
import { appYears } from '../server/app-data'

const XML = sitemapXml(coverage.towns.map((town) => ({ ...town, years: appYears(town).map((y) => y.year) })))

export const GET = defineHandler(() => new Response(XML, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' } }))
