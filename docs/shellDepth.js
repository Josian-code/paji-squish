import { eachSeam } from './peel.js'
// One fracture map for both renderers. Red is missing shell, green the split,
// blue the raised brittle edge, alpha the occlusion cast by a remaining ledge.
// Rasterise only on a new force sample, never on idle animation frames.
const N = 384
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const pixel = (x) => (x + 0.5) * N
// The silhouette never changes after ejection. Cache the exact scanline
// intervals, not old colours: adjacent gaps still share their new outer rim.
const cuts = new WeakMap()
function scanCell(cell) {
  const cached = cuts.get(cell)
  if (cached) return cached
  const path = cell.poly,
    n = path.length,
    spans = [],
    row = []
  let minX = N,
    minY = N,
    maxX = 0,
    maxY = 0
  for (const p of path) {
    minX = Math.min(minX, pixel(p[0]))
    maxX = Math.max(maxX, pixel(p[0]))
    minY = Math.min(minY, pixel(p[1]))
    maxY = Math.max(maxY, pixel(p[1]))
  }
  for (let iy = Math.max(0, Math.ceil(minY - 0.5)); iy < Math.min(N, maxY - 0.5); iy++) {
    const y = (iy + 0.5) / N - 0.5
    row.length = 0
    for (let i = 0; i < n; i++) {
      const a = path[i],
        b = path[(i + 1) % n]
      if (a[1] > y !== b[1] > y) row.push(pixel(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])))
    }
    row.sort((a, b) => a - b)
    for (let i = 0; i + 1 < row.length; i += 2) {
      const start = Math.max(0, Math.ceil(row[i] - 0.5)),
        end = Math.min(N, Math.ceil(row[i + 1] - 0.5))
      if (end > start) spans.push((iy * N + start) * 4, (iy * N + end) * 4)
    }
  }
  const result = { minX, minY, maxX, maxY, spans }
  cuts.set(cell, result)
  return result
}
export function buildFracture(wear, dst = new Uint8Array(N * N * 4), time = Infinity) {
  dst.fill(0)
  const pieces = wear.cells || []
  if (!pieces.length) return dst
  let minX = N,
    minY = N,
    maxX = 0,
    maxY = 0
  // Rasterise the union first. An abutting piece never draws a second lip.
  for (const o of pieces) {
    if (!o.chipped || o.liftAt > time) continue
    const cut = scanCell(o)
    minX = Math.min(minX, cut.minX)
    minY = Math.min(minY, cut.minY)
    maxX = Math.max(maxX, cut.maxX)
    maxY = Math.max(maxY, cut.maxY)
    const spans = cut.spans
    for (let i = 0; i < spans.length; i += 2)
      for (let k = spans[i]; k < spans[i + 1]; k += 4) dst[k] = 255
  }
  // The opening follows the actual contact in UV space, including repeats
  // on an existing rim. Never draw holes at the centres of note/fruit groups.
  for (const cut of wear.openings || []) {
    const cx = pixel(cut.x),
      cy = pixel(cut.y),
      r = N * cut.r
    minX = Math.min(minX, cx - r)
    minY = Math.min(minY, cy - r)
    maxX = Math.max(maxX, cx + r)
    maxY = Math.max(maxY, cy + r)
    const top = Math.max(0, Math.floor(cy - r)),
      end = Math.min(N, Math.ceil(cy + r))
    for (let y = top; y < end; y++) {
      const span = Math.sqrt(Math.max(0, r * r - (y + 0.5 - cy) ** 2))
      const a = Math.max(0, Math.ceil(cx - span - 0.5)),
        b = Math.min(N, Math.ceil(cx + span - 0.5))
      for (let x = a; x < b; x++) dst[(y * N + x) * 4] = 255
    }
  }
  // Contact shadow and specular ledge are confined to opposite sides of
  // the *outer* boundary. Nothing is engraved on the newly exposed floor.
  const x0 = Math.max(3, Math.floor(minX) - 3),
    x1 = Math.min(N - 4, Math.ceil(maxX) + 3)
  const y0 = Math.max(3, Math.floor(minY) - 3),
    y1 = Math.min(N - 4, Math.ceil(maxY) + 3)
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const p = (y * N + x) * 4
      if (dst[p]) {
        dst[p + 3] =
          ((255 - dst[p - 4]) * 2 +
            (255 - dst[p - 4 * N]) * 3 +
            (255 - dst[p - 8]) +
            (255 - dst[p - 8 * N]) * 2) /
          8
      } else if (!wear.released) {
        dst[p + 2] = Math.min(
          224,
          (2 * dst[p - 4] + 3 * dst[p - 4 * N] + dst[p - 8] + dst[p - 8 * N]) / 6,
        )
      }
    }
  // Stress runs outward for the first few frames before the shard lifts.
  // The trough and the raised, lit side have distinct depth and normals.
  eachSeam(wear, (u, v, s, t, wide, tip, f, born) => {
    const advance = clamp01(0.21 + (time - born) / 77)
    const start = (1 - wide) / 0.79
    if (start > advance) return
    const blend = clamp01(((advance - start) * 0.79) / Math.max(0.0001, wide - tip))
    const ax = pixel(u),
      ay = pixel(v),
      dx = (s - u) * N * blend,
      dy = (t - v) * N * blend
    const inv = 1 / Math.max(1e-5, dx * dx + dy * dy)
    const left = Math.max(1, Math.floor(ax + Math.min(dx, 0) - 4))
    const right = Math.min(N - 2, Math.ceil(ax + Math.max(dx, 0) + 4))
    const top = Math.max(1, Math.floor(ay + Math.min(dy, 0) - 4))
    const bottom = Math.min(N - 2, Math.ceil(ay + Math.max(dy, 0) + 4))
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const p = (y * N + x) * 4
        if (dst[p]) continue
        const a = x + 0.5 - ax,
          b = y + 0.5 - ay,
          h = clamp01((a * dx + b * dy) * inv)
        const xx = a - h * dx,
          yy = b - h * dy,
          d2 = xx * xx + yy * yy
        if (d2 > 14) continue
        const d = Math.sqrt(d2)
        const strength = wide + (tip - wide) * h * blend
        const thickness = (0.09 + 0.29 * strength) * (0.82 + 0.18 * f)
        const light = clamp01(0.44 + (0.355 * xx + 0.47 * yy) / (d + 0.04))
        const line = clamp01(0.54 + thickness - d)
        const rim = clamp01(1.02 - Math.abs(d - thickness - 0.66))
        const opacity = f * (0.6 + 0.4 * strength)
        dst[p + 1] = Math.max(dst[p + 1], 255 * opacity * line)
        dst[p + 2] = Math.max(dst[p + 2], 255 * opacity * rim * light)
      }
  })
  if (!wear.released && wear.exposedFruit?.length) {
    for (const [x, y, r] of wear.exposedFruit) {
      const cx = pixel(x),
        cy = pixel(y),
        radius = r * N * 0.78
      for (let i = Math.max(0, Math.floor(cy - radius)); i < Math.min(N, cy + radius); i++)
        for (let j = Math.max(0, Math.floor(cx - radius)); j < Math.min(N, cx + radius); j++) {
          const p = (i * N + j) * 4
          if ((i + 0.5 - cy) ** 2 + (j + 0.5 - cx) ** 2 < radius * radius) dst[p + 1] = dst[p + 2] = 0
        }
    }
  }
  return dst
}
// Separately recorded displacement keeps the old toy's lattice and UVs intact.
// A recess travels with the vertex even if the toy is pulled, toggled or bagged.
export function applyDepth(mesh, field, character) {
  const down = character ? 0.026 : 0.032
  const delta = mesh.coat || (mesh.coat = new Float32Array(mesh.n * 3))
  for (let i = 0; i < delta.length; i += 3) {
    const x = Math.min(N - 4, Math.max(3, pixel(mesh.rest[i]) | 0))
    const y = Math.min(N - 4, Math.max(3, pixel(mesh.rest[i + 1]) | 0))
    const p = (y * N + x) * 4
    const c = field[p],
      left = field[p - 12],
      right = field[p + 12],
      top = field[p - 12 * N],
      bottom = field[p + 12 * N]
    const depth = (4 * c + left + right + top + bottom) / 2040
    const ridge = field[p + 2] / 255
    const front = clamp01(0.8 + mesh.rest[i + 2] * 5)
    const gx = field[p + 8 + 1] - field[p - 8 + 1],
      gy = field[p + 8 * N + 1] - field[p - 8 * N + 1]
    delta[i] = (front * ((right - left) * 0.0033 - gx * 0.0012)) / 255
    delta[i + 1] = (front * ((bottom - top) * 0.0033 - gy * 0.0012)) / 255
    delta[i + 2] = front * (ridge * 0.006 - depth * down - field[p + 1] * 0.000014)
  }
  return delta
}
export function makeShellMap(THREE) {
  const bytes = new Uint8Array(N * N * 4)
  const texture = new THREE.DataTexture(bytes, N, N, THREE.RGBAFormat, THREE.UnsignedByteType)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  texture.flipY = false
  texture.needsUpdate = true
  let last = null,
    version = -1
  function update(toy, model, time = Infinity) {
    const wear = toy.wear,
      recent = wear.chips[wear.chips.length - 1]
    const lastForce = Math.max(recent?.t ?? -Infinity, wear.lineAt ?? -Infinity)
    const step = wear.released ? 3 : Math.min(3, Math.max(0, Math.floor((time - lastForce) / 21)))
    const wave =
      wear.released && toy.tear ? Math.min(8, Math.max(0, Math.floor((time - toy.tear.t) / 40))) : 8
    // Unbroken pressure samples change the spring mesh only.
    const revision =
      (wear.scores?.length || 0) * 1000000000 +
      (wear.presses || 0) * 10000000 +
      100000 * (wear.zones?.left() || 0) +
      (wear.chips.length * 64 + (wear.released ? 32 : 0) + (wear.exposedFruit?.length || 0)) * 40 +
      step * 9 +
      wave
    if (wear !== last || revision !== version) {
      last = wear
      version = revision
      buildFracture(wear, bytes, step === 3 && wave === 8 ? Infinity : time)
      texture.needsUpdate = true
    }
    if (model.coatOwner === wear && model.coatVersion === version) return
    model.coatOwner = wear
    model.coatVersion = version
    const field = applyDepth(model.mesh, bytes, !!toy.character)
    let attr = model.geo.attributes.coatShift
    if (!attr) {
      attr = new THREE.BufferAttribute(field, 3).setUsage(THREE.DynamicDrawUsage)
      model.geo.setAttribute('coatShift', attr)
    }
    attr.needsUpdate = true
  }
  return { texture, update, dispose: () => texture.dispose() }
}
