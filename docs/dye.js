// Two concentrations transported across the moving surface. A coarse grid
// transfers the motion of the 3D particles. Finer cells resolve the shearing
// between two layers which would disappear at the particle spacing.
const N = 192,
  span = 3.2,
  scale = N / span,
  tile = 6,
  C = N / tile + 1,
  inv = scale / tile
const { max, min, floor, ceil, abs, sqrt } = Math
const sat = (x) => max(0, min(1, x))
const smooth = (x) => x * x * (3 - 2 * x)
const mapY = (p) => 0.95385 * p.y + 0.3003 * p.z
export function makeDye(fraction, ribbon, points, keys = false) {
  const field = () => new Float32Array(C * C)
  const vx = field(),
    vy = field(),
    weight = field(),
    source = field()
  // Advect unrounded concentrations. A one-byte round trip at every
  // step turns a slow fold into a staircase of flashing colour bands.
  const data = new Uint8Array(N * N * 4),
    fluid = new Float32Array(data.length),
    tmp = new Float32Array(data.length)
  const flowX = field(),
    flowY = field()
  let version = 0,
    strokes = 0
  // Interpolate the actual Blender interface. The lower and upper samples
  // reach a different fraction of the local height, including at a cut.
  function scatter(p, seed) {
    const x = p.x * inv + 16,
      y = mapY(p) * inv + 16
    const dx = x - p.dyeX,
      dy = y - p.dyeY
    p.dyeX = x
    p.dyeY = y
    const z = 0.18 + min(0.93, p.z)
    const gain = seed ? 1 : z * z * z * (1 + p.traction * 2)
    const pigment = sat(0.5 + 9 * (fraction - p.ink))
    const start = max(0, ceil(x - 1.85)),
      end = min(C - 1, floor(x + 1.85))
    for (let j = max(0, ceil(y - 1.85)), stop = min(C - 1, floor(y + 1.85)); j <= stop; j++) {
      const band = 1 - 0.292 * (y - j) * (y - j)
      for (let i = start; i <= end; i++) {
        const w = band - 0.292 * (x - i) * (x - i)
        if (w <= 0) continue
        const k = i + C * j,
          q = w * w * gain
        weight[k] += q
        if (seed) {
          vx[k] += p.seam * q
          vy[k] += p.grain * q
        } else {
          vx[k] += dx * q
          vy[k] += dy * q
          source[k] += pigment * q
        }
      }
    }
  }
  function cell(grid, k, u, v) {
    const a = grid[k] + (grid[k + 1] - grid[k]) * u
    const b = grid[k + C] + (grid[k + C + 1] - grid[k + C]) * u
    return a + (b - a) * v
  }
  function seed() {
    for (const p of points) {
      p.dyeX = p.x * inv + 16
      p.dyeY = mapY(p) * inv + 16
      if (p.cap) scatter(p, true)
    }
    const bins = new Int32Array(256)
    let size = 0
    for (let k = 0; k < weight.length; k++) {
      if (weight[k] > 0.001) {
        vx[k] /= weight[k]
        vy[k] /= weight[k]
        if (weight[k] > 0.32) {
          bins[floor(vx[k] * 255)]++
          size++
        }
      } else {
        vx[k] = 0
        vy[k] = 0.5
      }
    }
    let level = 255,
      area = size * fraction
    while (level > 0 && area > 0) area -= bins[level--]
    const line = max(0.04, level / 255)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = floor(i / tile) + C * floor(j / tile),
          o = 4 * (i + N * j)
        if (keys) {
          // Carry the original colour coordinates of all nine jelly pieces.
          data[o] = min(255, max(0, 128 + ((i + 0.5) / scale - span * 0.5) * 100))
          data[o + 1] = min(255, max(0, 128 + ((j + 0.5) / scale - span * 0.5 - 0.098) * 105))
          continue
        }
        const u = ((i % tile) + 0.5) / tile,
          v = ((j % tile) + 0.5) / tile
        const l = cell(vx, k, u, v),
          grain = cell(vy, k, u, v) - 0.5
        const h = l - line - (ribbon ? 0.032 : 0),
          edge = ribbon ? 0.175 : 0.29
        const main = smooth(sat(0.5 + (h + 0.17 * grain) / edge))
        // Entrapped cream beneath the fruit is revealed where the interface
        // becomes steep, leaving a gentler gradient on the lower surface.
        const under = smooth(sat(0.5 + (h - 0.71 * grain - 0.087) / (0.09 + edge)))
        data[o] = 255 * main
        data[o + 1] = 255 * under
        // Preserve a high resolution material label on either side of the seam.
        data[o + 2] = 255 * sat(0.06 + 0.62 * l + 0.26 * (grain + 0.5) + (0.053 * (i - j)) / N)
        data[o + 3] = 0
      }
  }
  // Deposit the contact velocity before each solver step. The upstream
  // ridge turns over, with a narrow return flow down either shoulder.
  function fold(x, y, dx, dy, viscosity, radius) {
    const cx = 16 + x * inv,
      cy = 16 + y * inv,
      r = radius * inv * (ribbon ? 1.64 : 1.23)
    const start = max(0, ceil(cx - r)),
      end = min(C - 1, floor(cx + r))
    for (let j = max(0, ceil(cy - r)), stop = min(C - 1, floor(cy + r)); j <= stop; j++) {
      const v = (j - cy) / r
      for (let i = start; i <= end; i++) {
        const u = (i - cx) / r,
          q = 1 - u * u - v * v
        if (q <= 0) continue
        const k = i + C * j,
          f = q * q * inv * (0.65 + 0.35 * viscosity)
        const roll = (ribbon ? 5.85 : keys ? 4.28 : 2.5) * (u * dy - v * dx)
        flowX[k] += f * (dx + v * roll)
        flowY[k] += f * (dy - u * roll)
      }
    }
    strokes++
  }
  function read(x, y, channel) {
    x = max(0, min(N - 1.001, x))
    y = max(0, min(N - 1.001, y))
    const i = floor(x),
      j = floor(y),
      s = x - i,
      t = y - j,
      k = (i + N * j) * 4 + channel
    const top = fluid[k] + (fluid[k + 4] - fluid[k]) * s
    const bot = fluid[k + 4 * N] + (fluid[k + 4 * N + 4] - fluid[k + 4 * N]) * s
    return top + (bot - top) * t
  }
  const speed = field()
  function advance() {
    vx.fill(0)
    vy.fill(0)
    weight.fill(0)
    source.fill(0)
    for (const p of points) scatter(p, false)
    let moving = false
    for (let k = 0; k < weight.length; k++) {
      const w = weight[k]
      if (w < 0.0001) {
        vx[k] = vy[k] = speed[k] = 0
        source[k] = fraction
        continue
      }
      const x = vx[k] / w,
        y = vy[k] / w
      source[k] /= w
      const f = strokes && ribbon ? 0.82 : 1
      vx[k] = tile * (x * f + flowX[k] * (ribbon ? 0.81 : keys ? 0.73 : 0.17))
      vy[k] = tile * (y * f + flowY[k] * (ribbon ? 0.81 : keys ? 0.73 : 0.17))
      speed[k] = max(abs(vx[k]), abs(vy[k]))
      if (speed[k] > 0.055) moving = true
    }
    if (strokes) {
      flowX.fill(0)
      flowY.fill(0)
    }
    const stir = strokes && ribbon
    strokes = 0
    if (!moving) return
    tmp.set(fluid)
    for (let j = 0; j < N; j += tile)
      for (let i = 0; i < N; i += tile) {
        const k = (i + j * C) / tile
        if (max(speed[k], speed[k + 1], speed[k + C], speed[k + C + 1]) < 0.055) continue
        const strain =
          (vx[k + 1] -
            vx[k] +
            vx[k + C + 1] -
            vx[k + C] +
            vy[k + C] -
            vy[k] +
            vy[k + C + 1] -
            vy[k + 1]) /
          (2 * tile)
        const pinch = min(0.24, abs(strain) * 0.47)
        const turn = (stir ? 0.29 : 0.08) * pinch
        for (let b = 0; b < tile; b++)
          for (let a = 0; a < tile; a++) {
            const u = (a + 0.5) / tile,
              v = (b + 0.5) / tile,
              x = i + a,
              y = j + b,
              o = 4 * (x + N * y)
            const dx = cell(vx, k, u, v),
              dy = cell(vy, k, u, v)
            const mag = dx * dx + dy * dy
            if (mag < 0.0017) continue
            const ax = max(0, min(N - 1.001, x - dx)),
              ay = max(0, min(N - 1.001, y - dy))
            const ix = floor(ax),
              iy = floor(ay),
              off = (ix + N * iy) * 4,
              s = ax - ix,
              t = ay - iy
            const w0 = (1 - s) * (1 - t),
              w1 = s * (1 - t),
              w2 = (1 - s) * t,
              w3 = s * t
            const r =
              fluid[off] * w0 +
              fluid[off + 4] * w1 +
              fluid[off + N * 4] * w2 +
              fluid[off + N * 4 + 4] * w3
            if (keys) {
              const g =
                fluid[off + 1] * w0 +
                fluid[off + 5] * w1 +
                fluid[off + N * 4 + 1] * w2 +
                fluid[off + N * 4 + 5] * w3
              tmp[o] = r
              tmp[o + 1] = g
              data[o] = r + 0.5
              data[o + 1] = g + 0.5
              continue
            }
            const f = sat(sqrt(mag) * 0.23)
            const base = cell(source, k, u, v) * 255
            const slow = stir ? 0.51 : 0.86
            const g = read(x - dx * slow, y - dy * slow, 1)
            // A fold flips a portion of the top layer into the bottom one.
            // Freshly exposed particles restore their own local colour.
            tmp[o] = max(0, min(255, r + (g - r) * turn + (base - r) * (0.015 * f + turn * 0.17)))
            tmp[o + 1] = max(0, min(255, g + (r - g) * turn + (base - g) * f * 0.064))
            const band =
              fluid[off + 2] * w0 +
              fluid[off + 6] * w1 +
              fluid[off + N * 4 + 2] * w2 +
              fluid[off + N * 4 + 6] * w3
            const loaded =
              fluid[off + 3] * w0 +
              fluid[off + 7] * w1 +
              fluid[off + N * 4 + 3] * w2 +
              fluid[off + N * 4 + 7] * w3
            tmp[o + 2] = band
            tmp[o + 3] = min(255, loaded + (stir ? pinch * 145 + f * 13 : pinch * 15))
            for (let c = o; c < o + 4; c++) data[c] = tmp[c] + 0.5
          }
      }
    fluid.set(tmp)
    version++
  }
  seed()
  fluid.set(data)
  return {
    data,
    N,
    span,
    fold,
    advance,
    fraction,
    ribbon,
    get version() {
      return version
    },
  }
}
