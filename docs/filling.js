import { clamp, dist } from './catalog.js'

import { contain } from './pouchSpace.js'

// Each moving piece carries a patch of the original surface, its own mass,
// rotation and colour. The fluid between pieces is rendered separately.
export function release(tear, item, amount, material, fruit, surprise, bagged) {
  const { kind, thread: strand, drag } = material
  const wet = kind === 'drink' || kind === 'pulp'
  const count = fruit ? (item === 7 ? 13 : 5) * fruit.length : material.count
  const mass = []
  const [cx, cy] = tear.mid
  for (let j = 0; j < count; j++) {
    const seed = (tear.seeds[j % 24] + j * 0.61803) % 1,
      angle = j * 2.39996 + seed * 0.81
    const [u, v, r] = fruit ? fruit[j % fruit.length] : [cx, cy, 1]
    const side = j % 2 ? 1 : -1
    const radius = fruit ? r * (item === 7 ? 0.298 : 0.385) : material.radius * Math.sqrt(amount)
    const spread = fruit ? r * (0.23 + 0.58 * seed) : material.spread * Math.sqrt(0.09 + 0.91 * seed)
    const size = (tear.seeds[(j * 5 + 3) % 24] + j * 0.179) % 1
    const dx = Math.cos(angle) * spread,
      dy = Math.sin(angle) * spread
    const speed = (wet ? 3.26 : 3.92) * (0.73 + 0.27 * seed)
    const x = u + dx * 0.5,
      y = v + dy * 0.51
    const a = {
      x,
      y,
      u: u + dx,
      v: v + dy,
      rot: angle,
      spin: (seed - 0.5) * 18,
      seed,
      vx: dx * speed + (tear.split ? tear.dir[0] * side * 0.58 : 0),
      vy: dy * speed + 0.079 + (tear.split ? tear.dir[1] * side * 0.58 : 0),
      r: radius * (0.62 + 0.69 * size),
      pigment: fruit
        ? j % fruit.length === surprise
          ? 1
          : 0.015
        : j % 4 === 1
          ? 0.91
          : 0.028 + seed * 0.2,
    }
    if (item === 4 && !tear.split) {
      a.vx *= 0.42
      a.vy *= 0.42
    }
    if (item === 66 || item === 60 || item === 68 || item === 46) {
      a.lag = (j % 6) * 0.046
      if (item === 66 || item === 60) a.vy -= 0.48 + seed * 0.77
    }
    // Three surviving ice corners move with the same mass the player pushes.
    if (item === 54 && kind === 'ice' && j < 3) {
      a.floe = true
      a.r = 0.062 + 0.009 * seed
      a.x = (j - 1) * 0.143 + cx * 0.14
      a.y = (j === 1 ? -0.12 : 0.052) + cy * 0.15
      a.vx = (j - 1) * 0.26
      a.vy = j === 1 ? -0.26 : 0.32
      a.spin *= 0.48
    }
    if (material.candies && j < 5) {
      a.lag = 0.055 + 0.048 * j
      a.candy = true
      a.r = 0.052
      a.rot = (seed - 0.5) * 0.96
      a.spin *= 0.41
      const theta = j * 1.256637 + tear.seeds[3] * 0.45
      const tx = Math.cos(theta) * 0.148,
        ty = Math.sin(theta) * 0.134
      a.x = clamp(u, -0.16, item === 27 ? 0.065 : 0.16) + tx * 0.51
      a.y = clamp(v, -0.13, 0.15) + ty * 0.51 + 0.04
      a.vx += tx * 1.84 - (item === 27 ? 0.22 : 0)
      a.vy += ty * 1.84
    }
    if (bagged) contain(a)
    mass.push(a)
  }
  return {
    mass,
    wet,
    drag,
    strand,
    bagged,
    kind,
    age: 0,
    settled: 0,
    energy: 2,
    mix: 0,
    open: tear.split ? 1 : 0,
    reunited: false,
  }
}
export function candyHeight(pool, p) {
  return (
    Math.sin(Math.PI * clamp((pool.age - (p.lag || 0)) / (0.33 + p.seed * 0.12))) *
    (0.03 + p.seed * 0.067)
  )
}
export function stir(pool, x, y, dx, dy, press) {
  let any = false
  const reach = pool.wet ? 0.192 : 0.235
  const gain = 0.94 + 0.22 * pool.strand
  for (const p of pool.mass) {
    const d = dist(x, y, p.x, p.y)
    if (d > reach) continue
    const weight = 1 - d / reach
    const q = weight * weight
    if (press) {
      const f = q * 4.6
      p.vx += (p.x - x) * f
      p.vy += (p.y - y) * f
    } else {
      p.x = clamp(p.x + dx * gain * weight, -0.397, 0.397)
      p.y = clamp(p.y + dy * gain * weight, -0.41, 0.41)
      p.vx += dx * 2 * q
      p.vy += dy * 2 * q
    }
    p.spin += (dx * (p.y - y) - dy * (p.x - x)) * 710
    if (pool.bagged) contain(p)
    any = true
  }
  if (any) {
    pool.energy = 1
    pool.settled = 0
    pool.mix = clamp(pool.mix + Math.hypot(dx, dy) * 0.35)
  }
}
export function stepPool(pool, dt) {
  pool.age += dt
  pool.settled += dt
  if (pool.settled > 2.35 || (pool.energy < 0.0014 && pool.age > 1)) return false
  const ps = pool.mass
  const resist = Math.exp(-pool.drag * dt)
  let energy = 0
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i]
    if (a.lag > pool.age) continue
    for (let j = i + 1; j < ps.length; j++) {
      const b = ps[j]
      if (b.lag > pool.age) continue
      const dx = b.x - a.x,
        dy = b.y - a.y,
        len = dx * dx + dy * dy
      const rest = (a.r + b.r) * (pool.strand ? 0.54 : pool.kind === 'drink' ? 0.45 : 0.91)
      if (len > rest * rest * 3.61) continue
      const d = Math.sqrt(len) + 0.0001
      if (
        a.floe &&
        b.floe &&
        d < rest &&
        pool.age > 0.45 &&
        (a.vx - b.vx) * dx + (a.vy - b.vy) * dy > 0.045 * d
      ) {
        pool.iceContact = true
      }
      const k = dt * clamp((d - rest) / d, -1.6, 0.48) * (d < rest ? 39 : pool.strand * 4.7)
      a.vx += dx * k
      a.vy += dy * k
      b.vx -= dx * k
      b.vy -= dy * k
      if (d < rest * 1.17 && pool.mix > 0) {
        const tint = (b.pigment - a.pigment) * dt * 0.34 * pool.mix
        a.pigment += tint
        b.pigment -= tint
      }
    }
    a.vx = clamp(a.vx * resist, -1.7, 1.7)
    a.vy = clamp(a.vy * resist, -1.7, 1.7)
    a.x = clamp(a.x + dt * a.vx, -0.397, 0.397)
    a.y = clamp(a.y + dt * a.vy, -0.41, 0.41)
    if (pool.bagged) contain(a)
    a.spin = clamp(a.spin * resist, -16, 16)
    a.rot += a.spin * dt
    energy = Math.max(energy, Math.abs(a.vx) + Math.abs(a.vy) + Math.abs(a.spin) * 0.01)
  }
  pool.energy = energy
  return pool.age < 1 || energy > 0.0008
}
export function splitGap(tear, seconds, impulse) {
  return tear?.split
    ? (0.052 * (1 - Math.exp(-31 * seconds)) + 0.073 * impulse + 0.009) * (tear.pool?.open ?? 1)
    : 0
}
