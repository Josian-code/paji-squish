import { fitAxis } from './pouchSpace.js'
// Taut envelope of the moving toy. Its projected front surface supports the film
// and the maximum slope spans the valleys between grapes and shell spikes.
export const divisions = 40
export function makeDrape() {
  const m = divisions,
    n = m + 1
  const height = new Float32Array(n * n)
  const temp = new Float32Array(n * n)
  const field = new Float32Array(3 * n * n)
  const step = 0.8 / m,
    corner = step * Math.SQRT2
  function follow({ rest, dyn }, tear, gap, impulse) {
    height.fill(0)
    for (let j = 0; j < rest.length; j += 3) {
      let x = rest[j] + dyn[j],
        y = rest[j + 1] + dyn[j + 1] - 0.31 * dyn[j + 2]
      if (gap) {
        const [dx, dy] = tear.dir,
          [mx, my] = tear.mid
        const side = (rest[j] - mx) * dx + (rest[j + 1] - my) * dy >= 0 ? gap : -gap
        x += dx * side
        y += dy * side
      } else if (impulse) {
        x *= 1 + impulse * 0.058
        y = y * (1 + impulse * 0.058) + impulse * 0.009
      }
      const u = Math.round((fitAxis(x) + 0.5) * m),
        v = Math.round((fitAxis(y) + 0.5) * m)
      if (u <= 0 || v <= 0 || u >= m || v >= m) continue
      const z = 0.036 + 0.61 * (rest[j + 2] + dyn[j + 2])
      const p = u + v * n
      if (z > height[p]) height[p] = z
    }
    if (tear?.pool)
      for (const a of tear.pool.mass) {
        const i = Math.round((a.x + 0.5) * m),
          j = Math.round((a.y + 0.5) * m)
        if (i > 0 && i < m && j > 0 && j < m)
          height[i + j * n] = Math.max(height[i + j * n], 0.059 + 0.71 * a.r)
      }
    for (let d = 1; d >= -1; d -= 2) {
      for (let j = 1; j < m; j++) {
        for (let i = 1; i < m; i++) {
          const p = d === 1 ? j * n + i : n * n - 1 - (j * n + i)
          height[p] = Math.max(
            height[p],
            height[p - d] - step,
            height[p - d * n] - step,
            height[p - d * n - 1] - corner,
            height[p - d * n + 1] - corner,
          )
        }
      }
    }
    // Smooth the contact ridge, pin the heat seal to the table.
    for (let pass = 0; pass < 3; pass++) {
      for (let p = n + 1; p < n * m - 1; p++)
        temp[p] = (height[p - 1] + 2 * height[p] + height[p + 1]) * 0.25
      for (let j = 1; j < m; j++) {
        for (let i = 1; i < m; i++) {
          const p = j * n + i
          const seal = Math.min(1, Math.min(i, j, m - i, m - j) * 0.32)
          height[p] = (temp[p - n] + 2 * temp[p] + temp[p + n]) * 0.25 * seal
        }
      }
    }
    for (let j = 1; j < m; j++) {
      for (let i = 1; i < m; i++) {
        const p = j * n + i
        field[p * 3] = (height[p - 1] - height[p + 1]) * m * 0.5
        field[p * 3 + 1] = (height[p - n] - height[p + n]) * m * 0.5
        field[p * 3 + 2] = height[p]
      }
    }
    return field
  }
  return { field, follow }
}
