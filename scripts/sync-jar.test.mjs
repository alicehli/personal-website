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

test('reads both heading styles, drops vault-link sentences and indented bullets, keeps long slips word for word', () => {
  assert.deepEqual(parseSlips(NOTE), [
    { category: 'crafty', text: 'Knit a hat!' },
    { category: 'mobile-only', text: 'Duolingo!' },
    { category: 'home-stuff-organization', text: 'Fold the socks' },
    { category: 'home-stuff-organization', text: LONG },
  ])
})

test('drops a whole link whose title holds a full stop', () => {
  assert.equal(parseSlips('## Crafty\n- Draw it! See [[Dr. Seuss ideas]] now.')[0].text, 'Draw it!')
})

test('keeps the spacing of a slip with no link', () => {
  assert.equal(parseSlips('## Crafty\n- Two  spaces.  Kept?')[0].text, 'Two  spaces.  Kept?')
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
