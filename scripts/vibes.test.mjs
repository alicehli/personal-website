import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dealBooks, isWrappable, needsWords, vibeProblems, words } from '../js/vibes.js'

const MOSCOW = {
  id: '34066798',
  title: 'A Gentleman in Moscow',
  author: 'Amor Towles',
  rating: 5,
  cover: '/moscow.jpg',
  category: 'fiction',
  vibes: ['house arrest', 'old-world charm', 'found family'],
}
const problemsWith = (changes) => vibeProblems({ ...MOSCOW, ...changes })
const withVibe = (vibe) => problemsWith({ vibes: [vibe, 'old-world charm', 'found family'] })

test('splits text into plain words, without accents, punctuation or a plural s', () => {
  assert.deepEqual(words("Moscow's old-world Éluard trees"), ['moscow', 's', 'old', 'world', 'eluard', 'tree'])
})

test('accepts three vibes that keep the secret', () => {
  assert.deepEqual(vibeProblems(MOSCOW), [])
})

test('names each problem', () => {
  const opening = '34066798 A Gentleman in Moscow: '
  assert.deepEqual(problemsWith({ vibes: undefined }), [`${opening}no vibes`])
  assert.deepEqual(problemsWith({ vibes: ['house arrest'] }), [`${opening}has 1 vibes, needs 3`])
  assert.deepEqual(withVibe(' '), [`${opening}vibe 1 is empty`])
  assert.deepEqual(withVibe('nineteen characters'), [`${opening}"nineteen characters" is longer than 18 characters`])
  assert.deepEqual(problemsWith({ category: undefined }), [`${opening}no category`])
  assert.deepEqual(problemsWith({ category: 'poetry' }), [`${opening}unknown category "poetry"`])
  assert.deepEqual(problemsWith({ cover: '' }), [`${opening}no cover`])
  assert.deepEqual(withVibe('Moscow winters'), [`${opening}"Moscow winters" gives away the title or author (moscow)`])
})

test('catches giveaways in possessives, short names and three-letter title words', () => {
  assert.match(withVibe("moscow's winters")[0], /\(moscow\)/)
  assert.match(problemsWith({ author: 'Min Jin Lee', vibes: ['lee side', 'exile', 'Osaka'] })[0], /\(lee\)/)
  assert.match(problemsWith({ title: 'Chip War', vibes: ['cold war', 'Taiwan', 'silicon'] })[0], /\(war\)/)
  assert.deepEqual(problemsWith({ title: 'The Remains of the Day', vibes: ['the long day', 'duty', 'regret'] }), [])
})

test('wraps only favourites with good vibes, and lists favourites missing something', () => {
  const unwritten = { ...MOSCOW, id: '1', vibes: undefined }
  const threeStars = { ...MOSCOW, id: '2', rating: 3, vibes: undefined }
  assert.deepEqual([MOSCOW, unwritten, threeStars].filter(isWrappable), [MOSCOW])
  const unsorted = { ...MOSCOW, id: '3', category: undefined }
  assert.deepEqual(needsWords([MOSCOW, unwritten, threeStars, unsorted]), [unwritten, unsorted])
})

const POOL = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }))
const ids = (books) => books.map((book) => book.id).sort()

test('lays out every book before a passed-over one comes back', () => {
  for (let run = 0; run < 50; run++) {
    const first = dealBooks(POOL, { seen: [], opened: [] }, 2)
    const second = dealBooks(POOL, first, 2)
    const third = dealBooks(POOL, second, 2)
    assert.deepEqual(ids([...first.books, ...second.books, ...third.books]), ['a', 'b', 'c', 'd', 'e'])
    const again = dealBooks(POOL, third, 2)
    assert.equal(again.books.length, 2)
    assert.ok(!again.books.includes(third.books[0]))
  }
})

test('leaves opened books out until all are opened', () => {
  assert.deepEqual(ids(dealBooks(POOL, { seen: ['a', 'b', 'c', 'd', 'e'], opened: ['a', 'b'] }, 4).books), ['c', 'd', 'e'])
  const over = dealBooks(POOL, { seen: ['a', 'b', 'c', 'd', 'e', 'z'], opened: ['a', 'b', 'c', 'd', 'e', 'z'] }, 5)
  assert.deepEqual(ids(over.books), ['a', 'b', 'c', 'd', 'e'])
  assert.deepEqual(over.opened, ['z'])
})

test('every four- and five-star book in data/books.json has a category and three good vibes', () => {
  const books = JSON.parse(readFileSync(new URL('../data/books.json', import.meta.url), 'utf8'))
  assert.deepEqual(books.filter((book) => book.rating >= 4).flatMap(vibeProblems), [])
})
