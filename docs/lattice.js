import { season } from './season.js'
import { characters } from './characters.js'
import { clamp } from './catalog.js'
export const params = [
  // pull distance, pinch distance, rebound frequency, damping, penetration
  [0.386, 0.286, 25, 0.49, 0.107],
  [0.466, 0.342, 7.6, 1.13, 0.139],
  [0.246, 0.208, 32, 0.6, 0.06],
  [0.507, 0.35, 19, 0.32, 0.158],
  [0.31, 0.265, 29, 0.52, 0.089],
  [0.445, 0.329, 14, 0.9, 0.147],
  [0.32, 0.25, 30, 0.36, 0.094],
  [0.52, 0.31, 10, 0.96, 0.133],
  [0.256, 0.227, 22, 0.39, 0.124],
  [0.462, 0.346, 11, 0.89, 0.144],
  [0.342, 0.281, 19, 0.23, 0.154],
  [0.54, 0.348, 13, 0.57, 0.151],
  [0.271, 0.224, 29, 0.45, 0.087],
  [0.47, 0.347, 8.7, 1.08, 0.14],
  [0.378, 0.298, 23, 0.52, 0.103],
  [0.352, 0.273, 28, 0.65, 0.085],
  [0.303, 0.231, 23, 0.36, 0.132],
  [0.416, 0.34, 12, 0.82, 0.142],
  [0.356, 0.257, 28, 0.61, 0.087],
  [0.462, 0.324, 12, 0.76, 0.15],
  [0.379, 0.31, 26, 0.37, 0.09],
  [0.416, 0.286, 14, 0.66, 0.123],
  [0.278, 0.231, 30, 0.7, 0.073],
  [0.264, 0.211, 32, 0.42, 0.089],
  [0.437, 0.312, 12, 0.61, 0.131],
  [0.505, 0.352, 10, 0.93, 0.151],
  [0.358, 0.283, 24, 0.66, 0.09],
  ...characters.map((c) => c.spring),
  ...season.map((c) => c.spring),
]
const N = 19,
  D = 5,
  S = N * N,
  V = S * D,
  STEP = 1 / (N - 1)
const phase = new Float32Array(V * 3),
  neighbors = []
for (let k = 0; k < D; k++)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let q = k * S + j * N + i
      phase[3 * q] = i * STEP - 0.5
      phase[3 * q + 1] = j * STEP - 0.5
      phase[3 * q + 2] = k / (D - 1) - 0.35
      for (let d of [i ? 1 : 0, j ? N : 0, k ? S : 0]) {
        if (d) neighbors.push(q * 3, (q - d) * 3, d === S ? 0.28 : 1)
      }
    }
const bars = new Float32Array(neighbors)
export function decodeMesh(buffer) {
  const [n, ni] = new Uint32Array(buffer, 0, 2)
  const rest = Float32Array.from(new Int16Array(buffer, 8, n * 3), (v) => v / 32767)
  let idx = new Uint16Array(buffer, 8 + 6 * n, ni)
  let base = new Uint16Array(n),
    w = new Float32Array(n * 8)
  for (let i = 0; i < n; i++) {
    let x = clamp(rest[3 * i] + 0.5) * (N - 1.0001),
      y = clamp(rest[3 * i + 1] + 0.5) * (N - 1.0001),
      z = clamp(rest[3 * i + 2] + 0.35) * (D - 1.0001)
    base[i] = ((x | 0) + (y | 0) * N + (z | 0) * S) * 3
    x %= 1
    y %= 1
    z %= 1
    for (let b = 0; b < 8; b++)
      w[8 * i + b] = (b & 1 ? x : 1 - x) * (b & 2 ? y : 1 - y) * (b & 4 ? z : 1 - z)
  }
  return { rest, idx, n, base, w, dyn: new Float32Array(n * 3), tilt: new Float32Array(n * 3) }
}

// A per-toy 19 x 19 x 5 spring lattice. Deform once for both halves of a tear.
export function makeLattice(item, recipe, wear) {
  let hand, stage
  // Printed faces flex under the fingertip but keep much less permanent shear.
  const printed = !recipe && item > 27 && item < 27 + characters.length
  const fruit = !recipe && (item === 7 || item === 11 || item === 43)
  const dry = !recipe && [1, 2, 15, 22, 23, 26, 45, 47, 50, 55, 56].includes(item)
  const cage = new Float32Array(V * 3),
    vel = new Float32Array(V * 3),
    aim = new Float32Array(V * 3),
    force = new Float32Array(V * 3)
  const slopes = new Float32Array(V * 3),
    bent = new Float32Array(V * 3)
  // Every depth layer shares the same 19 x 19 footprint. Bake the fixed
  // creases once per toy, keeping the original float precision for blending.
  const softness = recipe?.shell === 2 || [1, 3, 5, 9, 10, 19, 25].includes(item)
  const hardness = softness || fruit ? 1 : dry ? 0.78 : 0.89
  const twistable = !recipe && (item === 59 || item === 67 || item === 52)
  const pastry = !recipe && (item === 45 || item === 58 || item === 64)
  const foldMap = new Float64Array(S * 4)
  const frontMap = new Float64Array(D)
  for (let layer = 0; layer < D; layer++)
    frontMap[layer] = clamp((phase[layer * 3 * S + 2] + 0.196) * 2.68, 0.08, 1)
  for (let i = 0; i < S; i++) {
    const x = phase[3 * i],
      y = phase[3 * i + 1]
    const fold = Math.sin(x * 31 + y * 13 + item) * Math.cos(y * 22 - x * 7)
    const crease = Math.sin(y * 17 + item * 0.86) + 0.47 * Math.sin(x * 38 - y * 21)
    foldMap[4 * i] = x * (fruit ? 0.056 : 0.143) + 0.035 * crease + 0.016 * fold
    foldMap[4 * i + 1] = -y * (fruit ? 0.224 : 0.264) + 0.033 * Math.sin(x * 17 + item) + 0.023 * fold
    foldMap[4 * i + 2] = (dry ? 0.021 : 0.037) * fold
    if (item === 27) foldMap[4 * i + 3] = clamp(1 - Math.hypot(x - 0.23, y - 0.15) * 5)
  }
  function deform(m) {
    const residual = (stage === 2 ? 0.71 : 1) * (printed ? 0.77 : 1)
    const collapse = wear.collapse || 0
    const sink = wear.sink || 0
    const weight = (collapse + sink * (1 - clamp(collapse / 0.7))) * (printed ? 0.31 : 1) * hardness
    const bounce = item === 62 ? wear.jump * Math.cos(32 * wear.foamTime) : 0
    const puff = wear.jump * 0.12 * (stage === 2 ? -1 : 1)
    const vent = wear.vent
    for (let layer = 0; layer < D; layer++) {
      const f = frontMap[layer],
        scale = f * residual
      const offset = layer * 3 * S
      const z = phase[offset + 2]
      const flatten = (fruit ? 0.73 : 0.584) * z + 0.022 * f
      for (let i = 0; i < S; i++) {
        const k = 3 * i,
          j = offset + k,
          q = 4 * i
        const x = phase[k],
          y = phase[k + 1]
        let dx = cage[j] + wear.knots[k] * scale
        let dy = cage[j + 1] + wear.knots[k + 1] * scale
        let dz = cage[j + 2] + wear.knots[k + 2] * scale
        if (!recipe) {
          if (item === 62) {
            dx += x * bounce * 0.24
            dy -= y * bounce * 0.32
          } else if (item === 66) {
            dx += x * puff
            dz += f * (puff * 0.37 - collapse * clamp(wear.after * 0.17) * 0.049)
          } else if (item === 27 && stage === 2) {
            dz -= foldMap[q + 3] * f * (collapse * 0.15 + sink * 0.07)
          } else if (pastry) {
            const pressed = wear.splitEnds?.[x > 0 ? 1 : 0] || 0
            dy += collapse * (x * x * 0.38 + pressed * 0.053)
            dz -= collapse * pressed * f * 0.062
          } else if (twistable) {
            const twist = wear.fold * (item === 67 ? 0.13 : 0.071)
            dx += twist * Math.sin(y * 11) * f
            dy += twist * Math.sin(x * 13) * f
          }
        }
        if (vent > 0) {
          dx += x * vent * 0.12
          dy -= (y - 0.15) * vent
          dz -= (z + 0.06) * vent * 0.86
        }
        bent[j] = dx + weight * foldMap[q]
        bent[j + 1] = dy + weight * foldMap[q + 1]
        bent[j + 2] = dz - weight * (flatten - foldMap[q + 2])
      }
    }
    for (let k = 0; k < D; k++)
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const b = 3 * (x + y * N + k * S)
          const slopeX =
            (bent[b + (x === 0 ? 0 : -3) + 2] - bent[b + (x === N - 1 ? 0 : 3) + 2]) * (N - 1) * 0.5
          const slopeY =
            (bent[b + (y === 0 ? 0 : -3 * N) + 2] - bent[b + (y === N - 1 ? 0 : 3 * N) + 2]) *
            (N - 1) *
            0.5
          slopes[b] = clamp(0.95 * slopeX, -1.1, 1.1)
          slopes[b + 1] = clamp(0.95 * slopeY, -1.1, 1.1)
          slopes[b + 2] = 0
        }
    const v = m.dyn,
      w = m.w
    for (let i = 0; i < m.n; i++) {
      const j = i * 8,
        b = m.base[i],
        c = b + 3 * N,
        s = 3 * S
      for (let d = 0; d < 3; d++) {
        const p = b + d,
          r = c + d
        v[3 * i + d] =
          w[j] * bent[p] +
          w[j + 1] * bent[p + 3] +
          w[j + 2] * bent[r] +
          w[j + 3] * bent[r + 3] +
          w[j + 4] * bent[s + p] +
          w[j + 5] * bent[s + p + 3] +
          w[j + 6] * bent[s + r] +
          w[j + 7] * bent[s + r + 3]
        if (d === 2) continue // z slope is always zero
        m.tilt[3 * i + d] =
          w[j] * slopes[p] +
          w[j + 1] * slopes[p + 3] +
          w[j + 2] * slopes[r] +
          w[j + 3] * slopes[r + 3] +
          w[j + 4] * slopes[s + p] +
          w[j + 5] * slopes[s + p + 3] +
          w[j + 6] * slopes[s + r] +
          w[j + 7] * slopes[s + r + 3]
      }
    }
  }
  function updateAim() {
    const h = hand
    if (!h) {
      aim.fill(0)
      return
    }
    const a = h.a,
      b = h.b,
      dx = b ? a.x - a.ox : (a.x - a.ox) * 0.88,
      dy = b ? a.y - a.oy : (a.y - a.oy) * 0.88,
      bx = b ? b.x - b.ox : 0,
      by = b ? b.y - b.oy : 0
    const mx = (a.ox + (b ? b.ox : a.ox)) * 0.5,
      my = (a.oy + (b ? b.oy : a.oy)) * 0.5
    const ux = b ? (b.ox - a.ox) / h.dist : 1,
      uy = b ? (b.oy - a.oy) / h.dist : 0
    const squeeze = b ? clamp((h.dist - h.now) / Math.max(h.dist, 0.14), -0.92, 0.92) : 0
    const deep = params[item][4] * (wear.mech?.depth || 1) * (b ? 0.84 : 0.64 + h.load * 0.79)
    for (let j = 0; j < V * 3; j += 3) {
      const x = phase[j],
        y = phase[j + 1],
        z = phase[j + 2]
      const front = clamp((z + 0.24) * 2.8, 0.16, 1.16)
      const px = x - (b ? a.ox : a.x - dx * 0.83),
        py = y - (b ? a.oy : a.y - dy * 0.83),
        qx = b ? x - b.ox : 1,
        qy = b ? y - b.oy : 1
      const ar = px * px + py * py,
        br = qx * qx + qy * qy,
        ra = Math.exp(-ar / 0.0106),
        rb = b ? Math.exp(-br / 0.0106) : 0
      const fa = Math.exp(-ar / (b ? 0.064 : 0.086)),
        fb = b ? Math.exp(-br / 0.064) : 0
      const X = x - mx,
        Y = y - my,
        u = X * ux + Y * uy,
        v = -X * uy + Y * ux
      const belt = Math.exp((-u * u) / 0.045 - (v * v) / 0.195)
      const side = b ? Math.tanh(u / Math.max(0.062, h.dist * 0.36)) : 0
      const pull = b ? 0.5 * (1 + side) : 0
      const influence = b
        ? (0.14 + 0.85 * Math.max(fa, fb)) * (0.78 + 0.27 * front)
        : (0.12 + 0.72 * fa) * (0.49 + 0.51 * front) * (wear.mech?.dry ? 0.67 : 0.84)
      let sx = ((1 - pull) * dx + pull * bx) * influence,
        sy = ((1 - pull) * dy + pull * by) * influence
      const bulge = b ? clamp(squeeze, -0.68, 0.69) * belt * (item === 1 ? 0.42 : 0.68) : 0

      const outward = (b ? 0.38 : 0.39 + h.load * 0.42) * front
      sx += -uy * v * bulge + (px * ra + qx * rb) * outward
      sy += ux * v * bulge + (py * ra + qy * rb) * outward
      let dz = deep * front * ((fa + fb) * 0.22 - (ra + rb) * 1.42) + bulge * (z + 0.075) * 0.74
      if (!b && h.load > 0.04) {
        const theta = Math.atan2(py, px)
        const rim = Math.exp(-((Math.sqrt(ar) - 0.118) ** 2) / 0.0023)
        dz += rim * front * (0.049 + 0.021 * Math.cos(theta * 5 + item)) * h.load * h.load
      }
      if (b) {
        const twist = clamp(h.angle, -1.25, 1.25) * 0.53 * (0.35 + Math.max(fa, fb) * 0.62)
        sx += -Y * twist * clamp(1 - Math.abs(side) * 0.68)
        sy += X * twist * clamp(1 - Math.abs(side) * 0.68)
        dz += twist * side * v * 0.36
      }
      // When the first fingertip rests on a pearl the membrane takes the load.
      const scale = !b && h.bit >= 0 && h.travel === 0 ? 0.14 : 1
      aim[j] = clamp(sx, -0.48, 0.48) * scale
      aim[j + 1] = clamp(sy, -0.5, 0.5) * scale
      aim[j + 2] = clamp(dz, -0.184, 0.169) * scale
    }
  }
  function integrate(dt) {
    const config = params[item],
      freq = hand ? 53 : wear.mech ? 0.38 * config[2] + 0.62 * wear.mech.freq : config[2],
      damp = hand ? 0.79 : wear.mech ? 0.32 * config[3] + 0.68 * (1.04 - wear.mech.bounce) : config[3],
      k = freq * freq
    const drag = 2 * damp * freq,
      ks = hand ? k * 0.36 : k * 0.5
    let max = 0
    for (let j = 0; j < force.length; j++) force[j] = (aim[j] - cage[j]) * k - vel[j] * drag
    for (let j = 0; j < bars.length; j += 3) {
      const a = bars[j],
        b = bars[j + 1],
        spring = bars[j + 2] * ks
      for (let d = 0; d < 3; d++) {
        const q = (cage[b + d] - cage[a + d]) * spring
        force[a + d] += q
        force[b + d] -= q
      }
    }
    for (let j = 0; j < force.length; j++) {
      vel[j] += dt * force[j]
      cage[j] += dt * vel[j]
      max = Math.max(max, Math.abs(vel[j]) * 0.024, Math.abs(cage[j] - aim[j]))
    }
    return max
  }
  function zeroCage() {
    cage.fill(0)
    aim.fill(0)
    vel.fill(0)
    force.fill(0)
  }

  // An impulse is visible even for a very short tap that lands between frames.
  function press(x, y, strength) {
    asleep = false
    const q = params[item][2] / 25
    for (let j = 0; j < cage.length; j += 3) {
      const u = phase[j] - x,
        v = phase[j + 1] - y,
        r = u * u + v * v
      if (r > 0.064) continue
      const front = clamp((phase[j + 2] + 0.24) * 2.8, 0.16, 1.16)
      const f = strength * front * (Math.exp(-r / 0.0056) - 0.2 * Math.exp(-r / 0.018))
      vel[j] += u * f * 12 * q
      vel[j + 1] += v * f * 12 * q
      vel[j + 2] -= f * q * 2.2
      cage[j + 2] = clamp(cage[j + 2] - 0.043 * f, -0.18, 0.12)
    }
  }
  // Interpolate the same displacements used by the skin at the topping attachment.
  function anchor(x, y, z = 0.16) {
    const px = clamp(x + 0.5) * 17.9999,
      py = clamp(y + 0.5) * 17.9999,
      pz = clamp(z + 0.35) * 3.9999
    const k = (px | 0) + (py | 0) * N + (pz | 0) * S,
      ax = px % 1,
      ay = py % 1,
      az = pz % 1
    let ox = 0,
      oy = 0
    for (let i = 0; i < 8; i++) {
      const j = 3 * (k + (i & 1) + (i & 2 ? N : 0) + (i & 4 ? S : 0))
      const w = (i & 1 ? ax : 1 - ax) * (i & 2 ? ay : 1 - ay) * (i & 4 ? az : 1 - az)
      ox += bent[j] * w
      oy += (bent[j + 1] - 0.31 * bent[j + 2]) * w
    }
    const limit = (a) =>
      Math.abs(a) > 0.414
        ? Math.sign(a) * (0.414 + 0.098 * Math.tanh((Math.abs(a) - 0.414) / 0.098))
        : a
    return [limit(x + ox), limit(y + oy)]
  }
  let asleep = true
  let lastFinger, lastPartner, lastX, lastY, lastBx, lastBy
  function step(dt, fingers, state) {
    if (wear.mech && !fingers && state !== 2 && !asleep) {
      const m = wear.mech,
        k = wear.knots,
        decay = Math.exp(-dt * (1 - m.plastic) * (m.mode === 3 ? 3.3 : 2.7))
      for (let i = 2; i < k.length; i += 3) {
        k[i] *= decay
        if (m.mode === 3) {
          k[i - 1] *= 1 - dt * 0.42
          k[i - 2] *= 1 - dt * 0.42
        }
      }
    }
    hand = fingers
    stage = state
    if (!hand) {
      lastFinger = lastPartner = null
      if (asleep) return false
    }
    asleep = false
    updateAim()
    // Respond on the first rendered frame even at 120 Hz. Advance only the
    // changing contact, leaving hold timing, permanent damage and release intact.
    if (hand) {
      const { a, b } = hand
      const first = a !== lastFinger || b !== lastPartner
      if (first || a.x !== lastX || a.y !== lastY || b?.x !== lastBx || b?.y !== lastBy) {
        const follow = first ? 0.78 : 1 - Math.exp(-79 * dt)
        for (let j = 0; j < cage.length; j++) cage[j] += (aim[j] - cage[j]) * follow
        lastFinger = a
        lastPartner = b
        lastX = a.x
        lastY = a.y
        lastBx = b?.x
        lastBy = b?.y
      }
    }
    const n = Math.ceil(dt * 144)
    let energy = 0
    for (let i = 0; i < n; i++) energy = integrate(dt / n)
    if (energy < 0.00035 && !hand) {
      zeroCage()
      asleep = true
      return false
    }
    return true
  }
  return { step, anchor, press, deform, clear: zeroCage }
}
