import assert from 'node:assert/strict'
import { createSession } from '../docs/session.js'
import { blank } from '../docs/archive.js'
import { createDetail } from '../docs/scenes/detail.js'
import { makePaper } from '../docs/paper.js'
import { bindFragments } from '../docs/fragments.js'
import * as T from '../docs/vendor/three/build/three.module.js'
import { ct, st, offset } from '../docs/pulp.js'
const noop = () => {}
let now = 3000,
  seed = 179
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const audio = {
  one: noop,
  fx: noop,
  hushBeds: noop,
  foley: noop,
  silence: noop,
  detail: noop,
  wind: noop,
  stopWind: noop,
  speak: noop,
}
const context2d = new Proxy(
  { createLinearGradient: () => ({ addColorStop: noop }) },
  { get: (obj, key) => obj[key] ?? noop },
)
const ui = makePaper({ paper: { width: 780, height: 1680 }, context2d, images: {} })
ui.layout(390, 844, { safeArea: { top: 108, left: 20, right: 370, bottom: 814 } }, 'detail')
const samples = [],
  bad = []
const frag = bindFragments(T)({ value: new T.Vector4() })
for (let i = 0; i < 100; i++) {
  const game = createSession({ data: blank(), write: noop }, audio, () => now, null, i)
  const scene = createDetail(game, ui)
  scene.draw()
  const t = game.current,
    body = t.pulp,
    loc = ui.loc
  function contact(phase, id, x, y) {
    const point = ui.point(loc.x + loc.size * x, loc.y + loc.size * y)
    scene.input(phase, point, id)
  }
  function step(n = 1) {
    for (let k = 0; k < n; k++) {
      now += 1000 / 60
      t.tick(now, 1 / 60)
    }
  }
  const mode = t.material.mode
  try {
    // Choose a pair of filled points across the actual shape, including rings.
    let a,
      b,
      score = Infinity
    const angle = [0, 0.7854, 1.57079][i % 3]
    for (let theta of [angle, 0, 1.57079, 0.7854, -0.7854]) {
      for (let j = 0; j < 10; j++) {
        const x = (0.08 + j * 0.017) * Math.cos(theta),
          y = (0.08 + j * 0.017) * Math.sin(theta)
        if (!t.hitTest(x, y) || !t.hitTest(-x, -y) || !body.hit(x, y) || !body.hit(-x, -y)) continue
        const v = (theta === angle ? 0 : 0.15) + j * 0.01
        if (v < score) {
          a = [-x, -y]
          b = [x, y]
          score = v
        }
      }
    }
    if (!a) {
      a = t.zones.position(t.zones.cells[0])
      b = t.zones.cells
        .map((q) => t.zones.position(q))
        .sort((p, q) => Math.hypot(q[0] - a[0], q[1] - a[1]) - Math.hypot(p[0] - a[0], p[1] - a[1]))[0]
    }
    contact('down', 42, ...a)
    contact('down', 87, ...b)
    assert(t.hand?.b, 'both contacts accepted')
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      length = Math.hypot(dx, dy)
    const ux = dx / length,
      uy = dy / length
    let sep = t.hand.pullLimit
    function pull(k) {
      contact('move', 42, a[0] - ux * k * 0.5, a[1] - uy * k * 0.5)
      contact('move', 87, b[0] + ux * k * 0.5, b[1] + uy * k * 0.5)
    }
    pull(sep * 0.48)
    step(2)
    assert(t.stage !== 2 && t.meterBars < 17, 'subcritical')
    pull(sep + 0.008)
    assert(t.stage === 2 && t.gesture === '双指拉爆' && t.tear.split, 'burst before lift')
    assert.equal(t.meterBars, 17)
    const z = t.tear.t
    contact('up', 42, ...a)
    contact('up', 87, ...b)
    assert.equal(t.tear.t, z)
    assert.equal(body.grip.size, 0)
    const rec = {
      i,
      label: t.material.label,
      mode,
      threshold: +(loc.size * sep).toFixed(1),
      mist: t.fizz.mist.length,
    }
    if (mode === 7) assert(rec.mist > 0, 'mist')
    if (mode === 1) assert.equal(rec.mist, 0)
    if ([0, 8, 12, 20, 21, 41, 57, 64, 65, 76, 89, 95, 99].includes(i)) {
      step(58)
      const all = t.wear.shards,
        wet = all.filter((f) => f.wet)
      assert.equal(
        all.reduce((n, f) => n + f.end - f.start, 0),
        t.wear.faceCount,
      )
      Object.assign(rec, { wet: wet.length, loose: all.length - wet.length })
      assert(wet.length > 0)
      assert(
        wet.every(
          (f) => body.points.includes(f.wet.p) && f.wet.coverage > 0 && Number.isFinite(f.wet.depth),
        ),
      )
      frag.update(t, null, now)
      const geo = frag.mesh.geometry
      assert.equal(geo.drawRange.count, t.wear.faceCount * 9)
      assert(geo.attributes.soak.array.slice(0, geo.drawRange.count).some((v) => v > 0))
      const prev = wet.map((f) => [f.dx, f.dy, f.wet.coverage])
      const chosen =
        wet.find((f) => Math.abs(f.u + f.dx) < 0.18 && Math.abs(f.v + f.dy) < 0.18) || wet[0]
      const x = chosen.u + chosen.dx,
        y = chosen.v + chosen.dy,
        ds = x > 0 ? -0.204 : 0.204
      contact('down', 17, x, y)
      for (let k = 1; k <= 16; k++) {
        contact('move', 17, x + (ds * k) / 16, y)
        step()
      }
      contact('up', 17, x + ds, y)
      step(19)
      rec.displaced = wet.filter(
        (f, j) => Math.hypot(f.dx - prev[j][0], f.dy - prev[j][1]) > 0.009,
      ).length
      rec.deeper = wet.filter((f, j) => f.wet.coverage - prev[j][2] > 0.01).length
      assert(rec.displaced > 0, 'moving wet flakes')
      if (mode === 7) {
        assert(t.fizz.mist.length > 0)
        step(230)
        assert(!t.fizz.mist.length)
      }
    }
    samples.push(rec)
  } catch (e) {
    bad.push({
      i,
      mode,
      error: String(e.message),
      a,
      b,
      gesture: t.gesture,
      line: e.stack.split('\n')[1],
    })
  }
}

console.log('pairs', samples.length, 'failures', bad.length, bad.slice(0, 6))
assert.equal(bad.length, 0)
