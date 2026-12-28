import { defineHandler, defineHead } from 'void'
import { hubProps, placeOf, toYear } from './_loader'
import { townHead } from '../../jurisdiction/html'
import type { HubProps } from '../../jurisdiction/hub/page'

export const loader = defineHandler<HubProps>((c) => {
  const place = placeOf(c)
  return place.year === undefined ? hubProps(c, place.path) : toYear(c, place)
})
export const head = defineHead<HubProps>((_c, props) => townHead(props.data))
