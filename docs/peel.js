import { clamp, onToy } from './catalog.js'

// Join the two copies of each Voronoi seam in rest space. The printed toy
// remains continuous underneath. A crack follows bonds that can later detach.
const networks = new WeakMap()
export function network(cells, item) {
  if (networks.has(cells)) return networks.get(cells)
  const nodes = new Map(),
    faces = new Map()
  function node([x, y]) {
    const key = Math.round(x * 100000) * 200003 + Math.round(y * 100000)
    let v = nodes.get(key)
    if (!v) {
      v = { x, y, edges: [] }
      nodes.set(key, v)
    }
    return v
  }
  for (const cell of cells) {
    if (!onToy(item, cell.x, cell.y)) continue
    const loop = cell.poly.map(node)
    faces.set(cell, loop)
    for (let k = 0; k < loop.length; k++) {
      const a = loop[k],
        b = loop[(k + 1) % loop.length]
      if (a === b) continue
      const found = a.edges.find((e) => e.to === b)
      if (found) {
        found.faces.push(cell)
        continue
      }
      const owners = [cell]
      a.edges.push({ to: b, faces: owners })
      b.edges.push({ to: a, faces: owners })
    }
  }
  networks.set(cells, faces)
  return faces
}

export function fractures(wear, item, cell, power) {
  const loop = network(wear.cells, item).get(cell)
  if (!loop) return []
  const visited = new Set(loop)
  const roots = []
  for (const a of loop)
    for (const e of a.edges) {
      if (e.faces.length !== 2 || e.faces.includes(cell) || e.faces.some((c) => c.chipped)) continue
      const angle = Math.atan2(a.y - cell.y, a.x - cell.x)
      roots.push({ a, e, angle })
    }
  const cracks = []
  // Start on opposed sides of the opening. Prefer continuing the direction
  // of travel, with a bias towards weaker, more heavily loaded bonds.
  let direction = cell.r * 6.283
  const count = Math.min(roots.length, cell.r > 0.55 ? 4 : 3)
  for (let j = 0; j < count; j++) {
    roots.sort((a, b) => Math.cos(b.angle - direction) - Math.cos(a.angle - direction))
    let { a, e, angle } = roots.shift()
    direction = angle + 2.4
    let vx = Math.cos(angle),
      vy = Math.sin(angle)
    let length = 0
    const reach =
      (0.081 + 0.059 * ((cell.r * 9 + j * 0.618) % 1)) * clamp(0.84 + power * 0.18, 0.9, 1.36)
    for (let k = 0; k < 10 && e && length < reach; k++) {
      const b = e.to
      if (visited.has(b)) break
      const dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy)
      if (d < 1e-7) break
      const end = Math.min(d, reach - length)
      cracks.push({
        a: { x: a.x, y: a.y },
        b: { x: b.x, y: b.y },
        faces: e.faces,
        along: end / d,
        width: 1 - (0.79 * length) / reach,
        tip: 1 - (0.79 * (length + end)) / reach,
      })
      length += d
      visited.add(b)
      vx = 0.34 * vx + (0.66 * dx) / d
      vy = 0.34 * vy + (0.66 * dy) / d
      a = b
      e = null
      let best = -0.18
      for (const next of b.edges) {
        if (next.faces.length !== 2 || visited.has(next.to) || next.faces.some((o) => o.chipped))
          continue
        const x = next.to.x - b.x,
          y = next.to.y - b.y
        const [p, q] = next.faces
        const score =
          (vx * x + vy * y) / Math.hypot(x, y) +
          0.14 * Math.min(2, p.v / p.t + q.v / q.t) -
          0.08 * (p.t + q.t)
        if (score > best) {
          e = next
          best = score
        }
      }
    }
  }
  return cracks
}

// The fan stays welded during flight. Each triangle is part of exactly one flake.
export function triangleArea(cell, i) {
  const a = cell.poly[i],
    b = cell.poly[(i + 1) % cell.poly.length]
  return ((a[0] - cell.x) * (b[1] - cell.y) - (b[0] - cell.x) * (a[1] - cell.y)) * 0.5
}
const fract = (x) => x - Math.floor(x)
// One impact frees a cluster of adjoining cells. The pressure is applied
// just once even if several bonds break. Each polygon still flies on its own.
export function liftCluster(wear, item, cell, t, force, bag, stroke = false) {
  if (!cell || cell.chipped) return
  const loop = network(wear.cells, item).get(cell)
  if (!loop) return
  const near = new Set()
  for (const v of loop)
    for (const e of v.edges)
      if (e.faces.includes(cell)) {
        for (const other of e.faces) if (other !== cell && !other.chipped) near.add(other)
      }
  const bias = (c) => c.v / c.t + 0.36 * c.r
  const options = [...near].sort((a, b) => bias(b) - bias(a))
  const count = stroke ? 1 : 2 + Number(cell.r > 0.26) + Number(cell.r > 0.82 || force > 1.35)
  const first = detach(wear, item, cell, t, force, bag)
  for (let j = 1; j < count && j <= options.length; j++) {
    detach(wear, item, options[j - 1], t, force, bag, null, 11 * j)
  }
  return first
}

function settle(shards, item, u, v, r, seed, bag, blast) {
  const limit = (bag ? 0.375 : 0.427) - r
  let best = Infinity,
    tx,
    ty
  const angle = blast ? Math.atan2(v - blast[1], u - blast[0]) : Math.PI * 0.5 + (seed - 0.5) * 2.7
  // A light touch sends flakes mainly down the slope. The final wave
  // throws them in every direction. Prefer a clear spot near that ray.
  for (let i = 0; i < 15; i++) {
    const a = angle + (i === 0 ? 0 : (fract(seed + i * 0.618034) - 0.5) * (blast ? 1.7 : 3.4))
    const b = fract(seed * 67 + i * 0.38197 + i * i * 0.081)
    const d = (blast ? 0.27 + 0.7 * b : 0.51 + 0.48 * b) * limit
    const x = clamp((blast ? u * 0.82 : u * 0.75) + Math.cos(a) * d, -limit, limit)
    const y = clamp((blast ? v * 0.85 : v * 0.32 + 0.095) + Math.sin(a) * d, -limit, limit)
    let cost = 0.018 * Math.abs(x - u) + 0.0009 * i
    if (onToy(item, x, y)) cost += blast ? 0.022 : 0.067
    if (cost >= best) continue
    for (const q of shards) {
      const rr = q.radius + r,
        dx = x - (q.u + q.dx),
        dy = y - (q.v + q.dy)
      if (dx * dx + dy * dy < rr * rr) {
        cost += 0.13 * (1 - (dx * dx + dy * dy) / (rr * rr))
        if (cost >= best) break
      }
    }
    if (cost < best) {
      tx = x
      ty = y
      best = cost
    }
  }
  return [tx - u, ty - v]
}

export function detach(wear, item, cell, t, force, bag, blast = null, delay = 0) {
  if (!cell || cell.chipped) return
  cell.chipped = true
  if (blast) cell.liftAt = t + delay
  cell.v = Math.max(cell.v, cell.t * 0.98)
  const cracks = wear.released ? [] : fractures(wear, item, cell, force)
  const n = cell.poly.length
  // The record is shared by the cutout and the moving flake. Its vertices
  // and texture coordinates always come from the same polygon.
  let area = 0,
    sx = 0,
    sy = 0
  for (let j = 0; j < n; j++) {
    const a = cell.poly[j],
      b = cell.poly[(j + 1) % n],
      w = triangleArea(cell, j)
    area += w
    sx += (w * (a[0] + b[0] + cell.x)) / 3
    sy += (w * (a[1] + b[1] + cell.y)) / 3
  }
  const u = area > 1e-8 ? sx / area : cell.x,
    v = area > 1e-8 ? sy / area : cell.y
  const seed = fract(cell.r * 53.72 + cell.x * 17.6 + cell.y * 4.3)
  const radius = clamp(Math.sqrt(area / Math.PI), 0.008, 0.055)
  const [dx, dy] = settle(wear.shards, item, u, v, radius, seed, bag, blast)
  const life = blast
    ? 0.43 + 0.163 * seed
    : clamp(0.29 + 0.16 * Math.abs(v) + 0.143 * seed + 0.07 * Math.abs(dx), 0.31, 0.53)
  const chip = {
    cell,
    cracks,
    area,
    t,
    start: 0,
    end: n,
    u,
    v,
    radius,
    life,
    dx,
    dy,
    seed,
    delay: blast ? delay : 32 + delay,
    blast: !!blast,
    rot: 0,
    spin: (dx >= 0 ? 1 : -1) * (2.1 + seed * 4.23) * (blast ? 1.81 : 1),
  }
  wear.faceCount = (wear.faceCount || 0) + n
  wear.chips.push(chip)
  wear.shards.push(chip)
  return chip
}

// Cracks belong to intact bonds for the lifetime of this shell. A press
// elsewhere must never fade them. Drop a seam only when its support breaks.
export function eachSeam(wear, visit) {
  if (wear.released) return
  for (const c of wear.scores || []) {
    const { cracks, t } = c
    for (const s of cracks) {
      if (s.faces.some((f) => f.chipped)) continue
      const { a, b, along } = s
      if (s.width < 0.87 - 0.75 * c.load) continue
      visit(
        a.x,
        a.y,
        a.x + (b.x - a.x) * along,
        a.y + (b.y - a.y) * along,
        s.width,
        s.tip,
        0.3 + 0.69 * c.load,
        t,
      )
    }
  }
  for (const chip of wear.chips) {
    for (const s of chip.cracks) {
      if (s.faces.some((f) => f.chipped)) continue
      const { a, b, along } = s
      visit(a.x, a.y, a.x + (b.x - a.x) * along, a.y + (b.y - a.y) * along, s.width, s.tip, 1, chip.t)
    }
  }
}
