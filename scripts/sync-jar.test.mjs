import assert from 'node:assert/strict'
import { test } from 'node:test'
import { categoryId, parseSlips } from './sync-jar.mjs'

const LONG = 'Sit by the window and think about the week, or the month, or the year (whichever one needs it), and why that was the case.'

const NOTE = `**Crafty**
* Knit a hat! See ideas here: [[Crafts/Hats]] & [[Yarn]]
* [[Only a link]]

### Mobile-only
* Duolingo!\u00a0

## Home stuff / organization
* Fold the socks
	* Sock inspo: https://example.com/socks
- ${LONG}
`

test('reads bold and # headings, and keeps the slips in order', () => {
  assert.deepEqual(parseSlips(NOTE), [
    { category: 'crafty', text: 'Knit a hat!' },
    { category: 'mobile-only', text: 'Duolingo!' },
    { category: 'home-stuff-organization', text: 'Fold the socks' },
    { category: 'home-stuff-organization', text: LONG },
  ])
})

test('drops a sentence with a vault link and keeps the text before it', () => {
  assert.equal(parseSlips(NOTE)[0].text, 'Knit a hat!')
})

test('skips an indented bullet', () => {
  assert.ok(!parseSlips(NOTE).some((slip) => slip.text.includes('Sock inspo')))
})

test('keeps a long slip word for word', () => {
  assert.equal(parseSlips(NOTE).at(-1).text, LONG)
})

test('refuses an unknown heading, naming it', () => {
  assert.throws(() => parseSlips('## Taxes\n- File them'), /Unknown heading "Taxes"/)
})

test('refuses a slip with no heading above it', () => {
  assert.throws(() => parseSlips('- Lost slip'), /before any heading/)
})

test('turns each run of non-letters in a heading into one dash', () => {
  assert.equal(categoryId('Arts & Culture'), 'arts-culture')
})
