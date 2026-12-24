import { createToy } from '../docs/toy.js'
import { ct, st, offset } from '../docs/pulp.js'
import assert from 'node:assert/strict'
const noop = () => {},
  sound = { one: noop, fx: noop, hushBeds: noop, foley: noop, speak: noop, silence: noop, detail: noop }
let time = 1000,
  seed = 147
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const rows = []
for (let id = 0; id < 100; id++) {
  let stops = 0
  const t = createToy(id, null, 0, { clock: () => time, finish: () => stops++, shake: noop, sound })
  const b = t.pulp,
    len = b.points.length
  const run = (n, dt = 1 / 60) => {
    for (let k = 0; k < n; k++) {
      time += dt * 1000
      t.tick(time, dt)
    }
  }
  const row = { id, dry: t.crumb, name: t.title }
  for (let n = 0; n < t.target && t.zones.left(); n++) {
    const c = t.zones.remaining()[0]
    t.down(12, ...t.zones.position(c), 0.012)
    time += t.material.hold + 30
    t.tick(time, 0.016)
    t.up(12)
    if (n === 0) {
      row.first = t.target - t.zones.left()
      assert.equal(row.first, t.target)
    }
    if (t.stage !== 2) run(3)
  }
  assert.equal(stops, 1)
  assert.equal(b.points.length, len)
  run(41)
  if (!t.crumb) {
    assert(
      b.points.every(
        (p) => p.loose && Number.isFinite(p.z) && Number.isFinite(p.x) && Number.isFinite(p.y),
      ),
    )
    const candidates = b.points
      .map((p) => ({ u: p.x * b.size(), v: (offset - p.y * ct - p.z * st) * b.size(), z: p.z }))
      .filter((p) => Math.abs(p.u) < 0.365 && Math.abs(p.v) < 0.36)
      .sort((a, b) => b.z - a.z)
    row.returned = false
    for (const { u, v } of candidates.slice(0, 50)) {
      if (!t.down(13, u, v, 0.014)) continue
      const g = b.grip.get(13)
      if (!g) {
        t.up(13, true)
        continue
      }
      const x0 = g.pin.x,
        sgn = u > 0 ? -1 : 1
      for (let k = 1; k <= 8; k++) {
        t.move(13, u + sgn * k * 0.014, v)
        run(1)
      }
      row.delta = +(sgn * (g.pin.x - x0) * b.size()).toFixed(4)
      t.up(13)
      row.returned = row.delta > 0.072
      break
    }
    if (!row.returned) console.log('check', row)
  } else {
    row.shards = t.wear.shards.length
    if (!row.shards) console.log('no flakes', row)
  }
  assert.equal(stops, 1)
  rows.push(row)
}
console.log(
  'moved wet',
  rows.filter((r) => r.returned).length,
  'dry with flakes',
  rows.filter((r) => r.shards).length,
)
assert(rows.every((r) => r.returned || r.shards > 0))
