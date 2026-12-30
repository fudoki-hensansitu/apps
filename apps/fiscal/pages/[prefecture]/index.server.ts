import { defineHandler, defineHead } from 'void'
import { hubProps, townPlace } from './_loader'
import { townHead } from '../../jurisdiction/html'
import type { HubProps } from '../../jurisdiction/hub/page'

export const loader = defineHandler<HubProps>((c) => hubProps(c, townPlace(c)))
export const head = defineHead<HubProps>((_c, props) => townHead(props.data))
