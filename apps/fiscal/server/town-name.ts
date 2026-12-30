import type { CatalogEntry } from './jurisdiction'

const DIGRAPHS: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho', ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo', ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo', じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
}
const SINGLES: [string, string][] = [
  ['あいうえお', 'a i u e o'],
  ['かきくけこ', 'ka ki ku ke ko'],
  ['さしすせそ', 'sa shi su se so'],
  ['たちつてと', 'ta chi tsu te to'],
  ['なにぬねの', 'na ni nu ne no'],
  ['はひふへほ', 'ha hi fu he ho'],
  ['まみむめも', 'ma mi mu me mo'],
  ['やゆよ', 'ya yu yo'],
  ['らりるれろ', 'ra ri ru re ro'],
  ['わをん', 'wa o n'],
  ['がぎぐげご', 'ga gi gu ge go'],
  ['ざじずぜぞ', 'za ji zu ze zo'],
  ['だぢづでど', 'da ji zu de do'],
  ['ばびぶべぼ', 'ba bi bu be bo'],
  ['ぱぴぷぺぽ', 'pa pi pu pe po'],
]
const ROMAJI = new Map([...Object.entries(DIGRAPHS), ...SINGLES.flatMap(([kana, romaji]) => romaji.split(' ').map((r, i): [string, string] => [kana[i]!, r]))])

const fold = (romaji: string) => romaji.replace(/-/g, '').replace(/ou|oo/g, 'o').replace(/uu/g, 'u').replace(/m(?=[bmp])/g, 'n')

function romajiOf(kana: string): string {
  const m = /^(っ?)(.[ゃゅょ]?)(.*)$/.exec(kana)
  if (!m) return ''
  const [, double, syllable = '', rest = ''] = m
  const sound = ROMAJI.get(syllable) ?? ''
  return `${double ? (sound.startsWith('ch') ? 't' : (sound[0] ?? '')) : ''}${sound}${romajiOf(rest)}`
}

export function readingOf(text: string): string | null {
  const kana = text.toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
  if (/^[a-z-]+$/.test(kana)) return fold(kana)
  const typed = kana.replace(/[a-z]+$/, '')
  return /^[ぁ-んー]+$/.test(typed) ? fold(romajiOf(typed)) : null
}

const SUFFIX = /(?:ku|shi|machi|cho|mura|son|to|do|fu|ken)$/

function readAs(slug: string, reading: string): boolean {
  const own = fold(slug)
  return own.startsWith(reading) || reading.replace(SUFFIX, '') === own
}

function rankOf(e: CatalogEntry, q: string, reading: string | null): number | null {
  const [, prefecture = '', slug = prefecture] = e.path.split('/')
  if (e.name.startsWith(q) || (reading && readAs(slug, reading))) return 0
  if (e.name !== e.prefecture && (e.name.includes(q) || (reading && reading.length > 2 && fold(slug).includes(reading)) || (q.startsWith(e.prefecture) && e.name.startsWith(q.slice(e.prefecture.length))))) return 1
  return e.prefecture.startsWith(q) || (reading && reading.length > 1 && readAs(prefecture, reading)) ? 2 : null
}

export function searchTowns(entries: CatalogEntry[], text: string): CatalogEntry[] {
  const q = text.normalize('NFKC').replace(/\s/g, '')
  if (!q) return [...entries].sort((a, b) => a.code.localeCompare(b.code))
  const reading = readingOf(q)
  return entries
    .flatMap((e) => {
      const rank = rankOf(e, q, reading)
      return rank === null ? [] : [{ e, rank }]
    })
    .sort((a, b) => a.rank - b.rank || a.e.code.localeCompare(b.e.code))
    .map((x) => x.e)
}
