import { makeDye } from './dye.js'
import { makeSpurt } from './spurt.js'
import molds from './molds.js'
import inserts from './inserts.js'
import { clamp } from './catalog.js'
import { params } from './lattice.js'

// Each mold contains the sampled front/back depth and section of every
// material column. Shell and center use one connected constraint graph.
export const scale = 0.342,
  ct = Math.cos(0.305),
  st = Math.sin(0.305),
  offset = 0.097
const { min, max, hypot, floor, abs, sqrt, ceil, cos, sin } = Math
const fall = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
const project = (p) => p.y * ct + p.z * st
const offsets = []
for (let z = -1; z <= 1; z++)
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) offsets.push(x + y * 26 + z * 676)
export function makePulp(item, m, zones, bagged, sound) {
  const P = [],
    bonds = [],
    cells = new Int32Array(26 * 26 * 14)
  let version = 0,
    active = 0,
    seed = 40379,
    final = false,
    prepared = false,
    acc = 0,
    now = 0,
    impact = -1,
    age = 10
  const [, , frequency, , penetration] = params[item]
  const grip = new Map()
  // Only the skin of the moving contact sticks to the fingertip. A
  // point that slides out of this patch immediately rejoins the solver.
  const contact = []
  let crunch = 0,
    lastCrush = -1,
    variant = 0
  // The same coarse inclusions set contact radius, friction and relief.
  // Work is accumulated in material space, never by counting input events.
  function grade(p) {
    const r = m.grains * (0.41 + 0.59 * p.level) * p.grade
    p.grit = r * (1 - 0.84 * p.crushed)
  }
  function mill(p, work) {
    if (!m.grains || p.crushed >= 1 || work <= 0) return
    const before = p.pressure
    p.pressure += work * (1.32 - 0.68 * m.solids)
    const yieldAt = 0.047 + 0.23 * p.grade
    const damage = fall((p.pressure - 0.31 * yieldAt) / (1.36 * yieldAt))
    if (damage > p.crushed) {
      const delta = damage - p.crushed
      p.crushed = damage
      if (before < yieldAt && p.pressure >= yieldAt) {
        // Split a compacted clump once, then release the stored pressure.
        p.vz += p.grit * 0.016
        crunch += p.grit
      }
      p.z = max(0.057, p.z - 0.033 * p.grit * delta)
      grade(p)
    }
  }
  function clearContact() {
    for (const p of contact) p.traction = 0
    contact.length = 0
  }
  function followStroke() {
    for (const p of contact) {
      if (p.flight > 0 || p.delay > 0) continue
      const dx = p.targetX - p.x,
        dy = p.targetY - project(p)
      p.x += dx * p.traction
      p.y += (dy * p.traction) / ct
    }
  }
  const spray = makeSpurt(m, bagged, P)
  let dye = null
  function spurt(x, y, dir, last = false, power = true) {
    if (m.dry) return
    spray.fire(x / size(), offset - y / size(), dir, last, power)
    active = max(1.34, active)
    version++
  }
  let displaced = false,
    torn = false,
    scratched = false,
    quiet = 0
  const stiffness = clamp(frequency / 26, 0.49, 1.25)
  const bySection = zones.cells.map(() => [])

  const strength = clamp(penetration / 0.12, 0.7, 1.28)
  const pitch = 0.117
  function zoom() {
    if (bagged()) return 1
    if (!final) return 1
    // Leave a little room for a free splash on the table. A tall scoop
    // needs less clearance than an already spread-out pool of juice.
    const margin = m.dry ? 0.108 : 0.073 + 0.032 * m.water - 0.033 * m.cohesion
    return 1 - margin * fall(age / 0.41)
  }
  const size = () => zoom() * scale
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const key = (p) => floor(13 + p.x / 0.19) + 26 * floor(13 + p.y / 0.19) + 676 * floor(1 + p.z / 0.19)
  function hash() {
    cells.fill(-1)
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        h = key(p)
      p.next = cells[h]
      cells[h] = i
      p.h = h
    }
  }
  function add(x, y, z, c, u = x, v = y, damage = 0) {
    const id = random()
    const p = {
      x,
      y,
      z,
      u,
      v,
      w: z,
      shear: 0,
      dyeX: 0,
      dyeY: 0,
      traction: 0,
      targetX: x,
      targetY: y,
      worked: 0,
      pressure: 0,
      roll: 0,
      crushed: 0,
      grit: 0,
      grade: 0,
      grain: id,
      reb: 0,
      ink: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      px: x,
      py: y,
      pz: z,
      damage,
      hot: 0,
      mix: 0,
      id,
      zone: c,
      flight: 0,
      delay: 0,
      ray: null,
      drop: 0,
      trailX: 0,
      trailY: 0,
      loose: false,
      h: 0,
      next: -1,
      layer: 0,
      level: 0,
      cap: false,
      side: 0,
      fan: 0,
      kx: 0,
      ky: 0,
      kz: 0,
      kick: 0,
    }
    P.push(p)
    return p
  }
  function join(start) {
    hash()
    for (let i = start; i < P.length; i++) {
      const p = P[i]
      for (const o of offsets)
        for (let j = cells[p.h + o]; j > i; j = P[j].next) {
          const q = P[j],
            d2 = (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2
          if (d2 < 0.0208 && d2 > 0.004) {
            const r = sqrt(d2)
            bonds.push({ a: p, b: q, r, orig: r })
          }
        }
    }
  }
  function prepare() {
    if (prepared) return
    prepared = true
    const insert = inserts[item]
    let column = 0
    for (const stamp of molds[item]) {
      const sample = insert[column++],
        depth = (sample >>> 8) / 1024,
        seam = (sample & 255) / 255
      const ij = stamp % 675,
        code = floor(stamp / 675),
        height = 2 + (code % 6),
        section = floor(code / 6)
      const row = floor(ij / 25) - 13,
        col = (ij % 25) - 12
      for (let k = 0; k < height; k++) {
        const level = k / (height - 1)
        const x = pitch * (col + (row & 1) * 0.5),
          y = pitch * (row * 0.866 + (k & 1) * 0.577),
          z = 0.071 + depth * level
        const p = add(x, y, z, zones.cells[section])
        p.layer = k
        p.cap = k === height - 1
        p.level = level
        p.seam = seam
        // Correlate the sizes of ice in one Blender column. A different
        // distribution at the interface lets a fold uncover fresh pieces.
        p.grade = 0.23 + 0.77 * fall(0.83 * p.id + 0.38 * seam + 0.22 * level - 0.26)
        grade(p)
        p.inner = level < seam
        // Rank the particles by signed distance to the actual Blender seam.
        // A tall lobe reaches the surface even before the first stroke.
        p.ink = 0.42 * level - seam + 0.13 * (p.u * p.u + p.v * p.v)
        p.support = 0.012 + 0.21 * (1 - p.level) ** 3

        bySection[section].push(p)
      }
    }
    // A filling is a second layer inside the first. A real fold carries
    // each particle's dye to its new position without a screen-space swirl.
    const ordered = P.slice()
    ordered.sort((a, b) => a.ink - b.ink)
    for (let j = 0; j < ordered.length; j++) ordered[j].ink = (j + 0.5) / ordered.length
    if ((m.mix || m.keys) && !m.dry) dye = makeDye(m.mix, m.ribbon, P, m.keys)
    join(0)
    for (const l of bonds) {
      const x = l.a.u - l.b.u,
        y = l.a.v - l.b.v
      const axial = abs(x) / (abs(x) + abs(y) + 0.001)
      const curve = item === 45 || item === 58 || item === 47 || item === 50 || item === 79
      const strand = item === 67 || item === 52 || item === 78
      const F = curve ? 0.61 + axial * 0.59 : strand ? 1.21 - 0.45 * axial : 1
      l.between = l.a.zone !== l.b.zone
      l.k = F * (l.between ? (item === 99 || item === 65 ? 0.33 : 0.64) : 1)
      l.interface = l.a.inner !== l.b.inner
      l.bridge = (l.a.layer === 0 || l.b.layer === 0) && l.between
    }
    for (const c of zones.cells) {
      const anchors = bySection[c.i].slice().sort((a, b) => dist2(a, c) - dist2(b, c))
      c.pin = anchors.slice(0, Math.min(9, anchors.length)).map((q) => P.indexOf(q))
    }
    version++
  }
  function dist2(p, c) {
    return (p.u * scale - c.x) ** 2 + (-p.v * scale - c.y) ** 2 - 0.00019 * p.layer
  }
  function follow(c) {
    if (!displaced || !c.pin) return [c.x, c.y]
    let dx = 0,
      dy = 0
    for (const i of c.pin) {
      const p = P[i]
      dx += p.x - p.u
      dy += (p.y - p.v) * ct + (p.z - p.w) * st
    }
    return [c.x + (dx * scale) / c.pin.length, c.y - (dy * scale) / c.pin.length]
  }
  function anchor(x, y) {
    if (!displaced) return [x, y]
    let dx = 0,
      dy = 0,
      w = 0
    for (const p of P) {
      const r = (p.u * scale - x) ** 2 + (p.v * scale + y) ** 2
      if (r > 0.006) continue
      const f = (1 - r / 0.006) ** 2 * (0.18 + 0.82 * p.level)
      dx += (p.x - p.u) * f
      dy += ((p.y - p.v) * ct + (p.z - p.w) * st) * f
      w += f
    }
    return w ? [x + (dx * scale) / w, y - (dy * scale) / w] : [x, y]
  }
  function nearest(x, y) {
    let id = null,
      best = 0.085 ** 2
    const s = size()
    for (const p of P) {
      const d = (p.x * s - x) ** 2 + ((offset - project(p)) * s - y) ** 2 - 0.00034 * p.z
      if (d < best) {
        best = d
        id = p
      }
    }
    return id
  }
  function start(id, x, y, skin = true) {
    const pin = nearest(x, y)
    // A touch on an isolated flake must not pull a distant part of the toy.
    if (!pin) {
      grip.delete(id)
      return
    }
    quiet = 0
    clearContact()
    const pivot = pin,
      pts = []
    const rad = 0.38 + 0.075 * strength + 0.055 * m.soft
    const exposed = pin.loose || final
    const compress =
      0.283 * (1 - Math.exp((-0.58 * strength * m.depth) / (exposed ? 1 : 0.82 + 0.18 * m.shellDepth)))
    for (const p of P) {
      const dist = hypot(p.x - pivot.x, (p.y - pivot.y) * ct + (p.z - pivot.z) * st)
      if (dist > rad * 1.65) continue
      const w = fall(1.24 - dist / rad)
      if (w <= 0) continue
      const w0 = w * (0.71 + 0.29 * p.level)
      pts.push({ p, dx: p.x - pivot.x, dy: project(p) - project(pivot), w: w0 })
      p.flight = 0
      p.delay = 0
      p.kick = 0
      p.ray = null
      if (skin) {
        const push = compress * w0
        const outward =
          push *
          (exposed ? 1.25 + 0.69 * m.glide : 0.84 + 0.35 * m.glide) *
          (m.dry || p.drop ? 1 : 0.24 + 0.76 * fall((p.z - 0.052) * 5.6))
        p.x += (p.x - pivot.x) * outward
        p.y += (p.y - pivot.y) * outward + push * st * 0.32
        p.z = max(0.057, p.z - push)
        p.vz -= push * 0.04
        p.hot = w
        if (exposed || p.damage > 0.12) {
          p.worked = clamp(p.worked + w * 0.089)
          if (p.loose) mill(p, push * 0.83)
        }
      }
    }
    grip.set(id, {
      x,
      y,
      downX: x,
      downY: y,
      pin: pivot,
      pts,
      exposed,
      ox: pivot.x - x / size(),
      oy: project(pivot) - offset + y / size(),
      travel: 0,
    })
    active = 0.83
    version++
  }
  function end(id) {
    const g = grip.get(id)
    quiet = 0
    if (g && !m.dry && !g.sweeping) {
      // Only the pressed material recoils. Never redirect an airborne jet.
      for (const { p, w } of g.pts)
        if (!p.kick && !p.delay && !p.flight) {
          p.vz += m.bounce * w * min(0.032, 0.011 + 0.16 * max(0, p.w - p.z))
          if (m.mode === 4 && p.loose) p.reb = max(p.reb, w * p.level)
          p.hot = max(p.hot, w)
        }
      active = max(active, 0.69)
    }
    if (g?.sweeping && m.mode === 4) {
      // The recoil starts at the last touch, not the down point.
      for (const p of contact)
        if (!p.flight && !p.delay) {
          p.vz += p.traction * min(0.046, 0.014 + 0.17 * max(0, p.w - p.z))
          p.reb = max(p.reb, p.traction)
        }
      active = max(active, 0.84)
    }
    clearContact()
    grip.delete(id)
  }
  function reset() {
    clearContact()
    grip.clear()
  }
  function pinToHand(g, gain) {
    if (!g.travel || g.sweeping || (!final && grip.size === 1)) return
    const x = g.x / size() + g.ox,
      y = offset - g.y / size() + g.oy
    for (const q of g.pts) {
      const p = q.p,
        w = q.w * gain
      p.x += (x + q.dx - p.x) * w
      p.y += ((y + q.dy - project(p)) * w) / ct
      p.vx *= 1 - w
      p.vy *= 1 - w
      p.z = clamp(p.z, 0.057, 1.52)
      p.x = clamp(p.x, -1.98, 1.98)
      p.y = clamp(p.y, -1.98, 1.98)
    }
    g.pin.x = clamp(x, -1.98, 1.98)
    g.pin.y = clamp((y - g.pin.z * st) / ct, -1.98, 1.98)
  }
  // Sweep across the current surface. A point stops receiving shear as
  // soon as the finger passes it. The base under intact skin stays put.
  function scour(x, y, sx, sy, step) {
    clearContact()
    const jelly = m.mode === 4,
      liquid = m.mode === 3
    const scoop = m.type === 'ice',
      shake = m.type === 'shake'
    const granular = liquid && m.grains > 0.27
    const thick = m.mode === 5 || m.mode === 2 || m.mode === 6 || granular
    const radius =
      0.254 +
      0.038 * m.soft +
      0.026 * strength +
      (granular ? 0.084 : liquid ? 0.031 : jelly ? 0.036 : 0.093 * m.cohesion) +
      (scoop ? 0.108 : shake ? 0.155 : thick ? 0.076 : 0) +
      (final && thick
        ? 0.055 + 0.073 * m.soft
        : final && jelly
          ? 0.114
          : final && m.mode === 7
            ? 0.085
            : 0)
    const range = radius * radius,
      thickBase = m.type === 'cream' || scoop
    const gripGain = m.dry
      ? 0.43
      : jelly
        ? 0.96
        : liquid
          ? 0.96 - 0.24 * m.water
          : m.mode === 6
            ? 1.01
            : 1.045
    const fold = m.fold * (final && jelly ? 1.36 : 1)
    const pressure = 0.31 + 0.3 * m.depth + 0.24 * m.cohesion
    const cut = step * clamp(4.15 / m.resistance, 2.8, 5.4)
    const ux = sx / step,
      uy = sy / step
    let fw = 0
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        a = p.x - x,
        b = project(p) - y,
        d2 = a * a + b * b
      if (d2 >= range) continue
      const radial = sqrt(d2) / radius
      const w = fall(1.21 - 1.24 * radial),
        core = fall(1.19 - 1.64 * radial)
      const top = p.level
      // A rolled-over lower layer can now be on top. Use the current
      // elevation for shear once the overlying shell has broken away.
      const exposed = fall((p.z - 0.056) * (shake ? 4.9 : 3.18))
      const film = thickBase ? 0.045 : shake ? 0.23 : m.mode === 6 ? 0.21 : 0.13
      // At the table the bottom layer slips much less than the exposed
      // material. It can flow back across a groove as the finger passes.
      // Free droplets and explicit two-finger separation stay independent.
      const low = p.loose && !p.drop && !p.ray && p.flight <= 0 ? fall((0.187 - p.z) * 8.4) : 0
      const skim = p.drop
        ? 0.87
        : thick && p.loose
          ? film +
            (1 - film) *
              fall((p.z - (thickBase ? 0.099 : 0.073)) * (shake ? 9.2 : thickBase ? 6.75 : 7.8)) *
              (0.54 + 0.46 * fall(p.level * 2.8))
          : 1 - low * (jelly ? 0.76 : 0.58 - 0.24 * m.water)
      const level = p.drop
        ? 0.97
        : p.loose && thick
          ? 0.075 + 0.16 * top + 0.765 * exposed
          : p.loose && jelly
            ? 0.17 + 0.83 * top
            : p.loose
              ? 0.31 + 0.69 * top
              : 0.035 + 0.965 * top
      if (dye) fw += w * w * level
      if (!p.loose) {
        p.damage = min(1, p.damage + cut * core * (0.72 + 0.37 * p.id) * level)
        // A stroke can keep peeling the upper material after it has
        // spent its three breaks. The supported bottom stays in place.
        if (!m.dry && top > 0.42 && p.damage > 0.61) {
          p.loose = true
          p.damage = 1
        }
      }
      const soft = clamp(0.38 + p.damage * 0.74 + 0.17 * p.mix)
      const work = step * w * level
      const along = (a * ux + b * uy) / radius,
        across = (b * ux - a * uy) / radius
      // Material rolls ahead and around each shoulder, leaving a
      // depression between them. Sliding friction carries the surface
      // faster than the core. Dragging backwards reverses the two banks.
      const grain = p.loose ? p.grit : 0
      const press = core * level * step * pressure
      if (grain) {
        mill(p, press * (0.53 + 0.47 * skim) + work * abs(across) * 0.27)
        p.roll += work * (across * 9.3 + 2.5 * (p.id - 0.5)) * (1 - p.crushed)
      }
      const edge = clamp(along, -0.56, 0.76)
      const curl = fall((p.z - 0.25) * 2.05) * m.cohesion
      const bank = thick ? fall(1.05 - abs(abs(across) - 0.51) * 3.15) : 0
      const lane = thick || (final && jelly) ? fall(1.13 - abs(across) * 2.68) : 0
      const roll = thick ? fall(1.06 - abs(along - 0.58) * 2.9) * fall(1.06 - abs(across) * 1.53) : 0
      // A rounded finger drives a shallow trough between two shoulders.
      // Lower material flows around the finger, upper material rolls over
      // the front. Mass is carried by the particles even during a reversal.
      const bankLift = bank * (scoop ? 0.74 : shake ? 0.53 : 0.64) + roll * (1.19 - 0.76 * exposed)
      const tuck = thick && p.loose ? fall(1 - abs(along + 0.41) * 2.98) * lane * skim : 0
      const lift =
        fold *
        work *
        soft *
        (0.18 + 0.82 * skim) *
        (1.52 * edge + 0.35 * abs(across) - 0.84 * curl * max(0, edge) + bankLift)
      const shear =
        w *
        soft *
        gripGain *
        (0.038 + 0.962 * skim) *
        (0.19 + 0.81 * level) *
        (1 - 0.45 * curl * max(0, edge) + 0.26 * lane + 0.26 * tuck - 0.38 * bank * max(0, along))
      const side =
        across *
        work *
        skim *
        (0.21 + 0.46 * fold * max(0, along) + lane * 1.37 + 0.12 * bank + roll * 0.85)
      // Uncrushed particles climb over their neighbours and roll around
      // the finger. Only the wet fraction slides straight through the lane.
      const ridge = grain * work * skim * (0.83 * roll + 0.62 * bank)
      const drift = grain * work * skim * across * (0.77 + 0.93 * max(0, along))
      const dz =
        lift +
        ridge -
        press * (liquid ? 1.08 - 0.49 * m.paste : jelly ? 0.74 : 0.68 + 0.48 * lane) +
        step * fold * tuck * 0.69
      const z0 = p.z
      p.z = clamp(p.z + dz, 0.057, 1.52)
      // Work in the same projected coordinates as the pointer. Height
      // changes cannot shift the tip sideways on a tilted mesh.
      const carried = shear * (1 - 0.31 * grain) * (1 + 0.17 * lane * skim + 0.16 * roll * m.cohesion)
      const load = press * (0.52 - 0.46 * low)
      const lateral = side + drift - across * low * work * fall(0.45 - along) * 0.87
      p.x += sx * carried - uy * lateral + a * load
      p.y += (sy * carried + ux * lateral + b * load - (p.z - z0) * st * 0.86) / ct
      p.hot = max(p.hot, w)
      p.mix = clamp(p.mix + work * (0.84 + m.plastic))
      if (thick && p.loose) p.shear = max(p.shear, w * skim * (0.31 + 0.69 * level))
      if (jelly && p.loose) p.shear = max(p.shear, w * (0.51 + 0.49 * level))
      if (p.drop && work > 0.0001) {
        const k = min(1, work * 8)
        const tx = p.trailX * (1 - k) + ux * k,
          ty = p.trailY * (1 - k) + uy * k
        const length = hypot(tx, ty)
        p.trailX = length > 0.001 ? tx / length : ux
        p.trailY = length > 0.001 ? ty / length : uy
      }
      if (p.loose || p.damage > 0.12) p.worked = clamp(p.worked + work * (0.78 - 0.3 * m.slush))
      if (jelly) p.reb = max(p.reb, w * level)
      if (w > 0.22) {
        p.flight = 0
        p.delay = 0
        p.kick = 0
        p.ray = null
      }
      if (!m.dry && w > 0.09 && (top > 0.31 || p.loose)) {
        // Respect material elasticity at the periphery. The drag is
        // applied once, even if several pointer events arrive per frame.
        const stick =
          fall(1.35 - 1.65 * radial) *
          (0.043 + 0.957 * skim) *
          (0.37 + 0.63 * level) *
          (0.97 - 0.43 * m.water)
        if (stick > 0.01) {
          p.traction = stick
          p.targetX = p.x
          p.targetY = project(p)
          contact.push(p)
        }
      }
      // The contacted film moves with the fingertip. The unpinned part
      // of a wet shoulder keeps a small amount of its tangential speed.
      const impulse = (0.055 + 0.124 * m.water + 0.085 * roll * (1 - m.solids)) * shear
      p.vx = p.vx * (1 - 0.72 * core) + sx * impulse
      p.vy = p.vy * (1 - 0.72 * core) + sy * impulse
      p.vz = p.vz * (1 - 0.7 * w) + edge * work * skim * (0.105 + 0.079 * fold)
    }
    if (dye && fw > 0.025) dye.fold(x, y, sx, sy, shake ? 1.22 : 0.39 + 0.61 * m.plastic, radius)
  }
  function travel(id, x, y) {
    const g = grip.get(id)
    if (!g) return
    const dx = x - g.x,
      dy = y - g.y,
      len = hypot(dx, dy)
    if (!len) return
    quiet = 0
    g.travel += len
    // Dense fillings sweep from first contact. A liquid bead or flake
    // can still be picked up first, then smeared into its next neighbour.
    if (grip.size === 1 && (!final || g.sweeping || g.travel > 0.122 || (!m.dry && !g.pin.drop))) {
      if (final && !g.sweeping) g.sweeping = true
      // Ignore hand tremor while charging. Include the initial contact
      // in the first sweep, even for a coalesced pointer event.
      if (!g.sweeping && hypot(x - g.downX, y - g.downY) < 0.008) {
        g.x = x
        g.y = y
        return
      }
      const k = size(),
        u = (g.sweeping ? g.x : g.downX) / k,
        v = offset - (g.sweeping ? g.y : g.downY) / k
      const du = x / k - u,
        dv = offset - y / k - v,
        dist = hypot(du, dv)
      if (!dist) return
      const n = max(1, ceil(dist / 0.054))
      for (let j = 0; j < n; j++)
        scour(u + (du * (j + 0.5)) / n, v + (dv * (j + 0.5)) / n, du / n, dv / n, dist / n)
      if (final && (g.travel < 0.122 || g.pin.drop)) {
        const a = g.pin
        a.x = a.targetX = clamp(x / k + g.ox, -1.97, 1.97)
        a.targetY = offset - y / k + g.oy
        a.y = (a.targetY - a.z * st) / ct
      }
      g.sweeping = scratched = true
      g.x = x
      g.y = y
    } else {
      // Two actual contacts can tear the body apart. After the burst,
      // loose pieces can be picked up and pushed together again.
      const n = max(1, ceil(len / 0.024))
      for (let j = 0; j < n; j++) {
        g.x += dx / n
        g.y += dy / n
        for (const q of g.pts) {
          const p = q.p
          p.x += (dx / n / size()) * q.w
          p.y -= ((dy / n / size()) * q.w) / ct
          p.worked = clamp(p.worked + (len / n) * q.w * 1.88)
          p.hot = max(p.hot, q.w)
          p.mix = min(1, p.mix + (len / n) * q.w * 2.3)
          const ahead = (dx * q.dx - dy * q.dy) / len
          const lift = g.exposed
            ? clamp(ahead * 3, -0.48, 0.71) - 0.12
            : min(1, abs(q.dx) + abs(q.dy)) * 0.26
          p.z = clamp(p.z + (len / n) * q.w * lift, 0.057, 1.52)
          p.flight = 0
          p.delay = 0
          p.kick = 0
          p.ray = null
        }
        pinToHand(g, 0.64)
      }
    }
    displaced = true
    active = 1.2
    version++
  }
  function impulse(x, y, amount) {
    quiet = 0
    const u = x / size(),
      v = offset - y / size()
    for (const p of P) {
      const d2 = (p.x - u) ** 2 + (project(p) - v) ** 2
      if (d2 > 0.109) continue
      const f = (1 - d2 / 0.109) ** 2 * amount
      p.z = clamp(p.z - 0.032 * f, 0.057, 1.52)
      p.vz -= 0.008 * f
      p.hot = max(p.hot, min(1, abs(f)))
    }
    active = max(active, 0.61)
    version++
  }
  // Invert the local displacement of the skin. Loose filling can move
  // far from its UVs, so it must never redirect a cut to its original lobe.
  function restAt(x, y) {
    if (!displaced) return [x, y]
    let dx = 0,
      dy = 0,
      w = 0
    for (const p of P) {
      if (p.loose || p.damage > 0.56) continue
      const ax = (p.x - p.u) * scale,
        ay = ((p.v - p.y) * ct + (p.w - p.z) * st) * scale
      const d2 = (x - p.u * scale - ax) ** 2 + (y + p.v * scale - ay) ** 2
      if (d2 > 0.0056) continue
      const f = (1 - d2 / 0.0056) ** 2 * (0.18 + 0.82 * p.level) * (1 - p.damage)
      dx += ax * f
      dy += ay * f
      w += f
    }
    const inv = 1 / max(w, 0.26, hypot(dx, dy) / 0.045)
    return [x - dx * inv, y - dy * inv]
  }
  // A dry centre comes apart along the model's column boundaries. Transfer
  // the exposed material position, seam, thickness and momentum to each
  // independently movable flake before the solid-particle pass takes over.
  function flakeOrigins(pieces) {
    for (const chip of pieces) {
      let best = Infinity,
        cap
      for (const p of P) {
        if (!p.cap) continue
        const d = (scale * p.u - chip.u) ** 2 + (scale * p.v + chip.v) ** 2
        if (d < best) {
          cap = p
          best = d
        }
      }
      if (!cap) continue
      chip.u = cap.u * scale
      chip.v = -cap.v * scale
      chip.x = 0.28 * chip.x + 0.72 * cap.x * scale
      chip.y = 0.28 * chip.y + 0.72 * (offset - project(cap)) * scale
      chip.depth = clamp((cap.w - 0.071) * 0.83, 0.09, 0.42)
      chip.seam = cap.seam
      const mass = 0.69 + 1.33 * chip.depth
      chip.vx = (chip.vx + cap.vx * 7.2) / mass
      chip.vy = (chip.vy - cap.vy * 7.2) / mass
      chip.spin /= mass
    }
  }
  // Locate pressure pockets in the shape the player has actually made.
  // Wet seams stretch before separating. Every jet uses existing material.
  function burstWave(u, v, dir) {
    const centers = [],
      jelly = m.mode === 4,
      fluid = m.mode === 3 || m.mode === 7
    const reach = clamp(sqrt(P.length / 1210), 0.57, 1)
    const n = Math.round((jelly ? 6 : fluid ? 10 : 8) * reach)
    const turn = Math.atan2(v, u) + random() - 0.5
    for (let i = 0; i < n; i++) {
      let point,
        score = -1
      for (let k = 0; k < 32; k++) {
        const p = P[floor(random() * P.length)]
        let nearest = 4
        for (const a of centers)
          nearest = min(nearest, (p.x - a.x) ** 2 + (p.y - a.y) ** 2 + 0.22 * (p.z - a.z) ** 2)
        const weight = nearest * (0.73 + 0.5 * random()) + 0.017 * random()
        if (weight > score) {
          score = weight
          point = p
        }
      }
      const { x, y, z } = point,
        dx = x - u,
        dy = project(point) - v
      let a = (hypot(dx, dy) < 0.17 ? turn + i * 2.4 : Math.atan2(dy, dx)) + 0.44 * (random() - 0.5)
      if (dir)
        a = Math.atan2(-dir[1], dir[0]) + (dx * dir[0] - dy * dir[1] > 0 ? 0 : Math.PI) + 0.36 * sin(a)
      // Bias the plume outward as well as away from the fingertip, so a
      // press on the last edge doesn't push every piece off the same side.
      const X = cos(a) + x * 0.88,
        Y = sin(a) + y * 0.88
      const f =
        (reach * (0.026 + 0.036 * random()) * (jelly ? 1.12 : fluid ? 0.97 : 1.05)) /
        max(0.76, hypot(X, Y))
      centers.push({
        x,
        y,
        z,
        vx: f * X,
        vy: f * Y,
        lift: (0.058 + 0.053 * random()) * (jelly ? 1.13 : fluid ? 0.89 : 1),
        spin: 0.083 * (random() - 0.5),
      })
    }
    const power = (0.34 + 0.66 * m.volume) * (0.82 + 0.18 * m.soft)
    // Only the crest of a soft filling becomes airborne. Its deeper layers
    // keep the folds connected. A torn edge rises on the two sides of the cut.
    const retain = clamp(0.15 + 0.79 * m.cohesion, 0, 0.94)
    const axis = dir ? [dir[0], -dir[1]] : null
    // Let a few large banks roll over each other as confinement ends.
    // The pressure field below applies a finite impulse, never a rest target.
    const churn =
      (m.type === 'shake' ? 1.34 : m.ribbon ? 0.96 : m.milk ? 0.79 : jelly ? 0.57 : 0.71) *
      (0.68 + 0.32 * m.volume)
    // After the shell goes, high corners of a thick filling fold into
    // the nearest bank. Apply this once around the current centre of mass.
    let cx = 0,
      cy = 0,
      meanRadius = 0
    const dairy = m.mode === 5 || m.type === 'mochi'
    if (dairy) {
      for (const p of P) {
        cx += p.x
        cy += p.y
      }
      cx /= P.length
      cy /= P.length
      for (const p of P) meanRadius += hypot(p.x - cx, p.y - cy)
      meanRadius = max(0.22, meanRadius / P.length)
    }
    for (const p of P) {
      const wx = p.x + 0.085 * sin(7 * p.y + 3.2 * p.z + turn) + 0.042 * cos(9 * p.x - 5 * p.z)
      const wy = p.y + 0.078 * cos(5.1 * p.x - 4 * p.z + turn) + 0.036 * sin(10 * p.y + 4 * p.z)
      let best = Infinity,
        k = 0
      for (let j = 0; j < n; j++) {
        const a = centers[j],
          d = (wx - a.x) ** 2 + (wy - a.y) ** 2 + 0.19 * (p.z - a.z) ** 2
        if (d < best) {
          k = j
          best = d
        }
      }
      const a = centers[k],
        dx = p.x - u,
        dy = project(p) - v,
        r = hypot(dx, dy),
        rz = clamp((p.z - 0.055) * 1.62)
      const factor = (0.66 + 0.34 * rz) * clamp(1.24 - r * 0.41, 0.5, 1.25)
      const inner = fall(1 - r * 1.65),
        angle = Math.atan2(dy, dx)
      const jet =
        p.cap && r > 0.23 && r < 0.68
          ? fall((sin(5 * angle + turn) + 0.2 * sin(11 * r) - 0.44) * 2.5)
          : 0
      const kick = (0.018 * (1 + inner) + 0.044 * jet) / (r + 0.055)
      p.kx = a.vx * factor + reach * (kick * dx - a.spin * (p.y - a.y))
      p.ky = a.vy * factor + reach * (kick * dy + a.spin * (p.x - a.x))
      p.kz =
        power *
        ((a.lift * (0.82 + 0.18 * rz) + inner * 0.037 + 0.031 * jet) * reach +
          0.013 * sin(5 * p.x + 6 * p.y + turn))
      p.fan = k
      if (r < 0.225 + 0.056 * sin(3 * angle + turn) + 0.042 * p.z) {
        p.fan = n
        p.kx = dx * 0.016 + 0.012 * cos(turn)
        p.ky = dy * 0.016 + 0.014 * sin(turn)
        p.kz = (0.135 + 0.031 * rz) * power
      }
      const skin = fall((p.level - 0.56) * 2.35)
      const impulse = fall(1.24 - r * 0.84)
      const free = skin * (0.52 + 0.48 * impulse) * (1 - 0.47 * retain)
      const stay = retain * (1 - free)
      const bed = fall((0.42 - p.level) * 2.5)
      const gain =
        (0.68 + 0.32 * m.volume) * (0.41 + 0.92 * free) * (1 - 0.68 * stay) * (1 - 0.64 * bed)
      p.kx *= gain
      p.ky *= gain
      const edge = fall((hypot(p.x, p.y) - 0.65) * 2.14)
      const ridge = sin(3 * angle + turn + 1.7 * r)
      const band = fall(1.26 - r * 0.71)
      const t = churn * (axis ? 0.35 : 1) * (0.38 + 0.62 * skin) * (1 - 0.72 * bed)
      const roll = t * (0.051 + 0.049 * ridge) * band
      const outward = t * (0.046 * ridge + 0.041 * inner - 0.019 * edge)
      p.kx += dx * outward - dy * roll
      p.ky += dy * outward + dx * roll
      p.kz += t * (0.066 + 0.049 * ridge) * band
      if (dairy) {
        const X = p.x - cx,
          Y = p.y - cy,
          R = hypot(X, Y) / meanRadius
        const over = fall((R - 1.19) * 1.83),
          rim = fall((R - 0.68) * 1.51)
        const spill = m.type === 'shake' ? 1 : m.type === 'frappe' ? 0.48 : 0.18
        const wave = sin(3 * Math.atan2(Y, X) + turn + 0.66 * R)
        const freeEdge = (axis ? 0.48 : 1) * (0.84 + 0.16 * skin)
        const push =
          freeEdge * ((0.001 + 0.016 * spill + 0.044 * wave) * rim - (0.145 - 0.014 * spill) * over)
        const sweep = freeEdge * rim * (0.028 + 0.027 * wave) * (1 - 0.69 * over)
        p.kx += X * push - Y * sweep
        p.ky += Y * push + X * sweep
        p.kz += freeEdge * (0.056 * over + 0.032 * rim * wave)
      }
      if (axis) {
        const along = dx * axis[0] + dy * axis[1]
        const push = clamp(along * 8, -1, 1) * impulse * (0.012 + 0.019 * free)
        p.kx += axis[0] * push
        p.ky += axis[1] * push
      }
      p.kz *= (0.16 + 0.97 * free) * (1 - 0.78 * bed)
      p.kz += impulse * 0.017 * retain * p.level
      p.fan = skin < 0.2 || stay > 0.5 ? -1 : p.fan
      p.flight = free > (m.ribbon ? 0.24 : 0.29) ? 0.24 + 0.2 * free : 0
      p.delay = max(0, r - 0.115) * 0.032 + 0.006 * p.id
      p.kick = 1
      p.damage = 1
      p.hot = 1
      p.loose = true
      p.mix = max(0.65, p.mix)
    }
  }
  function eject(x, y, radius, last, dir) {
    quiet = 0
    displaced = true
    for (const g of grip.values()) {
      g.exposed = true
      if (last) g.travel = 0
    }
    if (last) clearContact()
    final = last
    age = 0
    const u = x / size(),
      v = offset - y / size()
    if (last && !m.dry) {
      burstWave(u, v, dir)
      version++
      active = 2.1
      return
    }
    const big = last
      ? 1
      : m.dry
        ? 0.52
        : m.burst
          ? 0.64
          : m.shellDepth > 1
            ? 0.49
            : m.shellDepth > 0.8
              ? 0.47
              : 0.45
    const volume = m.volume
    const fanWidth = m.dry
      ? 1
      : (0.34 + 0.66 * volume) * (0.51 + 0.83 * m.water + 0.52 * (1 - m.cohesion))
    const rise = m.dry ? 1 : 0.54 + 0.94 * m.cohesion + 0.41 * m.bounce
    const angle = dir ? Math.atan2(-dir[1], dir[0]) : Math.atan2(-y, x)
    for (let i = 0; i < P.length; i++) {
      const p = P[i]
      const dx = p.x - u,
        dy = project(p) - v,
        dist = hypot(dx, dy)
      if (!last) {
        const reach = radius * (0.73 + 0.27 * p.level) * (0.92 + 0.16 * p.id)
        if (dist * scale > reach) continue
      }
      const direction = Math.atan2(p.y, p.x)
      const fan = Math.round((direction + 0.096 * sin(11 * p.y + 6 * p.x)) * 1.11) / 1.11
      const q = last ? fan + 0.12 * sin(4 * direction) : Math.atan2(dy, dx)
      const a = dir
        ? angle + (dx * dir[0] - dy * dir[1] > 0 ? 0 : Math.PI)
        : q + 0.18 * sin(p.u * 12 + p.v * 7)
      const radial = last ? 0.032 + 0.024 * cos(q * 5 + 0.7) : 0.022
      const force = big * (0.86 + 0.36 * p.id) * (0.75 + 0.44 * m.soft)
      const coat = clamp((p.w - 0.05) * 2.7, 0.13, 1)
      p.damage = 1
      p.hot = 1
      p.loose = true
      p.fan = fan
      const plug = last || m.dry ? 1 : p.level * (0.47 + 0.53 * p.level)
      p.delay = last ? min(0.12, dist * 0.046) : min(0.045, dist * 0.05)
      p.flight = last ? 0.48 : p.level > 0.64 ? 0.14 : 0
      p.vx = force * (cos(a) * radial + 0.011 * cos(angle)) * (0.38 + 0.62 * coat)
      p.vy = force * (sin(a) * radial + 0.011 * sin(angle)) * (0.38 + 0.62 * coat)
      p.vz = force * (0.054 + 0.034 * coat + 0.015 * sin(5 * q) + 0.014 * p.id)
      p.vx *= plug * fanWidth
      p.vy *= plug * fanWidth
      p.vz *= plug * volume * rise
      if (!last && !m.dry) {
        p.z = min(1.16, p.z + plug * (0.142 * volume - 0.052) * rise)
        p.mix = max(0.17, p.mix)
      }
      if (last) {
        const speed = 0.87 + 0.21 * cos(fan * 5)
        p.vx *= speed
        p.vy *= speed
        p.vz *= 0.88 + 0.21 * sin(3.4 * fan)
        p.mix = max(0.73, p.mix)
        if (dist < 0.21) {
          p.vx *= 0.34
          p.vy *= 0.34
          p.vz = 0.124 + 0.01 * coat
        }
      }
    }
    // Sever the loaded interface. Protect the neighboring lobes from the blast.
    for (let i = bonds.length - 1; i >= 0; i--) {
      const l = bonds[i]
      if (last && l.a.fan !== l.b.fan) remove(i)
      else if (l.a.loose !== l.b.loose) {
        if (!m.dry && (m.mode === 6 || l.bridge || min(l.a.level, l.b.level) < 0.54))
          l.k = max(0.66, l.k)
        else remove(i)
      }
    }
    version++
    active = 1.8
  }
  function remove(i) {
    bonds[i] = bonds[bonds.length - 1]
    bonds.pop()
  }
  function hit(x, y, looseOnly = false) {
    const u = x / size(),
      v = offset - y / size()
    for (const p of P)
      if ((!looseOnly || p.loose) && (p.x - u) ** 2 + (project(p) - v) ** 2 < 0.033) return true
    return false
  }
  // Choose the thinnest cross section between both fingertips. Cut local
  // bonds only, so rubbing the ends together can join them again.
  function tear(a, b) {
    if (!P.length) return
    torn = true
    const k = size(),
      cx = ((a.x + b.x) * 0.5) / k,
      cy = offset - ((a.y + b.y) * 0.5) / k
    const d = max(0.001, hypot(b.x - a.x, b.y - a.y)),
      ux = (b.x - a.x) / d,
      uy = (a.y - b.y) / d
    let best = Infinity,
      shift = 0
    for (let i = -3; i <= 3; i++) {
      const v = i * min(0.056, (0.09 * d) / k)
      let w = abs(v) * 88
      for (const p of P) {
        const x = p.x - cx,
          y = project(p) - cy
        if (abs(x * ux + y * uy - v) < 0.075 && abs(x * uy - y * ux) < 0.55) w += 1 - 0.6 * p.damage
      }
      if (w < best) {
        best = w
        shift = v
      }
    }
    for (const p of P) {
      const x = p.x - cx,
        y = project(p) - cy
      const u = x * ux + y * uy - shift,
        v = x * uy - y * ux
      const weight = fall(1.5 - abs(v) * 1.87) * fall(1.38 - abs(u) * 1.25)
      p.side = weight > 0.01 ? (u > 0 ? 1 : -1) : 0
      if (!p.side) continue
      const s = (0.101 + 0.178 * fall(1 - abs(u) * 1.49)) * weight * p.side * (m.mode === 6 ? 0.31 : 1)
      p.x += ux * s
      p.y += (uy * s) / ct
      p.vx += s * 0.119 * ux
      p.vy += s * 0.119 * uy
      if (abs(u) < 0.245) {
        p.damage = 1
        p.mix = 1
        p.hot = 1
      }
    }
    for (let j = bonds.length - 1; j >= 0; j--) {
      const l = bonds[j]
      if (l.a.side * l.b.side < 0 && (m.mode !== 6 || min(l.a.level, l.b.level) > 0.7)) remove(j)
    }
    active = 1.3
    version++
    return [(cx + shift * ux) * k, (offset - cy - shift * uy) * k]
  }
  function squeeze(a, load, step) {
    if (!a || load < 0.02) return
    const u = a.x / size(),
      v = offset - a.y / size()
    for (const p of P) {
      const dx = p.x - u,
        dy = project(p) - v,
        rr = dx * dx + dy * dy
      if (rr > 0.38 || p.flight > 0) continue
      const d = sqrt(rr),
        w = fall(1.16 - 3.34 * d) * load
      const press = max(0, p.z - 0.35 + 0.19 * m.soft)
      // A displaced ridge lifts at the free surface. Limit its extra
      // height by material depth so that holding still cannot pump up
      // a hollow ring from underneath the contact.
      const crest = m.dry ? 1 : p.level * p.level * fall((p.w + 0.23 - p.z) * 5.1)
      p.z +=
        ((m.mode === 5 ? 0.041 : m.mode === 3 ? 0.008 : 0.023) *
          load *
          load *
          fall(1 - abs(d - 0.38) * 6) *
          crest -
          min(0.034 + 0.026 * m.depth, 0.29 * press) * w) *
        step
      // Displace mainly the crown. Repeated pressure on the lowest
      // particles used to punch a hole right through the middle.
      const flatten =
        w * (0.024 + 0.06 * m.depth) * step * (m.dry ? 1 : 0.075 + 0.925 * fall((p.z - 0.079) * 5.1))
      p.x += dx * flatten
      p.y += dy * flatten
      if (p.loose) {
        p.worked = clamp(p.worked + w * 0.008 * step)
        if (p.grit) mill(p, 0.009 * w * step)
      }
    }
  }
  function solve(step, h) {
    const fluid = m.mode === 3 || m.mode === 7,
      jelly = m.mode === 4,
      string = m.mode === 6
    const elastic = m.rebound * (0.64 + 0.12 * m.hard)
    const plast = m.yieldRate * (0.56 + 0.44 * m.soft)
    const visc = Math.pow(m.dragLoss, step)
    const airborne = Math.pow(final ? 0.968 : 0.955, step),
      cool = Math.pow(0.93, step)
    const airLoss = Math.pow(fluid ? 0.877 : jelly ? 0.921 : 0.913, step)
    const rigidity = m.dry
      ? 0.34
      : clamp((0.145 + 0.031 * m.hard) * stiffness * (0.86 + 0.14 * m.shellDepth), 0.087, 0.363)
    const supportFloor = Math.pow(fluid ? 0.48 : 0.29, step)
    const limit = m.stretch * (0.93 + 0.07 * m.soft),
      bridgeLimit = max(3.65, limit)
    const shake = final && m.type === 'shake'
    const iceMix = final && m.type === 'frappe'
    const gravity =
      m.mode === 3
        ? 0.00126 + 0.00619 * m.water
        : m.mode === 5
          ? 0.00016 + 0.0028 * (1 - m.solids) ** 2 + (shake ? 0.00124 : iceMix ? 0.00091 : 0.00055)
          : m.mode === 7
            ? 0.00156
            : m.mode === 2
              ? 0.00026
              : 0.00083
    const bind = m.cohesion
    const planeHeight = shake ? 0.115 + 0.22 * m.solids : 0.118 + 0.3 * bind + 0.12 * m.solids
    const relaxPeak = m.mode === 5 ? 0.00037 + 0.028 * (1 - m.solids) ** 3 + (shake ? 0.013 : 0) : 0
    const release = m.mode === 4 ? 0.012 : m.mode === 7 ? 0.007 : 0
    const relax = Math.pow(0.937, step)
    const settle = m.mode === 3 ? 0.0045 + 0.027 * m.water : 0.018
    const waterGap = (0.114 - 0.018 * m.water + 0.009 * bind) * m.packing
    const packed = bagged(),
      s0 = size()
    const grit = m.grains
    const dough = m.mode === 5 || m.mode === 2 || string || grit > 0.27
    const supported = (scratched || displaced) && !final && !torn && grip.size < 2
    for (const p of P) {
      p.px = p.x
      p.py = p.y
      p.pz = p.z
      if (p.ray) continue
      if (p.delay > 0) {
        p.delay -= step / 60
        continue
      }
      const air = p.flight > 0
      if (p.kick > 0) {
        const f = min(p.kick, step / 2.16)
        p.kick -= f
        p.vx += p.kx * f
        p.vy += p.ky * f
        p.vz += p.kz * f
      }
      if (final && air) {
        if (p.flight < 0.44) {
          const loss = airLoss
          p.vx *= loss
          p.vy *= loss
        }
        if (
          (abs(p.x + p.vx * step) > 1.8 && p.x * p.vx > 0) ||
          (abs(p.x * s0) > 0.405 && p.x * s0 * p.vx > 0)
        )
          p.vx *= -0.35
        if (abs((offset - project(p)) * s0) > 0.382 && (offset - project(p)) * s0 * p.vy < 0)
          p.vy *= -0.34
        if (p.z + p.vz * step > 1.48 && p.vz > 0) p.vz *= -0.19
      }
      p.vz -= step * (air ? 0.0062 : gravity) * p.damage
      if (jelly && p.reb > 0.005 && !air && p.traction < 0.06) {
        // Let a dent overshoot and decay, including the detached gel.
        p.vz += step * m.bounce * p.reb * (0.052 + 0.014 * m.hard) * clamp(p.w - p.z, -0.19, 0.24)
        p.reb *= relax
      }
      if (!air && release && p.hot > 0.02 && !final && !torn && p.traction < 0.06) {
        p.vz += step * release * p.hot * (p.w - p.z)
      }
      p.x += p.vx * step
      p.y += p.vy * step
      p.z += p.vz * step
      p.hot *= cool
      if (air) {
        p.flight -= step / 60
        if (p.z < 0.058 && p.vz < 0) {
          if (p.vz < -0.035 && now - impact > 0.108 && !bagged()) {
            impact = now
            sound.detail?.(jelly ? 'rollDrop' : 'melt', 0.27)
          }
          p.flight = 0
          p.z = 0.058 - p.vz * m.bounce
          p.px = p.x - (p.x - p.px) * 0.36
          p.py = p.y - (p.y - p.py) * 0.36
        }
      }
    }
    if (h?.press) squeeze(h.a, h.load, step)
    hash()
    for (let rep = 0; rep < 2; rep++) {
      for (let i = bonds.length - 1; i >= 0; i--) {
        const l = bonds[i],
          a = l.a,
          b = l.b
        if (a.ray || b.ray) {
          remove(i)
          continue
        }
        const dx = b.x - a.x,
          dy = b.y - a.y,
          dz = b.z - a.z,
          d = sqrt(dx * dx + dy * dy + dz * dz) + 0.000001
        const damage = max(a.damage, b.damage)
        const seam = final && !m.dry && a.fan !== b.fan && a.fan >= 0 && b.fan >= 0 && age < 0.365
        if (seam && d > l.orig * (jelly ? 1.32 : fluid ? 1.13 : 1.19)) {
          remove(i)
          continue
        }
        const base =
          final &&
          !m.dry &&
          a.flight <= 0 &&
          b.flight <= 0 &&
          !a.drop &&
          !b.drop &&
          ((a.z < 0.19 && b.z < 0.19) || (!a.layer && !b.layer)) &&
          a.side * b.side >= 0
        if (
          d >
          l.orig * (l.bridge && !final && !m.dry ? bridgeLimit : base ? max(2.55, limit) : limit)
        ) {
          remove(i)
          a.damage = max(0.39, a.damage)
          b.damage = max(0.39, b.damage)
          continue
        }
        const strain = d - l.r
        if (
          !rep &&
          damage > 0.14 &&
          a.flight <= 0 &&
          b.flight <= 0 &&
          abs(strain) > l.orig * (jelly ? 0.153 : fluid ? 0.026 : 0.065)
        )
          l.r = clamp(
            l.r + (plast + (jelly ? 0.34 * max(a.shear, b.shear) : 0)) * strain * step * damage,
            l.orig * 0.834,
            l.orig * (string ? 2.42 : m.mode === 2 ? 1.62 : 1.34),
          )
        const k = seam
          ? 0.005
          : a.flight > 0 && b.flight > 0
            ? final
              ? elastic
              : 0.13 + 0.35 * elastic
            : rigidity + (elastic - rigidity) * damage
        const sliding = max(a.traction, b.traction)
        const yielding = max(a.shear, b.shear)
        if (yielding > 0.38 && d > l.orig * (1.97 - 0.49 * yielding) && !string && !base) {
          remove(i)
          continue
        }
        const gelSlip =
          jelly && final ? max(l.between ? 0.79 : 0.14, 0.66 * max(a.worked, b.worked)) : 0
        const slip = max(
          0.75 * yielding,
          gelSlip,
          l.interface ? damage * (m.dry ? 0.46 : m.ribbon ? 0.38 : 0.16) : 0,
        )
        const recovery = base && strain > 0 ? (0.051 + 0.065 * bind) * fall((d - 0.123) * 11) : 0
        const f = (((k * l.k * (1 - slip) + recovery) * strain) / d) * (1 - 0.7 * sliding)
        a.x += dx * f
        a.y += dy * f
        a.z += dz * f
        b.x -= dx * f
        b.y -= dy * f
        b.z -= dz * f
      }
      if (rep === 0)
        for (let i = 0; i < P.length; i++) {
          const a = P[i]
          if (a.ray || (a.damage < 0.015 && a.hot < 0.05)) continue
          for (let ix = 0; ix < 27; ix++)
            for (let j = cells[a.h + offsets[ix]]; j >= 0; j = P[j].next) {
              const b = P[j]
              if (b.ray || (j <= i && (b.damage >= 0.015 || b.hot >= 0.05 || j === i))) continue
              const dx = b.x - a.x,
                dy = b.y - a.y,
                dz = b.z - a.z,
                d2 = dx * dx + dy * dy + dz * dz
              if (d2 > 0.034225 || d2 < 1e-8) continue
              const d = sqrt(d2)
              // Fold returned droplets back into the volume at first contact.
              const gapContact = 0.139
              if (a.drop && b.loose && !a.ray && d < gapContact) a.drop = 0
              if (b.drop && a.loose && !b.ray && d < gapContact) b.drop = 0
              const grains =
                grit && a.loose && b.loose && a.flight <= 0 && b.flight <= 0
                  ? 0.5 * (a.grit + b.grit)
                  : 0
              const gap = a.loose && b.loose ? waterGap + 0.021 * grains : 0.114
              if (d >= gap && (a.damage <= 0.27 || b.damage <= 0.27 || a.flight > 0 || b.flight > 0))
                continue
              if (d >= gap + 0.05) continue
              // Attraction and repulsion must both go to zero at the same
              // separation. A finite jump here made neighbours trade places
              // even in a cold, stationary scoop. Fade at the search radius too.
              const separation = d - gap
              const returnFlow =
                final && a.side * b.side >= 0 && a.z < 0.18 && b.z < 0.18 ? 0.012 + 0.006 * m.water : 0
              const f =
                separation < 0
                  ? (separation * 0.444) / d
                  : (0.004 + 0.051 * bind * bind + 0.004 * m.water + returnFlow) *
                    fall(separation * 74) *
                    fall((0.05 - separation) * 31) *
                    fall((0.185 - d) * 60)
              if (separation < 0.019 && a.loose && b.loose && a.flight <= 0 && b.flight <= 0) {
                // Dissipate relative motion, preserving the pair's mean velocity.
                const viscous =
                  (0.009 + 0.033 * bind) *
                  (1 - max(a.traction, b.traction)) *
                  fall((0.019 - separation) * 56)
                const tx = (dx - (b.px - a.px)) * viscous,
                  ty = (dy - (b.py - a.py)) * viscous,
                  tz = (dz - (b.pz - a.pz)) * viscous
                a.x += tx
                a.y += ty
                a.z += tz
                b.x -= tx
                b.y -= ty
                b.z -= tz
              }
              // Position based Coulomb friction at a loaded grain contact.
              // Project relative movement onto the tangent and cap the opposing
              // displacement by the normal correction. No rest-position spring.
              if (grains > 0.045 && d < gap) {
                const u = dx - (b.px - a.px),
                  v = dy - (b.py - a.py),
                  w = dz - (b.pz - a.pz)
                const along = (u * dx + v * dy + w * dz) / d2
                const tx = u - along * dx,
                  ty = v - along * dy,
                  tz = w - along * dz
                const slip = sqrt(tx * tx + ty * ty + 1e-10)
                const mu = min(0.37 * grains, ((gap - d) * grains * (0.54 + 0.32 * m.solids)) / slip)
                a.x += tx * mu
                a.y += ty * mu
                a.z += tz * mu
                b.x -= tx * mu
                b.y -= ty * mu
                b.z -= tz * mu
              }
              a.x += dx * f
              a.y += dy * f
              a.z += dz * f
              b.x -= dx * f
              b.y -= dy * f
              b.z -= dz * f
            }
        }
      if (contact.length) followStroke()
      for (const p of P) {
        // Only undamaged material has static friction. Released pulp can
        // spread outside the old silhouette without a circular boundary.
        // Resist lateral slip at the table only. The contact force uses
        // this step's displacement and never refers to the old mold.
        if (dough && p.loose && p.flight <= 0 && p.delay <= 0 && p.pz < 0.19) {
          const stick =
            fall((0.19 - p.pz) * 9.3) *
            (0.53 + 0.36 * bind) *
            (1 - p.traction) *
            (1 - (m.type === 'cream' || m.type === 'ice' ? 0.18 : 0.59) * p.shear)
          p.x += stick * (p.px - p.x)
          p.y += stick * (p.py - p.y)
          if (p.z > p.pz) p.z -= stick * (p.z - p.pz) * 0.64
        }
        if (fluid && p.loose && p.flight <= 0 && p.delay <= 0) {
          // Flow down and out as the crest lands. Do not flatten clay or sugar.
          // The watery fraction levels first. Crushed grains lose the
          // extra support that lets a fresh ridge keep its shape.
          const grain = p.grit
          p.z -= max(0, p.z - (0.092 + 0.148 * m.paste + 0.102 * grain)) * settle * step
        }
        if (relaxPeak && p.loose && p.flight <= 0 && !p.traction) {
          p.z -= max(0, p.z - planeHeight) * relaxPeak * step
          if (iceMix) p.z -= max(0, p.z - 0.225) * (0.32 * p.worked + 0.68 * p.crushed) * 0.022 * step
        }
        if (supported && !p.loose && p.damage < 0.42 && p.flight <= 0) {
          const support = (1 - p.damage / 0.42) * p.support
          p.x += (p.u - p.x) * support
          p.y += (p.v - p.y) * support
        }
        // The package seam is a physical constraint only while wrapped.
        // Outside it, limit individual strays to the table around the active grip.
        if (!packed && m.water && p.loose && p.flight <= 0 && !p.drop) {
          // A thinning liquid edge slows before it reaches the safety bounds.
          // This is local drag on the outer fringe, never a tether on a grip.
          const r2 = p.x * p.x + p.y * p.y
          if (r2 > 1.12 && p.hot < 0.08) {
            const drag = min(0.006, (r2 - 1.12) ** 2 * 0.008) * step * m.water
            p.x -= drag * p.x
            p.y -= drag * p.y
          }
        }
        if (packed) {
          p.x = clamp(p.x, -1.046, 1.046)
          p.y = clamp(p.y, -1.058, 1.058)
        } else {
          p.x = clamp(p.x, -1.98, 1.98)
          p.y = clamp(p.y, -1.99, 1.99)
        }
        p.z = clamp(p.z, 0.057, 1.52)
        if (!packed) {
          const screen = (offset - project(p)) * s0
          const bound = clamp(screen, -0.422, 0.43)
          if (bound !== screen) p.y += (screen - bound) / ct / s0
          p.y = clamp(p.y, -1.99, 1.99)
        }
      }
    }
    for (const g of grip.values()) pinToHand(g, 0.82)
    // Suppress residual contact noise once the pressure has dissipated.
    // This acts only on the unused part of the time step, never on the
    // finger displacement, jet or the initial recoil.
    const still = final && age > 0.8 && quiet > 0.14
    const decay = still ? fall((quiet - 0.14) / (fluid ? 0.63 : jelly ? 0.55 : 0.42)) : 0
    for (const p of P) {
      if (p.delay > 0 || p.ray) continue
      p.shear *= cool
      if (decay && p.flight <= 0 && !p.kick) {
        const dx = p.x - p.px,
          dy = p.y - p.py,
          dz = p.z - p.pz
        const rest = decay * fall(1.25 - (dx * dx + dy * dy + dz * dz) * 10600)
        p.x -= dx * rest
        p.y -= dy * rest
        p.z -= dz * rest
      }
      const f =
        ((p.flight > 0 ? airborne : p.z < 0.059 ? supportFloor : visc) * (1 - 0.68 * p.traction)) / step
      p.vx = clamp((p.x - p.px) * f, -0.123, 0.123)
      p.vy = clamp((p.y - p.py) * f, -0.123, 0.123)
      p.vz = clamp((p.z - p.pz) * f, -0.126, 0.126)
    }
  }
  function tick(dt, h) {
    if (!P.length) return false
    now += dt
    age += dt
    quiet += dt
    if (active <= 0 && !h?.press) return false
    if (crunch > 0) {
      if (crunch > 0.78 && grip.size && now - lastCrush > 0.116) {
        sound.detail?.('powder' + variant, min(0.37, 0.13 + crunch * 0.049) * (bagged() ? 0.72 : 1))
        variant = (variant + 1) % 3
        lastCrush = now
      }
      crunch = 0
    }
    const wasSpraying = spray.samples.length > 0
    const spraying = spray.tick(dt, size())
    active -= dt
    acc = min(0.05, acc + dt)
    if (acc >= 0.0075) {
      const n = acc > 0.038 ? 3 : acc > 0.024 ? 2 : 1
      for (let i = 0; i < n; i++) solve((acc * 60) / n, h)
      if (dye) dye.advance()
      acc = 0
      version++
    } else if (spraying || wasSpraying) version++
    return true
  }
  function tint() {
    for (const p of P) grade(p)
    if (m.dry) spray.clear()
    if (!(m.mix || m.keys) || m.dry) dye = null
    else if (dye?.fraction !== m.mix || dye?.ribbon !== m.ribbon)
      dye = makeDye(m.mix, m.ribbon, P, m.keys)
    prepare()
    version++
  }
  prepare()
  return {
    size,
    tear,
    spurt,
    get dye() {
      return dye
    },
    plume: spray.samples,
    restAt,
    flakeOrigins,
    grip,
    follow,
    nearest,
    anchor,
    impulse,
    points: P,
    bonds,
    hit,
    start,
    end,
    reset,
    travel,
    eject,
    tick,
    tint,
    get version() {
      return version
    },
    get age() {
      return age
    },
    get final() {
      return final
    },
  }
}
