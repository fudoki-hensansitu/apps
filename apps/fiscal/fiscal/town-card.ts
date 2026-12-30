import type { MapEntry } from '../jurisdiction/index-table'
import type { Screen } from '../jurisdiction/types'

export type TownBudget = { label: string; yen: number; perHead: number | null; kan: { name: string; yen: number }[] }
export type TownCard = MapEntry & { budget: TownBudget | null; doors: { screen: Screen; href: string }[] }
