import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GET } from '../api/jar-wallpaper.js'

test('the wallpaper is an uncached 1080x2340 PNG', async () => {
  const res = await GET()
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('content-type'), 'image/png')
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const png = Buffer.from(await res.arrayBuffer())
  assert.equal(png.toString('latin1', 1, 4), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 2340])
})
