import assert from 'node:assert/strict'
import { createSession } from '../docs/session.js'
import { makeSound } from '../docs/sound.js'
import { createSwipe } from '../docs/scenes/swipe.js'
import { albumOrder } from '../docs/catalog.js'
import { toggle, isLiked } from '../docs/likes.js'
import { blank, valid, merge } from '../docs/archive.js'
import { createToy } from '../docs/toy.js'
import { defaults } from '../docs/feel.js'
import { buildFracture } from '../docs/shellDepth.js'
let now = 3000
const events = [],
  noop = () => {}
globalThis.Audio = class {
  play() {
    events.push([this.src.split('/').at(-1), this.volume])
    return Promise.resolve()
  }
  pause() {}
}
const sound = makeSound({}),
  archive = { data: blank(), write: noop },
  g = createSession(archive, sound, () => now, null)
const grid = g.current
for (let n = 0; n < 9; n++) {
  const begin = events.length
  grid.down(3, ((n % 3) - 1) * 0.21, (Math.floor(n / 3) - 1) * 0.19, 0.06)
  grid.up(3)
  const layer = events.slice(begin)
  const note = layer.find(([file]) => file === 'note' + n + '.mp3')
  const snap = layer.find(([file]) => file.startsWith('snapCoat'))
  const crack = layer.find(([file]) => file === 'crackle.mp3')
  assert(snap && crack && note && snap[1] > note[1] && crack[1] > note[1])
  assert.equal(grid.wear.openings.length, n + 1)
  now += 95
  grid.tick(now, 0.02)
}
const layers = events.slice()
g.toggleMute()
grid.single(0, 0, 0.06)
sound.speak(28, 1)
sound.fx('tap')
sound.wind()
sound.detail('snapIce', 1)
sound.foley(1, false, true, false, false, false, 99, false, 0)
sound.setVisible(false)
sound.setVisible(true)
sound.one('touch')
assert.equal(events.length, layers.length)
assert(merge(blank(), archive.data).muted)
g.toggleMute()
grid.single(0, 0, 0.06)
assert(events.length > layers.length)
toggle(archive.data, grid)
assert(isLiked(archive.data, grid))
g.toggleWrap()
assert(isLiked(archive.data, grid))
toggle(archive.data, grid)
assert(!isLiked(archive.data, grid) && archive.data.likes.length === 0)
g.toggleWrap()
const swipe = createSwipe(g, { H: 630, pageSpan: 720, command: () => '' })
async function gesture(dy, action = 'up') {
  swipe.start(1, { x: 5, y: 300 }, false)
  now += 140
  swipe.handle('move', { x: 5, y: 300 + dy }, 1)
  swipe.handle(action, { x: 5, y: 300 + dy }, 1)
  await Promise.resolve()
  now += 440
  swipe.step(now)
  assert(!swipe.busy)
  assert(valid(archive.data))
  return g.current.item
}
assert.equal(await gesture(-10), 99)
assert.equal(await gesture(-160, 'cancel'), 99)
const route = []
for (const dy of [-180, 180, 180, -180]) route.push(await gesture(dy))
assert.deepEqual(route, [67, 99, 27, 99])
g.open(65)
assert.equal(await gesture(-170), 99)
assert.equal(await gesture(180), 65)
g.resume()
const order = albumOrder(archive.data)
const fresh = createSession({ data: blank(), write: noop }, sound, () => now, null)
for (const direction of [-1, 1]) {
  let i = order.indexOf(fresh.current.item)
  for (let n = 0; n < order.length; n++) {
    i = (i + direction + order.length) % order.length
    const plan = fresh.planNext(direction)
    assert.equal(plan.item, order[i])
    assert(fresh.commitNext(plan, fresh.create(plan.item)))
    assert(valid(fresh.archive.data))
  }
}
sound.dispose()
const rows = []
for (let id = 0; id < 100; id++) {
  const first = []
  for (const thick of [null, 0, 1, 2, 3]) {
    const toy = createToy(id, null, 0, {
      clock: () => now,
      shake: noop,
      sound: { fx: noop, one: noop, foley: noop, hushBeds: noop, detail: noop },
      finish: noop,
      feel: thick == null ? defaults(id) : { ...defaults(id), thick, flavor: 4 },
    })
    const c = toy.zones.cells[0]
    assert(toy.down(3, c.x, c.y, 0.06))
    now += 40
    toy.tick(now, 0.02)
    toy.up(3)
    const w = toy.wear
    assert.equal(w.openings.length, 1)
    assert.equal(toy.zones.left(), toy.target - 1)
    assert.equal(
      buildFracture(w)[4 * (Math.floor((c.y + 0.5) * 384) * 384 + Math.floor((c.x + 0.5) * 384))],
      255,
    )
    assert(w.shards.length > 0, 'shell ' + id)
    const ejected = toy.pulp.points.filter((p) => p.loose && p.vz > 0).length
    assert(toy.crumb || ejected > 0, 'filling ' + id)
    first.push({ thick, shards: w.shards.length, ejected, r: w.openings[0].r })
  }
  assert(first[4].r > first[1].r && first[1].r > first[2].r && first[2].r > first[3].r)
  rows.push({ id, first })
}
console.log('9 layered keys, mute, heart, swipe history, full cycle and 500 first contacts passed')
