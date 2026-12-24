// Distances are in units of the square film mesh. The innermost weld of the
// baked film starts beyond 0.39 on both axes. Give its folds a small margin.
const wall = 0.388,
  cushion = 0.048
export function fitAxis(x) {
  const q = Math.max(0, Math.abs(x) - (wall - cushion)) / cushion
  return q === 0 ? x : Math.sign(x) * (wall - cushion + (cushion * q) / Math.sqrt(1 + q * q))
}
export function onFilm(x, y) {
  // Same tucked gussets and rounded corners as tooling/film.py, with a
  // fingertip allowance for the fine seam and the movement of its pleats.
  let u = x * 2,
    v = y * 2
  const a = Math.abs(
    u * (1.059 - 0.094 * v * v) +
      0.023 * v +
      0.008 * Math.sin(15 * v + 0.35) +
      0.006 * Math.cos(v * 24),
  )
  const b = Math.abs(
    v * (1.055 - 0.087 * u * u) - 0.021 * u + 0.013 * Math.cos(10 * u + 0.6) + 0.005 * Math.sin(u * 22),
  )
  return Math.max(a, b) + 0.17 * Math.max(0, 0.105 - Math.abs(a - b)) <= 0.948
}
// A particle striking a seam loses most of its normal velocity.
export function rebound(x, r = 0) {
  const stop = wall - r
  const extra = Math.max(0, Math.abs(x) - stop)
  return extra ? Math.sign(x) * (stop - Math.min(0.105, extra * 0.44)) : x
}
export function contain(p) {
  const limit = wall - Math.min(0.11, p.r * 0.91)
  if (Math.abs(p.x) > limit) {
    p.x = Math.sign(p.x) * limit
    if (p.vx * p.x > 0) p.vx *= -0.32
  }
  if (Math.abs(p.y) > limit) {
    p.y = Math.sign(p.y) * limit
    if (p.vy * p.y > 0) p.vy *= -0.32
  }
}
// Two independent grips. The press stays on the original seal, even after
// the finger moves onto the filling. Momentum decays when it lets go.
export function makeGrips() {
  const grips = [new Float32Array(4), new Float32Array(4)]
  const ids = [null, null]
  function grab(id, x, y) {
    const i = ids[0] === null ? 0 : 1
    ids[i] = id
    grips[i].set([x, y, -x * 0.032, -y * 0.032])
  }
  function move(id, x, y) {
    const p = grips[ids.indexOf(id)]
    if (!p) return
    const u = x - p[0],
      v = y - p[1]
    const travel = p[0] * u + p[1] * v > 0 ? 0.022 : 0.048
    const k = Math.min(0.51, travel / (Math.hypot(u, v) || 1))
    p[2] = k * u - 0.013 * p[0]
    p[3] = k * v - 0.013 * p[1]
  }
  function release(id) {
    const i = ids.indexOf(id)
    if (i >= 0) ids[i] = null
  }
  function step(dt) {
    let active = false
    for (let i = 0; i < 2; i++) {
      const p = grips[i]
      if (ids[i] !== null) continue
      const gain = Math.exp(-dt * 13)
      p[2] *= gain
      p[3] *= gain
      if (Math.abs(p[2]) + Math.abs(p[3]) < 0.00012) p.fill(0)
      else active = true
    }
    return active
  }
  function reset() {
    ids.fill(null)
    for (const p of grips) p.fill(0)
  }
  function warp(x, y) {
    let u = fitAxis(x),
      v = fitAxis(y),
      a = u,
      b = v
    for (const p of grips) {
      const k = Math.exp(-32 * ((u - p[0]) ** 2 + (v - p[1]) ** 2))
      a += p[2] * k
      b += p[3] * k
    }
    return [a, b]
  }
  return { grips, grab, move, release, step, reset, warp }
}
// All layers, including the liner and its shadow, use the same bend. Only
// the contents compress. Triangles stay inside the convex pre-bend envelope.
export const pouchVS = `
uniform float wrapped;
uniform vec4 gripA, gripB;
vec2 bend(vec2 p) {
  vec2 a=p-gripA.xy,b=p-gripB.xy;
  return p+gripA.zw*exp(-32.*dot(a,a))+gripB.zw*exp(-32.*dot(b,b));
}
vec2 enclosed(vec2 p) {
  if(wrapped<.5)return p;
  vec2 a=abs(p);
  vec2 q=max(vec2(0.),a-vec2(${wall - cushion}))/${cushion};
  a=min(a,vec2(${wall - cushion}))+${cushion}*q*inversesqrt(1.+q*q);
  return bend(sign(p)*a);
}
`
