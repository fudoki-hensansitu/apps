import { ListBulletsIcon, PiggyBankIcon, ReceiptIcon, WalletIcon, type Icon } from '@phosphor-icons/react'
import type { Screen } from './types'

export const SCREEN_ICONS: Record<Screen, Icon> = { money: WalletIcon, settled: ReceiptIcon, projects: ListBulletsIcon, finance: PiggyBankIcon }
