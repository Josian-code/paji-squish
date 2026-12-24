import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { toys, firstItem } from '../docs/catalog.js'
import { rootFor } from '../docs/groups.js'
import { decodeMesh } from '../docs/lattice.js'
import molds from '../docs/molds.js'
import inserts from '../docs/inserts.js'
import profiles from '../docs/profiles.js'
import { webImages } from '../docs/platform.js'
import recorded from '../docs/recorded.js'

const file = (path) => new URL('../docs/' + path, import.meta.url)

test('Each toy has two valid meshes, matching skins, a closed set of sections and a filling', () => {
  const keys = JSON.parse(readFileSync(new URL('../tools/catalog.json', import.meta.url), 'utf8'))
  assert.deepEqual(keys, toys.map(({ id }) => id))
  assert.equal(toys.length, 100)
  assert.equal(new Set(toys.map((t) => t.id)).size, 100)
  assert.equal(toys[firstItem].id, 'jellykey')
  for (const [i, { id }] of toys.entries()) {
    const root = rootFor(i) + 'assets/'
    for (const pose of [0, 2]) {
      const key = id + pose
      const raw = readFileSync(file(root + 'models/' + key + '.bin'))
      const { n, idx, rest } = decodeMesh(
        raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
      )
      assert(n > 0 && idx.length % 3 === 0 && idx.every((v) => v < n), key)
      assert(rest.every(Number.isFinite), key)
      assert(existsSync(file(root + 'skins/' + key + '.png')), key)
    }
    assert.equal(molds[i].length, inserts[i].length, id)
    assert(
      inserts[i].every((v) => v >>> 8 > 0),
      id,
    )
    const sections = new Set(molds[i].map((v) => Math.floor(v / 4050)))
    profiles[i][7].forEach((_, j) => assert(sections.has(j), id + ' / ' + j))
  }
})

test('Material sound banks, piano keys and credited recordings are present', () => {
  const takes = new Set()
  const paths = 'echo give knead ooze pat poke pull shatter split squish tear unfold'.split(' ')
  for (let i = 0; i < toys.length; i++) {
    const root = rootFor(i) + 'assets/audio/'
    for (const event of paths) assert(existsSync(file(root + event + i + '.mp3')), event + i)
    for (const name of readdirSync(file(root))) {
      const match = /^line(\d+)\.mp3$/.exec(name)
      if (match) takes.add(Number(match[1]))
    }
  }
  assert.deepEqual(takes, new Set(recorded))
  const credits = readFileSync(file('licenses/field-recordings.txt'), 'utf8')
  for (const take of recorded) assert(credits.includes('line' + take + '.mp3'))
  for (let n = 0; n < 9; n++) assert(existsSync(file('assets/audio/note' + n + '.mp3')))
})

test('Each compact web texture has a PNG fallback and the first toy is preloaded', () => {
  for (const name of webImages) {
    const png = name === 'catalog' ? 'detail/assets/catalog.png' : 'assets/skins/' + name + '.png'
    const bytes = readFileSync(file('web/' + name + '.webp'))
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', name)
    assert(bytes.length < readFileSync(file(png)).length, name)
  }
  const html = readFileSync(file('index.html'), 'utf8')
  for (const pose of [0, 2]) {
    const key = toys[firstItem].id + pose
    for (const src of ['assets/models/' + key + '.bin', 'assets/skins/' + key + '.png']) {
      assert(html.includes('href="' + src + '"'), src)
    }
  }
})
