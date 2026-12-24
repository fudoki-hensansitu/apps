import { expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Markdown } from '../chat/markdown'

const html = (text: string) => renderToStaticMarkup(createElement(Markdown, { text })).replaceAll(' class="font-semibold"', '')

test.each([
  ['一般会計で、**議会費は 4億6,975万4,739円(約4.7億円)**です。', '一般会計で、<strong>議会費は 4億6,975万4,739円(約4.7億円)</strong>です。'],
  ['科目では**「福祉保健費」→「児童福祉費」**の下', '科目では<strong>「福祉保健費」→「児童福祉費」</strong>の下'],
  ['**「事業」**と**「予算」**を見て', '<strong>「事業」</strong>と<strong>「予算」</strong>を見て'],
  ['**議会費**は9番目', '<strong>議会費</strong>は9番目'],
  ['**`a**b`（式）**の値', '<strong><code>a**b</code>（式）</strong>の値'],
])('太字は、印の内側が括弧でも、外側に文字が続いても効く: %s', (text, expected) => {
  expect(html(text).replace(/<code class="[^"]*">/, '<code>')).toContain(`<p>${expected}</p>`)
})

test.each(['2 ** 3 ** 4', '**途中まで届いた「', '\\*\\*印のまま\\*\\*です'])('太字でない ** は太字にしない: %s', (text) => {
  expect(html(text)).not.toContain('<strong>')
})
