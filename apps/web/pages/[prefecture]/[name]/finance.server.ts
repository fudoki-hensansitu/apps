import { defineHandler, defineHead } from 'void'
import { financeProps, townPlace } from '../_loader'
import { financeHead } from '../../../jurisdiction/html'
import type { FinanceProps } from '../../../jurisdiction/finance/page'

export const loader = defineHandler<FinanceProps>((c) => financeProps(c, townPlace(c)))
export const head = defineHead<FinanceProps>((_c, props) => financeHead(props.data))
