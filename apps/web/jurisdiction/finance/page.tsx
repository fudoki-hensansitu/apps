import { useDock } from '../dock'
import { SCREENS, type LocalFinance, type Neighbor, type PageData } from '../types'
import { FinanceSections } from '../app/finance'
import { Elsewhere, TownFrame } from '../app/town'

export type FinanceProps = { data: PageData; year: number; finance: LocalFinance[]; neighbors: Neighbor[]; sitekey: string }

export function FinanceScreen({ data, year, finance, neighbors, sitekey }: FinanceProps) {
  useDock({ name: data.name, code: data.code, sitekey, year, section: SCREENS.finance.label, askLabel: `${SCREENS.finance.label}について質問` })
  return (
    <TownFrame data={data} title={SCREENS.finance.label}>
      <div className="pt-6">
        <div className="flex flex-col gap-8">
          <FinanceSections finance={finance} year={year} population={data.population} prefecture={data.code.slice(2, 5) === '000'} />
          <Elsewhere data={data} neighbors={neighbors} />
        </div>
      </div>
    </TownFrame>
  )
}
