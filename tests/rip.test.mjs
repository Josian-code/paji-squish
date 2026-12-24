import { createToy } from '../docs/toy.js'
import { makeSurface } from '../docs/volumeSurface.js'
import { defaults } from '../docs/feel.js'
import * as T from '../docs/vendor/three/build/three.module.js'
import assert from 'node:assert/strict'
const surf = makeSurface(T, { value: new T.Vector4() }, {})
let time = 1000
const idle = () => {},
  sound = { one: idle, fx: idle, hushBeds: idle, foley: idle, silence: idle, detail: idle, coat: idle }
const rows = []
for (const flavor of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  for (const hz of [30, 60, 90, 120])
    for (const bag of [false, true])
      for (const mode of ['rip', 'hold']) {
        const t = createToy(99, null, 0, {
          sound,
          clock: () => time,
          finish: idle,
          shake: idle,
          wrapped: () => bag,
          feel: { ...defaults(99), flavor, hard: 3, thick: 0 },
        })
        let count = 0,
          est = 0,
          jetAt = -1,
          maxWidth = 0,
          peak = 0,
          visible = 0
        const body = t.pulp
        const tick = () => {
          time += 1000 / hz
          t.tick(time, 1 / hz)
          count++
          if (body.plume.length) {
            if (jetAt < 0) jetAt = count
            peak = Math.max(peak, body.plume.length)
            for (const p of body.plume) {
              assert(Number.isFinite(p.x + p.y + p.z) && p.z > 0 && p.z <= 1.5)
              assert(!bag || (Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05))
              maxWidth = Math.max(maxWidth, Math.hypot(p.x - p.u, p.y - p.v))
            }
            if ((count - jetAt) % Math.max(1, Math.round(hz / 12)) === 0) {
              surf.update(t, null)
              assert(surf.count > 10 && surf.count < 42000)
              const g = surf.mesh.geometry
              assert(g.index.array.subarray(0, g.drawRange.count).every((i) => i < surf.count))
              assert(g.attributes.normal.array.subarray(0, surf.count * 3).every(Number.isFinite))
              visible++
            }
          }
        }
        if (mode === 'rip') {
          t.down(1, -0.104, 0, 0.015)
          t.down(2, 0.104, 0, 0.015)
          for (let n = 1; n <= hz / 2; n++) {
            const q = 0.104 + (0.25 * n) / (hz / 2)
            t.move(1, -q, 0)
            t.move(2, q, 0)
            tick()
          }
          est = t.stage === 2 && t.gesture === '双指拉爆'
          t.up(2)
          t.up(1)
        } else {
          t.down(1, 0, 0, 0.015)
          for (let n = 0; n < Math.ceil((t.material.hold * hz) / 1000) + 1; n++) tick()
          t.up(1)
        }
        for (let n = 0; n < hz * 1.4; n++) tick()
        const used = t.target - t.zones.left()
        const row = { flavor, hz, bag, mode, est, used, peak, visible, maxWidth, jetAt }
        rows.push(row)
        if (flavor === 1 ? peak !== 0 : peak === 0 || !visible || used !== t.target)
          console.log('issue', row)
        assert.equal(body.plume.length, 0)
      }
console.log('matrix', rows.length, 'sprays', rows.filter((r) => r.visible).length)
assert(
  rows.every(
    (r) =>
      r.used === 12 &&
      (r.mode !== 'rip' || r.est) &&
      (r.flavor === 1 ? !r.peak : r.peak > 0 && r.visible),
  ),
)
