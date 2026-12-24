import { createToy } from '../docs/toy.js'
import { defaults } from '../docs/feel.js'
import assert from 'node:assert/strict'
let now = 0
const noop = () => {},
  sound = { one: noop, fx: noop, hushBeds: noop, foley: noop, silence: noop, detail: noop }
const rows = []
for (const speed of [0.2, 1.8])
  for (const flavor of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    for (const hz of [30, 60, 120])
      for (const dir of [-1, 1]) {
        const t = createToy(99, null, 0, {
          clock: () => now,
          finish: noop,
          shake: noop,
          sound,
          feel: { ...defaults(99), flavor, hard: 3, thick: 1 },
        })
        let strokes = 0,
          along = 0,
          peak = 0
        const fire = t.pulp.spurt
        t.pulp.spurt = (...args) => {
          strokes++
          fire(...args)
        }
        t.down(1, -0.22 * dir, 0, 0.015)
        for (let j = 1, n = Math.ceil((0.44 / speed) * hz); j <= n; j++) {
          now += 1000 / hz
          t.move(1, dir * ((0.44 * j) / n - 0.22), 0)
          t.tick(now, 1 / hz)
          for (const p of t.pulp.plume) {
            peak = Math.max(peak, t.pulp.plume.length)
            along = Math.max(along, (p.x - p.u) * dir)
          }
        }
        t.up(1)
        let row = { flavor, speed, hz, dir, strokes, peak, along }
        rows.push(row)
        if (speed > 1 && flavor > 1 ? strokes !== 1 || !peak || along <= 0 : !!strokes)
          console.log('issue', row)
      }
console.log(rows.length, rows.filter((x) => x.strokes).length)
assert(
  rows.every((r) =>
    r.speed > 1 && r.flavor > 1 ? r.strokes === 1 && r.peak && r.along > 0 : !r.strokes,
  ),
)
