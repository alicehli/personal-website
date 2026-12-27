import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isWrappable, needsVibes, nextDate, vibeProblems, words } from '../js/vibes.js'

const MOSCOW = {
  id: '34066798',
  title: 'A Gentleman in Moscow',
  author: 'Amor Towles',
  rating: 5,
  cover: '/moscow.jpg',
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
  assert.deepEqual(problemsWith({ cover: '' }), [`${opening}no cover`])
  assert.deepEqual(withVibe('Moscow winters'), [`${opening}"Moscow winters" gives away the title or author (moscow)`])
})

test('catches giveaways in possessives, short names and three-letter title words', () => {
  assert.match(withVibe("moscow's winters")[0], /\(moscow\)/)
  assert.match(problemsWith({ author: 'Min Jin Lee', vibes: ['lee side', 'exile', 'Osaka'] })[0], /\(lee\)/)
  assert.match(problemsWith({ title: 'Chip War', vibes: ['cold war', 'Taiwan', 'silicon'] })[0], /\(war\)/)
  assert.deepEqual(problemsWith({ title: 'The Remains of the Day', vibes: ['the long day', 'duty', 'regret'] }), [])
})

test('wraps only favourites with good vibes, and lists favourites with none', () => {
  const unwritten = { ...MOSCOW, id: '1', vibes: undefined }
  const threeStars = { ...MOSCOW, id: '2', rating: 3, vibes: undefined }
  assert.deepEqual([MOSCOW, unwritten, threeStars].filter(isWrappable), [MOSCOW])
  assert.deepEqual(needsVibes([MOSCOW, unwritten, threeStars]), [unwritten])
})

test('shows every book before starting over without the last one', () => {
  const pool = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  for (let run = 0; run < 50; run++) {
    let seen = []
    for (let i = 0; i < pool.length; i++) seen = nextDate(pool, seen).seen
    assert.deepEqual([...seen].sort(), ['a', 'b', 'c'])
    const again = nextDate(pool, seen)
    assert.notEqual(again.book.id, seen.at(-1))
    assert.deepEqual(again.seen, [again.book.id])
  }
})

test('forgets seen books that left the list, and repeats a book only when it is alone', () => {
  assert.deepEqual(nextDate([{ id: 'a' }, { id: 'b' }], ['gone', 'a']), { book: { id: 'b' }, seen: ['a', 'b'] })
  assert.deepEqual(nextDate([{ id: 'a' }], ['a']), { book: { id: 'a' }, seen: ['a'] })
})

test('every four- and five-star book in data/books.json has three good vibes', () => {
  const books = JSON.parse(readFileSync(new URL('../data/books.json', import.meta.url), 'utf8'))
  assert.deepEqual(books.filter((book) => book.rating >= 4).flatMap(vibeProblems), [])
})
