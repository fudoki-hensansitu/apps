import { useDock } from '../dock'
import { LATEST, SCREENS, type LocalFinance, type TownData } from '../types'
import { FinanceSections } from '../app/finance'
import { TownFrame } from '../app/town'

export type FinanceProps = { data: TownData; finance: LocalFinance[]; sitekey: string }

export function FinanceScreen({ data, finance, sitekey }: FinanceProps) {
  useDock({ name: data.name, code: data.code, sitekey, year: LATEST.initial, section: SCREENS.finance.label, askLabel: `${SCREENS.finance.label}について質問` })
  return (
    <TownFrame data={data} title={SCREENS.finance.label}>
      <div className="flex flex-col gap-8 pt-6">
        <FinanceSections finance={finance} year={LATEST.initial} population={data.population} prefecture={data.code.slice(2, 5) === '000'} />
      </div>
    </TownFrame>
  )
}
