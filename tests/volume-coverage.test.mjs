import { createToy } from '../docs/toy.js'
import { makeSurface } from '../docs/volumeSurface.js'
import * as T from '../docs/vendor/three/build/three.module.js'
import { buildFracture } from '../docs/shellDepth.js'
import { defaults } from '../docs/feel.js'
import assert from 'node:assert/strict'
const noop = () => {},
  sound = { one: noop, fx: noop, hushBeds: noop, foley: noop, silence: noop, detail: noop }
let tm = 1000,
  seed = 63732
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const make = (i, f) =>
  createToy(i, null, 2, {
    clock: () => tm,
    finish: noop,
    shake: noop,
    sound,
    feel: { ...defaults(i), flavor: f },
  })
const surf = makeSurface(T, { value: new T.Vector4() }, {})
const cases = []
for (let id = 0; id < 100; id++)
  for (let f = 0; f < 2; f++) {
    const t = make(id, f ? 2 : 0)
    t.prepareShell()
    let checked = 0
    for (const c of t.zones.cells) {
      for (let k = 0; k < c.depth && t.stage !== 2 && !t.zones.full(c); k++) {
        t.down(1, ...t.zones.position(c), 0.012)
        tm += 1680
        t.tick(tm, 0.02)
        t.up(1)
        if (!checked++ && !t.crumb) {
          const buffer = buildFracture(t.wear)
          const idx = Math.floor((0.5 + c.x) * 384) + 384 * Math.floor((0.5 + c.y) * 384)
          assert.equal(buffer[4 * idx], 255, id + ' open')
        }
      }
    }
    assert.equal(t.stage, 2, id + ' final')
    for (let j = 0; j < 15; j++) {
      tm += 22
      t.tick(tm, 0.022)
    }
    surf.update(t, null)
    if (t.crumb) {
      assert(!surf.mesh.visible)
      cases.push({ id, f, dry: true })
      continue
    }
    assert(surf.mesh.visible)
    const g = surf.mesh.geometry
    assert(surf.count > 5 && surf.count < 42000)
    assert(g.drawRange.count < g.index.array.length)
    const ix = g.index.array.subarray(0, g.drawRange.count)
    assert(ix.every((v) => v < surf.count))
    for (const { array, itemSize } of Object.values(g.attributes))
      assert(array.subarray(0, itemSize * surf.count).every(Number.isFinite), id + ' finite')
    cases.push({
      id,
      f,
      particles: t.pulp.points.length,
      vertices: surf.count,
      triangles: surf.triangles,
    })
  }
console.log(
  'passed',
  cases.length,
  'dry',
  cases.filter((q) => q.dry).length,
  'peak vertices',
  Math.max(...cases.map((c) => c.vertices || 0)),
)
