import { rebound } from './pouchSpace.js'
import { clamp } from './catalog.js'
export function drawDust(t, toy, submit) {
  const { wear, crumb, col } = toy
  let verts = [],
    ns = [],
    wet = wear.opened && !crumb && !toy.crispy && toy.material.core !== 'vent'
  wear.dust = wear.dust.filter((o) => t - o.t < 610)
  for (let p of wear.dust) {
    const dt = clamp((t - p.t) / 1000, 0, 0.609),
      ax = p.x + p.u * dt,
      ay = p.y + p.v * dt + dt * dt * 1.33
    const x = toy.bagged ? rebound(ax, 0.02) : ax,
      y = toy.bagged ? rebound(ay, 0.02) : ay
    if (!toy.bagged && Math.abs(y) > 0.442) continue
    let a = p.s * 19 + dt * 11,
      r = p.r * (toy.crispy ? 1.58 : 1) * clamp(1.64 - dt * 2.7),
      m = wet ? 7 : 4
    for (let i = 0; i < m; i++) {
      verts.push(x, y, 0.42)
      ns.push(0, 0, 1)
      for (let j = i; j < i + 2; j++) {
        const l = a + (j * 6.283) / m,
          b = Math.cos(l),
          c = Math.sin(l)
        verts.push(x + b * r, y + c * r * (wet ? 1.2 : 0.7), 0.41)
        ns.push(b, c, 0.35)
      }
    }
  }
  if (!verts.length) return
  submit(verts, ns, wet ? col : toy.coating || [0.99, 0.8, 0.6])
}
export function drawGel(t, gap, split, d, mid, toy, submit) {
  if (toy.material.core === 'vent') return
  const { tear, amount, strand } = toy
  let verts = [],
    ns = []
  const pt = (x, y, z, nx, ny, nz) => {
    verts.push(x, y, z)
    ns.push(nx, ny, nz)
  }
  function strip(rows, cols, fn) {
    let prev = Array.from({ length: cols + 1 }, (_, j) => fn(0, j / cols))
    for (let k = 1; k <= rows; k++) {
      const row = Array.from({ length: cols + 1 }, (_, j) => fn(k / rows, j / cols))
      for (let j = 0; j < cols; j++) {
        pt(...prev[j])
        pt(...row[j])
        pt(...row[j + 1])
        pt(...prev[j])
        pt(...row[j + 1])
        pt(...prev[j + 1])
      }
      prev = row
    }
  }
  const D = d[0],
    E = d[1]
  if (split && strand > 0) {
    for (let i = 0; i < (strand < 1 ? 2 : 5); i++) {
      const v = [-0.114, -0.048, -0.009, 0.041, 0.108][i]
      const life = [0.24, 0.42, 0.63, 0.38, 0.3][i] * strand
      let progress = t / life
      if (progress > 1.3) continue
      for (let half of [-1, 1])
        strip(22, 14, (u, a) => {
          let s = half * (1 - u * (1 - clamp((progress - 0.93) * 3.5))),
            r = (0.1 + gap * 0.67) * s
          const wave = Math.sin(i * 15 + u * 4.4 + t * 14)
          let radius =
            [0.009, 0.013, 0.022, 0.013, 0.006][i] *
            Math.sqrt(amount) *
            (0.67 + 0.53 * s * s + 0.07 * wave) *
            (0.96 - 0.85 * clamp(progress)) *
            clamp(1 - (progress - 1) * 3.3) *
            (0.54 + 0.64 * s * s)
          radius += 0.005 * Math.pow(u, 5) * clamp(1 - progress * 0.84)
          let b =
              v +
              s * [0.033, -0.019, 0.018, 0.021, -0.031][i] +
              Math.cos(a * Math.PI * 2) * radius +
              0.006 * wave,
            w = Math.sin(a * Math.PI * 2)
          return [
            mid[0] + D * r - E * b,
            mid[1] + E * r + D * b + 0.061 * progress * progress * (1 - s * s),
            0.18 + radius * w,
            -E * Math.cos(a * Math.PI * 2),
            D * Math.cos(a * Math.PI * 2),
            w,
          ]
        })
    }
  }
  // Detached pastry is already in the shared fragment batch.
  if (toy.crumb) return
  for (let i = 0; i < Math.round(12 * amount); i++) {
    let dt = t - 0.019 * (i % 4),
      rate = tear.seeds[i]
    if (dt < 0 || dt > 0.54 + rate * 0.28) continue
    const a = i * 2.399 + rate,
      fly = (0.66 + rate * 0.82) * dt * Math.exp(-1.22 * dt) + 0.033
    let x = mid[0] + Math.cos(a) * fly,
      y = mid[1] + Math.sin(a) * fly + dt * (dt * 1.3 - 0.39)
    if (toy.bagged) {
      x = rebound(x, 0.024)
      y = rebound(y, 0.024)
    }
    // Lose the last droplets before the caption line, even on a fast burst.
    const edge = toy.bagged ? 1 : clamp((0.442 - Math.abs(y)) * 18)
    if (!edge) continue
    const r =
      edge *
      (0.004 + 0.01 * rate) *
      Math.sqrt(amount) *
      clamp((0.55 + rate * 0.27 - dt) * 5) *
      clamp(dt * 26)
    strip(7, 9, (u, v) => {
      const a = (u - 0.5) * Math.PI,
        l = v * Math.PI * 2,
        sx = Math.cos(a) * Math.cos(l),
        sy = Math.sin(a),
        sz = Math.cos(a) * Math.sin(l)
      return [x + r * sx, y + r * sy * (1.05 + dt * 0.63), 0.32 + r * sz, sx, sy, sz]
    })
  }
  if (!verts.length) return
  submit(verts, ns, toy.col)
}
