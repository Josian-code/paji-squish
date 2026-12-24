import { createToy } from '../docs/toy.js'
import { defaults, flavors, resolve, validFeel, shellIndex } from '../docs/feel.js'
import { makeSurface } from '../docs/volumeSurface.js'
import { createSession } from '../docs/session.js'
import { blank, valid, validRecipe } from '../docs/archive.js'
import { freshRecipe, regular } from '../docs/catalog.js'
import { mixer } from '../docs/scenes/mixer.js'
import { toggle, isLiked } from '../docs/likes.js'
import { findRecipe, saveDesign } from '../docs/collection.js'
import * as T from '../docs/vendor/three/build/three.module.js'
import assert from 'node:assert/strict'
let now = 1000,
  seed = 56949
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const noop = () => {},
  sounds = []
const sound = {
  one: noop,
  fx: noop,
  hushBeds: noop,
  foley: noop,
  silence: noop,
  wind: noop,
  stopWind: noop,
  detail: (k) => sounds.push(k),
  coat: noop,
}
const make = (f, id = 99) =>
  createToy(id, null, 0, {
    clock: () => now,
    finish: noop,
    shake: noop,
    sound,
    feel: { ...defaults(id), ...f },
  })
const run = (t, n) => {
  for (let i = 0; i < n; i++) {
    now += 1000 / 60
    t.tick(now, 1 / 60)
  }
}
const surf = makeSurface(T, { value: new T.Vector4() }, {})
const f3 = (x) => Number(x.toFixed(4)),
  rise = (a) => a.slice(1).every((x, i) => x > a[i]),
  max = (ps, fn) => Math.max(...ps.map(fn))
const measurements = [],
  motion = [],
  faults = []
const check = (pass, reason) => {
  if (!pass) faults.push(reason)
}
for (let flavor = 2; flavor < 12; flavor++) {
  const heights = []
  for (let juice = 0; juice < 3; juice++) {
    const t = make({ flavor, hard: 3, thick: 0, juice })
    sounds.length = 0
    t.down(0, 0, 0, 0.012)
    run(t, 3)
    t.up(0)
    const b = t.pulp,
      free = b.points.filter((p) => p.loose)
    const peak = f3(max(free, (p) => p.z)),
      jets = t.core.jets.length,
      gas = t.fizz.drops.length
    surf.update(t, null)
    const points = surf.mesh.geometry.attributes.position.array
    let top = 0
    for (let i = 2; i < 3 * surf.count; i += 3)
      if (Math.hypot(points[i - 2], points[i - 1]) < 0.25) top = Math.max(top, points[i])
    const tail = t.material.tail
    check(sounds.includes(tail), 'tail ' + flavor)
    check(flavor === 7 ? gas > 0 : gas === 0, 'gas ' + flavor)
    heights.push(peak)
    run(t, 12)
    const later = f3(max(free, (p) => p.z))
    const x0 = free.map((p) => p.x)
    t.down(1, 0, 0, 0.014)
    for (let i = 1; i <= 8; i++) {
      t.move(1, (0.117 * i) / 8, (0.018 * i) / 8)
      run(t, 1)
    }
    t.up(1)
    run(t, 24)
    const slide = f3(free.reduce((d, p, i) => d + Math.abs(p.x - x0[i]), 0) / free.length)
    measurements.push({
      flavor,
      name: flavors[flavor],
      juice,
      peak,
      top: f3(top),
      later,
      slide,
      jets,
      gas,
      tail,
    })
  }
  check(rise(heights), ['juice', flavor, heights])
  for (let thick = 0; thick <= 3; thick++) {
    const depths = []
    for (let hard = 1; hard <= 5; hard++) {
      const t = make({ flavor, hard, thick })
      const at = t.target
      t.down(0, 0, 0, 0.014)
      const low = f3(max(t.pulp.points, (p) => p.w - p.z))
      const down = at - t.zones.left()
      run(t, 1)
      t.up(0)
      const taps = 1
      const free = t.pulp.points.filter((p) => p.loose)
      check(t.wear.shards.length > 0 && free.length && free.some((p) => p.vz > 0), [
        'no ejection',
        flavor,
        hard,
        thick,
      ])
      check(t.zones.left() === at - 1 && down === (thick === 3 ? 1 : 0), [
        'tap',
        flavor,
        hard,
        thick,
        down,
      ])
      motion.push({ flavor, thick, hard, taps, down, low })
      depths.push(low)
    }
    check(rise(depths.reverse()), ['hard', flavor, thick, depths])
  }
}

const archive = { data: blank(), write: noop },
  session = createSession(archive, sound, () => now)
const ui = mixer({ H: 530 }, session),
  handle = (...ids) => ids.forEach((id) => ui.handle(id)),
  original = session.current
ui.enter(original, false)
handle(
  'flavor-7',
  'thick-3',
  'hard-4',
  'juice-2',
  'toneMode',
  'pick-0',
  'swap',
  'pick-6',
  'ratio-4',
  'store',
  'slot-0',
  'toneMode',
  'testMix',
)
const trial = ui.toy
assert(trial !== original)
trial.down(0, 0, 0, 0.01)
trial.up(0)
assert(trial.fizz.drops.length > 0 && trial.zones.left() === 11)
assert.equal(original.zones.left(), 12)
handle('resetMix')
assert.equal(ui.toy.zones.left(), 12)
handle('testMix', 'mixExit')
assert(!archive.data.swatches)
assert.deepEqual(original.settings, defaults(99))
ui.enter(original, false)
handle(
  'flavor-7',
  'thick-3',
  'hard-4',
  'juice-2',
  'toneMode',
  'pick-0',
  'swap',
  'pick-6',
  'ratio-4',
  'store',
  'slot-0',
  'toneMode',
  'carry',
  'apply',
)
const f = { ...original.settings }
assert.deepEqual(f, { flavor: 7, thick: 3, hard: 5, juice: 2, a: 0xff485e, b: 0x58a3f9, ratio: 4 })
assert.equal(original.material.mix, 0.9)
assert.equal(archive.data.swatches[0], f.b)
original.down(0, 0, 0, 0.01)
original.up(0)
assert(original.fizz.drops.length > 0)
const before = original.zones.left()
ui.enter(original, false)
handle('flavor-2', 'hard-0', 'apply')
assert.equal(original.fizz.drops.length, 0)
assert.equal(original.zones.left(), before)
assert.equal(original.material.mode, 2)
assert(original.settings.hard === 1)
session.open(65)
assert.equal(session.current.material.mode, 2)
assert.equal(session.current.settings.thick, 3)
ui.enter(session.current, false)
handle('default', 'carry', 'apply')
assert.deepEqual(session.current.settings, defaults(65))
ui.enter(session.current, false)
handle('toneMode', 'slot-0')
for (const [y, x] of [
  [241, 54],
  [277, 289],
  [313, 54],
]) {
  assert(ui.rgb({ x, y }))
  ui.refresh()
}
handle('swap', 'pick-0', 'ratio-0', 'toneMode', 'flavor-1', 'flavor-4', 'apply')
assert.equal(session.current.settings.a, 0x00ff00)
assert.equal(session.current.settings.b, 0xff485e)
assert.equal(session.current.material.mix, 0.1)
for (const v of [0, 1, 2, 3, 4]) {
  const r = resolve(99, null, { ...f, a: 0xff0000, b: 0x0000ff, ratio: v }, [1, 1, 1])
  assert.equal(r.tone[2], [0.1, 0.3, 0.5, 0.7, 0.9][v])
}
for (let id = 0; id < 100; id++) {
  const t = make(f, id)
  toggle(archive.data, t)
  assert(isLiked(archive.data, t))
  session.favorite(archive.data.likes[0])
  assert.deepEqual(session.current.settings, f)
  if (!regular.includes(id)) continue
  const r = { ...freshRecipe(), shape: id, shell: shellIndex[3], juice: 2, feel: f }
  assert(validRecipe(r), id)
  const key = saveDesign(archive.data, r)
  assert.deepEqual(findRecipe(archive.data, key).feel, f)
  assert.equal(session.create(id, r).settings.thick, 3)
}
assert(valid(archive.data))
assert(!validFeel({ ...f, thick: 4 }) && !validFeel({ ...f, hard: 0 }))
console.log('errors', faults)
assert.deepEqual(faults, [])
