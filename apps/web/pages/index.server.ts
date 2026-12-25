import { defineHandler, defineHead } from 'void'
import type { LandingProps } from '../home/landing'
import { loadCoverage } from '../server/jurisdiction'
import { INTRO } from '../nav/links'
import type { Env } from '../server/env'

export type Props = LandingProps

const CANONICAL = 'https://fudoki.dev/'
const OG_IMAGE = 'https://fudoki.dev/og-home.png'
const ORGANIZATION = { '@context': 'https://schema.org', '@type': 'Organization', name: '風土記（fudoki）', url: CANONICAL, logo: 'https://fudoki.dev/icon.png', sameAs: ['https://github.com/fudoki-hensansitu', 'https://docs.fudoki.dev/'] }
const TITLE = '風土記 — 自治体のデータを AI に繋ぐ'

export const loader = defineHandler<Props>(async (c) => {
  c.header('Cache-Control', 'public, max-age=300')
  return loadCoverage(c.env as unknown as Env).catch(() => {
    c.header('Cache-Control', 'no-store')
    return { towns: [], documents: null }
  })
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
