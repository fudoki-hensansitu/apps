import { SCREEN_KEYS, SCREENS, screenPath } from '../jurisdiction/types'
import { FISCAL, PLATFORM } from '../nav/links'

const TOWN = '/tokyo/shinagawa'

export const siteGuide = (origin = '') =>
  [
    `自治体の頁の URL は ${origin}/<都道府県>/<自治体>/<年度>/<頁> で組み立てる（例 ${origin}${screenPath(TOWN, 'money', 2026)}）。都道府県と自治体は、自治体の一覧にある prefecture_slug と slug。都道府県の頁は <自治体> を省く。<頁> は次のどれか。`,
    ...SCREEN_KEYS.map((s) => `- ${SCREENS[s].slug}: ${SCREENS[s].label}。${SCREENS[s].sub}${SCREENS[s].yearly ? '' : `。年度は付けない（${origin}${screenPath(TOWN, s, '')}）`}`),
    `- ${SCREENS.projects.slug}/<事業の ID>: 事業1件。年度は付けない`,
    '',
    'そのほかの頁',
    `- ${origin}/<都道府県>/<自治体>: 自治体の入口`,
    `- ${origin}${FISCAL.path}: ${FISCAL.name}の入口。まちを選ぶ`,
    `- ${origin}/: 風土記のトップページ。AI への繋ぎ方と、API・MCP の紹介`,
    `- ${PLATFORM}: API キーの発行`,
  ].join('\n')
