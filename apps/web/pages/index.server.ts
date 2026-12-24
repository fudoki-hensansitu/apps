import { defineHandler, defineHead } from 'void'
import type { LandingProps } from '../home/landing'
import { countDocuments } from '../server/jurisdiction'
import { homeEntries } from '../server/jurisdiction-routes'
import { INTRO } from '../nav/links'
import type { Env } from '../server/env'

export type Props = LandingProps

const CANONICAL = 'https://fudoki.dev/'
const OG_IMAGE = 'https://fudoki.dev/og-home.png'
const ORGANIZATION = { '@context': 'https://schema.org', '@type': 'Organization', name: '風土記（fudoki）', url: CANONICAL, logo: 'https://fudoki.dev/icon.png', sameAs: ['https://github.com/fudoki-hensansitu', 'https://docs.fudoki.dev/'] }
const TITLE = '風土記 — 自治体のデータを AI に繋ぐ'

export const loader = defineHandler<Props>(async (c) => {
  c.header('Cache-Control', 'public, max-age=300')
  const env = c.env as unknown as Env
  const fail = <T,>(empty: T) => () => {
    c.header('Cache-Control', 'no-store')
    return empty
  }
  const [towns, documents] = await Promise.all([homeEntries(env).catch(fail([])), countDocuments(env).catch(fail(null))])
  return { towns: towns.map((t) => ({ code: t.code, name: t.name, prefecture: t.prefecture, path: t.path })), documents }
})

export const head = defineHead<Props>(() => ({
  title: TITLE,
  meta: [
    { name: 'description', content: INTRO },
    { property: 'og:title', content: TITLE },
    { property: 'og:description', content: INTRO },
    { property: 'og:url', content: CANONICAL },
    { property: 'og:image', content: OG_IMAGE },
  ],
  link: [{ rel: 'canonical', href: CANONICAL }],
  script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(ORGANIZATION) }],
}))
