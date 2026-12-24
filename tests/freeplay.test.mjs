import { createToy } from '../docs/toy.js'
import { onToy } from '../docs/catalog.js'
import { defaults } from '../docs/feel.js'
import { buildFracture } from '../docs/shellDepth.js'
import assert from 'node:assert/strict'
let now = 1000,
  seed = 48951,
  ends = 0
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const noop = () => {},
  sound = { one: noop, fx: noop, hushBeds: noop, foley: noop, speak: noop, silence: noop, detail: noop }
const make = (i, f = {}, bag = false) => {
  ends = 0
  return createToy(i, null, 0, {
    clock: () => now,
    finish: () => ends++,
    shake: noop,
    sound,
    wrapped: () => bag,
    feel: { ...defaults(i), ...f },
  })
}
const step = (t, ms = 20) => {
  now += ms
  t.tick(now, Math.min(0.033, ms / 1000))
}
const rows = [],
  faults = []
const check = (ok, ...msg) => {
  if (!ok) faults.push(msg)
}
const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
const hit = (t, q, hold = false) => {
  const before = t.zones.left()
  const down = t.down(1, ...q, 0.018)
  const atDown = t.zones.left()
  step(t, hold ? t.material.hold + 24 : 38)
  const atUp = t.zones.left()
  t.up(1)
  step(t)
  check(down, t.item, 'down', q)
  check(hold ? t.zones.left() === 0 : before - t.zones.left() === 1, t.item, 'cascade', q)
  if (t.material.instant && !hold)
    check(atDown === t.zones.left() && atDown < before, t.item, 'instant', q)
  if (hold) check(atUp === t.zones.left() && atUp < before, t.item, 'hold', q)
}
const pixel = ([x, y]) => 4 * (Math.floor((x + 0.5) * 384) + 384 * Math.floor((y + 0.5) * 384))
for (let i = 0; i < 100; i++) {
  const t = make(i),
    row = { id: i, title: t.title }
  const samples = []
  for (let n = 0; n < 8; n++) {
    const a = ((i * 0.77 + n) * Math.PI) / 4
    for (let k = 38; k > 4; k--) {
      const x = Math.cos(a) * k * 0.01,
        y = Math.sin(a) * k * 0.01
      if (onToy(i, x, y) && t.pulp.nearest(x, y)) {
        samples.push([x, y])
        break
      }
    }
  }
  check(samples.length >= 3, i, 'samples', samples)
  const q = samples[0],
    opposite = samples.reduce((a, b) => (d(q, b) > d(q, a) ? b : a))
  row.at = q
  row.edgeTests = samples.length
  for (const pt of samples) {
    const b = make(i, { flavor: 4, thick: 0 })
    const far = b.zones.cells.filter((c) => d(pt, [c.x, c.y]) > 0.209)
    hit(b, pt)
    const mask = buildFracture(b.wear)
    check(mask[pixel(pt)] === 255, i, 'no local cut', pt)
    check(
      far.every((c) => !mask[pixel([c.x, c.y])]),
      i,
      'remote cut',
      pt,
    )
    check(
      b.wear.openings.length === 1 && b.wear.chips.every((ch) => d([ch.cell.x, ch.cell.y], pt) < 0.19),
      i,
      'remote chip',
      pt,
    )
    check(
      b.pulp.points.some((p) => p.loose && p.damage === 1),
      i,
      'no ejection',
      pt,
    )
    check(
      b.pulp.points.every((p) => !p.loose || d(pt, [p.u * 0.342, -p.v * 0.342]) < 0.16),
      i,
      'nonlocal',
      pt,
    )
  }
  for (const [name, f, hold] of [
    ['default', {}, false],
    ['held', {}, true],
    ['crunch', { flavor: 1 }, false],
    ['double', { flavor: 4, thick: 3 }, false],
    ['thick', { flavor: 5, thick: 2 }, false],
  ]) {
    const b = make(i, f, hold && i % 2 === 0)
    let count = 0
    while (b.stage !== 2 && count < b.target * 3 + 3) {
      const before = b.wear.openings.length + b.wear.scores.length
      hit(b, q, hold)
      check(b.wear.openings.length + b.wear.scores.length > before, i, name, 'no scratch', count)
      count++
    }
    row[name] = count
    check(ends === 1 && b.stage === 2 && d(q, b.tear.mid) < 1e-6, i, name, 'finish', count, b.tear?.mid)
    check(b.zones.left() === 0 && b.progress === 1, i, name, 'progress', b.progress)
    if (hold) check(count === 1, i, name, 'pace', count)
    if (!hold) check(count === b.target && count >= 10 && count <= 15, i, name, 'taps', count)
    if (f.flavor === 1) check(count === b.target, i, name, 'dry', count)
    b.single(...q, 0.019)
    check(ends === 1, i, name, 'extra burst')
  }
  for (const hold of [false, true]) {
    const b = make(i, { flavor: 4, thick: 0 })
    for (let j = 0; j < b.target - 1; j++) hit(b, q)
    check(b.zones.left() === 1, i, 'left')
    check(!b.down(1, 0.48, 0.48, 0.015) && b.zones.left() === 1, i, 'blank')
    hit(b, opposite, hold)
    check(ends === 1 && d(opposite, b.tear.mid) < 1e-6, i, 'far finish', hold, opposite, b.tear?.mid)
  }
  rows.push(row)
}
for (const hz of [30, 60, 90, 120])
  for (const kind of ['sweep', 'rip', 'slow', 'micro', 'feed']) {
    const t = make(99)
    for (let n = 0; n < t.target - 1; n++) hit(t, [0.207, 0.175])
    const origin = [-0.21, -0.16]
    if (kind === 'feed') t.single(...origin, 0.014)
    else {
      t.down(1, ...origin, 0.014)
      if (kind === 'rip') t.down(2, 0.11, -0.16, 0.014)
      if (kind === 'sweep') t.move(1, 0.254, -0.16)
      else if (kind === 'micro') t.move(1, -0.188, -0.16)
      else
        for (let j = 1; j <= hz / 3 && t.stage !== 2; j++) {
          const u = (0.63 * j) / hz
          t.move(1, origin[0] + (kind === 'rip' ? -u : u), -0.16)
          if (kind === 'rip') t.move(2, 0.11 + u, -0.16)
          step(t, 1000 / hz)
        }
      t.up(1)
      t.up(2)
    }
    check(
      t.stage === 2 && ends === 1 && Math.abs(t.tear.mid[1] + 0.16) < 0.00001 && t.tear.mid[0] < 0.17,
      kind,
      hz,
      'finish',
      t.tear?.mid,
    )
  }
// Sample the actual UV mask under the photographed cross stroke.
for (const granularity of [1, 5, 29]) {
  const b = make(99)
  for (const [x, y, u, v, expected] of [
    [-0.217, 0, 0.217, 0, [3, 4, 5]],
    [0.217, 0, -0.217, 0, [3, 4, 5]],
    [0, -0.19, 0, 0.201, [1, 3, 4, 5, 7]],
  ]) {
    b.down(7, x, y, 0.016)
    for (let k = 1; k <= granularity && b.stage !== 2; k++) {
      b.move(7, x + ((u - x) * k) / granularity, y + ((v - y) * k) / granularity)
      step(b)
    }
    b.up(7)
    const map = buildFracture(b.wear)
    for (let n = 0; n < 9; n++) {
      const v = [((n % 3) - 1) * 0.211, (Math.floor(n / 3) - 1) * 0.192]
      if (!expected.includes(n)) check(!map[pixel(v)], 'remote UV hole', n, granularity)
    }
  }
}
console.log(
  rows.length,
  'toys',
  rows.reduce((s, r) => s + r.edgeTests, 0),
  'edge contacts',
  faults.length,
  'faults',
  faults.slice(0, 20),
)
assert.deepEqual(faults.slice(0, 3), [])
