import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import data from '../js/data.js'
import { pileSlips, seeded, slipFace, tossSlips } from '../js/jar-model.js'

// The first path in jar.svg is the outline: absolute M, L, C and Z only
function glassOutline() {
  const svg = readFileSync(new URL('../images/jar/jar.svg', import.meta.url), 'utf8')
  const [, d] = svg.match(/<path d="([^"]+)"/)
  const points = []
  for (const [, command, args] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    if (command === 'M' || command === 'L') {
      points.push(n)
    } else if (command === 'C') {
      const start = points.at(-1)
      for (let c = 0; c < n.length; c += 6) {
        const curve = [c ? n.slice(c - 2, c) : start, n.slice(c, c + 2), n.slice(c + 2, c + 4), n.slice(c + 4, c + 6)]
        for (let s = 1; s <= 40; s++) {
          const t = s / 40
          const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3]
          points.push([0, 1].map(axis => curve.reduce((sum, p, k) => sum + p[axis] * weights[k], 0)))
        }
      }
    } else {
      assert.equal(command, 'Z', `jar.svg's outline uses ${command}, which this test can't read`)
    }
  }
  return points
}

function inside([x, y], outline) {
  let hit = false
  outline.forEach(([x1, y1], i) => {
    const [x2, y2] = outline.at(i - 1)
    if ((y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)) hit = !hit
  })
  return hit
}

function corners({ x, y, turn }) {
  const cos = Math.cos(turn * Math.PI / 180)
  const sin = Math.sin(turn * Math.PI / 180)
  return [[-15, -6], [15, -6], [15, 6], [-15, 6]].map(([dx, dy]) => [x + dx * cos - dy * sin, y + dx * sin + dy * cos])
}

test('the same seed gives the same heap', () => {
  const heap = pileSlips(seeded(1), 22)
  assert.equal(heap.length, 22)
  assert.deepEqual(pileSlips(seeded(1), 22), heap)
  assert.notDeepEqual(pileSlips(seeded(2), 22), heap)
})

test('every slip stays inside the glass, resting and tossed', () => {
  const outline = glassOutline()
  assert.ok(inside([120, 200], outline))
  assert.ok(!inside([5, 200], outline))
  for (let i = 0; i < 1000; i++) {
    const pile = pileSlips(Math.random, 22)
    for (const slip of [...pile, ...tossSlips(Math.random, pile)]) {
      for (const corner of corners(slip)) {
        assert.ok(inside(corner, outline), `${JSON.stringify(slip)} has a corner outside at ${corner}`)
      }
    }
  }
})

test('a slip has its category\'s label and colour, and is long past 110 characters', () => {
  const { label, color } = data.jar.categories.crafty
  assert.deepEqual(slipFace({ category: 'crafty', text: 'a'.repeat(110) }), { label, color, long: false })
  assert.deepEqual(slipFace({ category: 'crafty', text: 'a'.repeat(111) }), { label, color, long: true })
})
