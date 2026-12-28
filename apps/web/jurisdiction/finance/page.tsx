import { useDock } from '../dock'
import { SCREENS, type LocalFinance, type PageData } from '../types'
import { FinanceSections } from '../app/finance'
import { TownFrame } from '../app/town'

export type FinanceProps = { data: PageData; year: number; finance: LocalFinance[]; sitekey: string }

export function FinanceScreen({ data, year, finance, sitekey }: FinanceProps) {
  useDock({ name: data.name, code: data.code, sitekey, year, section: SCREENS.finance.label, askLabel: `${SCREENS.finance.label}について質問` })
  return (
    <TownFrame data={data} title={SCREENS.finance.label}>
      <div className="flex flex-col gap-8 pt-6">
        <FinanceSections finance={finance} year={year} population={data.population} prefecture={data.code.slice(2, 5) === '000'} />
      </div>
    </TownFrame>
  )
}
