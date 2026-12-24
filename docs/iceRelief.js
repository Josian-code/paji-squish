// Project small facets embedded in moving clumps. A clump is a solver
// particle. Its children share the translation, roll and fracture of the
// parent. The packed normal/depth samples only modulate the *existing*
// 3D surface where that parent is exposed. There is no overlay geometry.
const N = 256,
  span = 4,
  unit = N / span
const { min, max, sqrt, ceil, floor } = Math
const sites = new Float32Array(256 * 16 * 4)
let state = 93287
const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
for (let i = 0; i < sites.length; i += 4) {
  const a = rand() * 6.283185,
    r = 0.136 * sqrt(rand())
  sites[i] = r * Math.cos(a)
  sites[i + 1] = r * Math.sin(a)
  sites[i + 2] = 0.62 + rand() ** 2 * 1.97
  sites[i + 3] = 0.34 + 0.66 * rand()
}
export function iceRelief(T) {
  const pixels = new Uint8Array(N * N * 4),
    front = new Float32Array(N * N)
  const texture = new T.DataTexture(pixels, N, N, T.RGBAFormat, T.UnsignedByteType)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  function update(points, solids) {
    pixels.fill(0)
    front.fill(0)
    for (const p of points) {
      if (!p.loose || p.grit < 0.012 || p.drop) continue
      const x = N * 0.5 - 0.5 + p.x * unit,
        y = N * 0.5 - 0.5 + (0.95385 * p.y + 0.3003 * p.z) * unit
      const mass = p.grit,
        crush = p.crushed
      const size = 0.54 + 0.55 * mass + 0.08 * solids
      const strength = min(0.87, mass * 1.42 + 0.135 * crush)
      const top = p.z + 0.064 + 0.123 * mass
      const base = ((p.id * 256) | 0) * 64,
        stop = base + 4 * (7 + floor(9 * p.grade))
      const u = Math.cos(p.roll),
        v = Math.sin(p.roll)
      for (let j = base; j < stop; j += 4) {
        const a = sites[j],
          b = sites[j + 1]
        const cx = x + (u * a - v * b) * unit,
          cy = y + (u * b + v * a) * unit + mass * 1.74
        const r = sites[j + 2] * size,
          inv = 1 / r,
          luster = sites[j + 3]
        const z = top + 0.046 * luster - 2.6 * (a * a + b * b)
        const hi = min(N - 1, floor(cx + r)),
          last = min(N - 1, floor(cy + r))
        for (let iy = max(0, ceil(cy - r)); iy <= last; iy++) {
          const dy = (iy - cy) * inv,
            w = 1 - dy * dy
          for (let ix = max(0, ceil(cx - r)); ix <= hi; ix++) {
            const dx = (ix - cx) * inv,
              q = w - dx * dx
            if (q <= 0) continue
            const k = iy * N + ix,
              d = z + 0.019 * q
            // A grain crossing another one changes the visible slope
            // smoothly instead of toggling the entire texel in one frame.
            if (front[k] > d + 0.026) continue
            const mix = front[k] === 0 ? 1 : min(1, 0.5 + (d - front[k]) / 0.052)
            front[k] = max(front[k], d)
            const alpha = min(1, 1.94 * q) * strength * (0.36 + 0.64 * luster) * mix
            const o = 4 * k
            pixels[o] = pixels[o] * (1 - mix) + (dx + 1) * 127.5 * alpha
            pixels[o + 1] = pixels[o + 1] * (1 - mix) + (dy + 1) * 127.5 * alpha
            pixels[o + 2] = pixels[o + 2] * (1 - mix) + d * 137 * alpha
            pixels[o + 3] = pixels[o + 3] * (1 - mix) + 255 * alpha
          }
        }
      }
    }
    texture.needsUpdate = true
  }
  return { texture, update }
}
