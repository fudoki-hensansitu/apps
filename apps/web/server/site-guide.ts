import { DOC_SCREENS, PROJECT_ABOUT, SCREEN_KEYS, SCREENS, screenPath, type Screen } from '../jurisdiction/types'
import { FISCAL, HOME, PLATFORM } from '../nav/links'

const labels = (screens: Screen[]) => screens.map((s) => `「${SCREENS[s].label}」`).join('・')

export function siteGuide(origin = ''): string {
  const town = `${origin}/<都道府県>/<自治体>`
  return [
    `- ${HOME.name}の入口（${origin}${HOME.path}）: ${HOME.about}`,
    `- プラットフォーム（${PLATFORM}）: API キーを発行する。`,
    `- ${FISCAL.name}の入口（${origin}${FISCAL.path}）: ${FISCAL.about}まちを選ぶと、自治体の入口が開く。`,
    `- 自治体の入口（${town}。例 ${origin}/tokyo/shinagawa）: ${labels(SCREEN_KEYS)}のカードが並び、押すとそれぞれの頁が開く。`,
    ...SCREEN_KEYS.map((s) => `  - 「${SCREENS[s].label}」の頁（${screenPath(town, s, '<年度>')}）: ${SCREENS[s].sub}。${SCREENS[s].about}`),
    `  - 事業の詳細の頁（${town}/${SCREENS.projects.slug}/<事業の ID>）: 「${SCREENS.projects.label}」の頁で事業を選ぶと開く。${PROJECT_ABOUT}`,
    `- ${labels(DOC_SCREENS)}は、どちらの頁からも頁の上で切り替えられる。ほかの頁へは、自治体の入口に戻って進む。`,
    `- ${labels(SCREEN_KEYS.filter((s) => SCREENS[s].yearly))}の頁は、頁の上で年度を切り替えられる。`,
  ].join('\n')
}
