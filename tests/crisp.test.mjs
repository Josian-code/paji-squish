import { createToy } from '../docs/toy.js'
import { defaults, flavors, shells, resolve } from '../docs/feel.js'
import assert from 'node:assert/strict'
let now = 1000,
  finish = 0,
  seed = 7382
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const noop = () => {},
  events = []
const sound = {
  one: noop,
  fx: noop,
  hushBeds: noop,
  foley: noop,
  silence: noop,
  detail: (k) => events.push(k),
  wind: noop,
  stopWind: noop,
  coat: () => events.push('coat'),
}
const make = (id, f) =>
  createToy(id, null, 0, {
    clock: () => now,
    finish: () => finish++,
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
const rows = [],
  fails = []
const check = (t, what, ok) => {
  if (!ok) fails.push([t.item, t.settings.flavor, t.settings.thick, t.settings.hard, what])
}
for (let id = 0; id < 100; id++) {
  const res = { id, dry: [], wet: [], snap: [] }
  for (let hard = 1; hard <= 5; hard++)
    for (const thick of [0, 1, 2, 3]) {
      const t = make(id, { flavor: 1, hard, thick }),
        c = t.zones.cells[0]
      const before = t.zones.left()
      events.length = 0
      check(t, 'hit', t.down(1, ...t.zones.position(c), 0.014))
      const chips = t.wear.shards.length,
        left = t.zones.left()
      check(
        t,
        'crack',
        chips >= 1 && before > left && left >= before - (thick === 3 ? 2 : 1) && left > 0,
      )
      check(t, 'sound', events.includes('coat') && events.includes('crackle'))
      check(t, 'no fizz', !t.fizz.drops.length)
      t.up(1)
      check(t, 'no double', left === t.zones.left())
      res.dry.push({ hard, thick, chips, cut: before - left })
    }
  for (let flavor = 0; flavor <= 11; flavor++) {
    const t = make(id, { flavor, thick: 3, hard: 3 })
    finish = 0
    let taps = 0
    while (t.zones.left() && taps < t.target + 3) {
      const c = t.zones.remaining()[0],
        before = t.zones.left()
      const [x, y] = t.zones.position(c)
      events.length = 0
      check(t, 'hit', t.down(1, x, y, 0.014))
      const left = t.zones.left()
      if (!taps) {
        check(
          t,
          'burst',
          left < before &&
            left >= before - 2 &&
            left > 0 &&
            t.wear.shards.length > 0 &&
            events.includes('snapIce'),
        )
        res.snap.push({ flavor, cut: before - left, chips: t.wear.shards.length })
      }
      check(t, 'opening' + taps, left < before && left >= before - 2)
      t.up(1)
      check(t, 'once', left === t.zones.left())
      taps++
      now += 40
      if (left === before) break
    }
    check(t, 'finish', t.stage === 2 && finish === 1)
  }
  for (let flavor = 2; flavor <= 11; flavor++) {
    const t = make(id, { flavor, hard: 3, thick: 1 }),
      c = t.zones.cells[0]
    const before = t.zones.left()
    check(t, 'contact', t.down(1, ...t.zones.position(c), 0.014))
    const depth = Math.max(...t.pulp.points.map((p) => p.w - p.z))
    check(t, 'depth', depth > 0.001)
    run(t, 2)
    t.up(1)
    check(
      t,
      'standard 1',
      before - 1 === t.zones.left() && t.wear.shards.length && t.pulp.points.some((p) => p.loose),
    )
    t.down(1, ...t.zones.position(c), 0.014)
    run(t, 2)
    t.up(1)
    check(t, 'standard 2', before - 2 === t.zones.left())
    res.wet.push({ flavor, depth })
  }
  rows.push(res)
}
console.log('fails', fails.length, JSON.stringify(fails.slice(0, 25)))

assert.deepEqual(fails.slice(0, 2), [])
