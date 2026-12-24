import { ct, st, offset } from './pulp.js'
import { clamp } from './catalog.js'

// Split a brittle fan into smaller pieces along its existing edges.
// Their texture coordinates, flight and eventual contact all belong to
// the same shard. The large pieces that miss the filling stay on the table.
export function chipIntoFilling(f, wear) {
  if (f.prepared) return
  f.prepared = true
  const m = wear.mech,
    edges = f.end - f.start
  if (edges < 4 || f.seed > 0.69 + 0.18 * m.cohesion) return
  const pieces = Math.min(edges, 2 + Math.floor((5 - m.hard) * 0.58 + f.seed * 2))
  const first = f.start,
    dx = f.dx,
    dy = f.dy,
    seed = f.seed,
    rad = f.radius
  const size = rad / Math.sqrt(pieces)
  for (let k = 0; k < pieces; k++) {
    const q = k ? { ...f } : f
    const s = (seed + k * 0.618034) % 1
    const rd = (0.015 + s * 0.068) * (f.blast ? 1 : 0.75),
      a = 6.283185 * s
    const retain = 0.09 + 0.38 * s
    q.start = first + Math.floor((edges * k) / pieces)
    q.end = first + Math.floor((edges * (k + 1)) / pieces)
    q.dx = retain * dx + Math.cos(a) * rd
    q.dy = retain * dy + Math.sin(a) * rd
    q.seed = s
    q.radius = size
    q.fine = true
    if (k) {
      q.spin *= k % 2 ? -0.76 : 1.13
      q.life *= 0.74 + 0.25 * s
      wear.shards.push(q)
    }
  }
}

// Resolve a landing on the frontmost exposed layer in the same tilted
// space as the filling renderer. An airborne droplet cannot catch a chip.
export function wetPoint(body, x, y, radius = 0.049) {
  const scale = body.size(),
    u = x / scale,
    v = offset - y / scale,
    r2 = (radius / scale) ** 2
  let point,
    score = -Infinity
  for (const p of body.points) {
    if (!p.loose || p.ray || p.drop || p.delay > 0 || p.flight > 0) continue
    const a = p.x - u,
      b = p.y * ct + p.z * st - v,
      d = a * a + b * b
    if (d > r2) continue
    const rank = p.z * ct - p.y * st - d * 3.75
    if (rank > score) {
      score = rank
      point = p
    }
  }
  return point
}

export function settleChips(wear, t, dt) {
  const body = wear.body,
    scale = body.size(),
    m = wear.mech
  if (m.dry || !wear.shards.length) return
  const rev = body.version
  for (const f of wear.shards) {
    if (!f.prepared) chipIntoFilling(f, wear)
    const age = ((t - f.t - f.delay) * 0.001) / f.life
    if (age < 0.76) continue
    let c = f.wet
    if (!c) {
      // Re-test a missed landing only on a new stroke or a shifted shard.
      if (f.checkX === f.dx && f.checkY === f.dy && f.checkEpoch === wear.openings.length) continue
      f.checkX = f.dx
      f.checkY = f.dy
      f.checkEpoch = wear.openings.length
      const x = f.u + f.dx,
        y = f.v + f.dy
      const p = wetPoint(body, x, y, f.fine ? 0.062 : 0.038)
      if (!p) continue
      const dx = x - scale * p.x,
        dy = y - scale * (offset - p.y * ct - p.z * st)
      c = f.wet = {
        p,
        dx,
        dy,
        roll: p.roll,
        x: p.x,
        y: p.y,
        worked: p.worked,
        coverage: 0,
        depth: 0,
        rev: -1,
        age: 0,
        tilt: (f.seed - 0.5) * 1.8,
      }
    }
    if (c.rev === rev && c.age > 0.48) continue
    const p = c.p
    c.rev = rev
    c.age += dt
    // A wet chip translates and turns with its carrier. Repeated strokes
    // grind the same fragment into the fold, where the volume occludes it.
    const spin = (p.roll - c.roll) * 0.6 + ((p.x - c.x) * c.dy - (p.y - c.y) * c.dx) * 46
    const cs = Math.cos(spin),
      sn = Math.sin(spin),
      grip = Math.exp(-dt * (c.age < 0.29 ? 5 : 0))
    const x = grip * (cs * c.dx - sn * c.dy),
      y = grip * (sn * c.dx + cs * c.dy)
    c.dx = x
    c.dy = y
    c.x = p.x
    c.y = p.y
    c.roll = p.roll
    f.rot += spin
    f.dx = scale * p.x + x - f.u
    f.dy = scale * (offset - p.y * ct - p.z * st) + y - f.v
    const load = clamp((p.worked - c.worked) * 0.82 + 0.21 * p.shear)
    const soak = 1 - Math.exp(-c.age * 10)
    const target = soak * (0.12 + f.seed * 0.39 + load * 0.52)
    c.coverage += (target - c.coverage) * (1 - Math.exp(-dt * 18))
    // Convert the surface height to eye depth exactly as volumeSurface.
    // Far lip and near lip can be on opposite sides of a curved fold.
    c.depth = p.z * ct - p.y * st + 0.183 + 0.044 * p.grit - 0.123 * c.coverage
  }
}
