import { expect, test } from 'bun:test'
import { exactYen } from '../fiscal/units'

test('exactYen は1円まで落とさずに億・万で区切る', () => {
  expect([518_744_000, 2_738_196_405, 100_080_000, 9_999, 0, -350_485_000].map(exactYen)).toEqual(['5億1,874万4,000円', '27億3,819万6,405円', '1億8万円', '9,999円', '0円', '-3億5,048万5,000円'])
})
