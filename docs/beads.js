// Once a landing bead has no neighbours, its radius can be smaller than
// the surface-net spacing. Fit an oriented cap to that particle in the
// same vertex/index buffer until it touches another part of the filling.
const slices = 20,
  rings = 9
const { cos, sin, PI, max, sqrt } = Math
export function makeBeads(pos, nor, uv, bruise, optics, faces) {
  const beads = []
  const ca = [],
    sa = [],
    sz = [],
    cz = []
  for (let i = 0; i < slices; i++) {
    ca.push(cos((2 * PI * i) / slices))
    sa.push(sin((2 * PI * i) / slices))
  }
  for (let i = 1; i <= rings; i++) {
    const theta = (i * PI) / (rings + 1)
    sz.push(sin(theta))
    cz.push(cos(theta))
  }
  function separate(p, points) {
    if (!p.drop || p.ray || p.z > 0.173 || beads.length >= 16) return false
    // Rejoin the bulk field before contact. Use the spatial positions
    // after the solver step so a drop can be picked up on the next frame.
    for (const b of points) {
      if (p !== b && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 + (b.z - p.z) ** 2 < 0.086) return false
    }
    beads.push(p)
    return true
  }
  let count, nf
  function triangle(a, b, c) {
    faces[nf++] = a
    faces[nf++] = b
    faces[nf++] = c
  }
  function append(n, indices, mix) {
    count = n
    nf = indices
    for (const p of beads) {
      const start = count
      if (count + 2 + rings * slices > pos.length / 3 || nf + 6 * rings * slices > faces.length) break
      const u = p.trailX,
        v = p.trailY
      const radius = 0.048 + 0.082 * p.drop
      const l = radius * (1.36 + 0.24 * p.id),
        h = radius * 0.68
      const ink = mix
        ? mix + (Math.min(1, max(0, 0.5 + (mix - p.ink) * 16)) - mix) * (1 - p.worked * 0.43)
        : 0
      for (let j = -1; j <= rings; j++) {
        const r = j < 0 || j === rings ? 0 : sz[j],
          z = j < 0 ? 1 : j === rings ? -1 : cz[j]
        for (let i = 0; i < (r ? slices : 1); i++) {
          const a = ca[i] * r,
            b = sa[i] * r,
            w = 1 + 0.27 * a
          const dx = l * (a - 0.22),
            dy = radius * b * w
          const k = count * 3
          pos[k] = p.x + dx * u - dy * v
          pos[k + 1] = p.y + dx * v + dy * u
          pos[k + 2] = max(0.003, h * (z * w + 0.69) + max(0, p.z - 0.079))
          const x = (a - (0.27 * (b * b + z * z)) / w) / l,
            y = b / (w * radius),
            t = z / (w * h),
            inv = 1 / sqrt(x * x + y * y + t * t)
          nor[k] = (u * x - v * y) * inv
          nor[k + 1] = (v * x + u * y) * inv
          nor[k + 2] = t * inv
          uv[count * 2] = p.u
          uv[count * 2 + 1] = p.v
          bruise[count * 2] = 1
          bruise[count * 2 + 1] = ink
          optics[count * 2] = 0.04 + 0.043 * max(0, z)
          optics[count * 2 + 1] = p.grit * 0.21
          count++
        }
      }
      for (let j = 0; j < rings; j++)
        for (let i = 0; i < slices; i++) {
          const a = start + 1 + j * slices + i,
            b = start + 1 + j * slices + ((i + 1) % slices)
          if (j === 0) triangle(start, a, b)
          if (j === rings - 1) triangle(a, count - 1, b)
          else {
            triangle(a, a + slices, b)
            triangle(b, a + slices, b + slices)
          }
        }
    }
    beads.length = 0
    return count
  }
  return {
    separate,
    append,
    get size() {
      return nf
    },
  }
}
