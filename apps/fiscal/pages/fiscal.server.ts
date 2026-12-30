import { defineHandler, defineHead } from 'void'
import type { HomeProps } from '../fiscal/home'
import { isRecorded, jurisdictionKind } from '../jurisdiction/types'
import { catalog, prefecturesOf } from '../server/jurisdiction-routes'
import { townCards } from '../server/town-cards'
import type { Env } from '../server/env'
import { FISCAL } from '../nav/links'

export type Props = HomeProps

const CANONICAL = 'https://fudoki.dev/fiscal'

const TITLE = `${FISCAL.name} — ${FISCAL.tagline}｜風土記`

const FEATURED = 12

export const loader = defineHandler<Props>(async (c) => {
  c.header('Cache-Control', 'public, max-age=300')
  const env = c.env as unknown as Env
  const failed = () => (c.header('Cache-Control', 'no-store'), [])
  const towns = (await catalog(env).catch(failed)).filter(isRecorded)
  const largest = towns
    .filter((e) => jurisdictionKind(e.code, e.name) !== '都道府県')
    .sort((a, b) => (b.population?.people ?? 0) - (a.population?.people ?? 0))
    .slice(0, FEATURED)
  return { prefectures: prefecturesOf(towns), featured: await townCards(env, largest).catch(failed) }
})

export const head = defineHead<Props>(() => ({
  title: TITLE,
  meta: [
    { name: 'description', content: FISCAL.description },
    { property: 'og:title', content: TITLE },
    { property: 'og:description', content: FISCAL.description },
    { property: 'og:url', content: CANONICAL },
  ],
  link: [{ rel: 'canonical', href: CANONICAL }],
}))
