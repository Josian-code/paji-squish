// Voronoi shell in original mesh coordinates. Clip the boundary against nearby seeds.
export function cellsForToy(item) {
  let seed = 1234 + item * 89,
    random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const m = 30,
    grid = [],
    cells = []
  for (let i = 0; i < m * m; i++)
    grid.push([
      ((i % m) + 0.005 + random() * 0.99) / m - 0.5,
      (Math.floor(i / m) + 0.005 + random() * 0.99) / m - 0.5,
    ])
  // Reuse two clipping buffers across all sites. Only the final outline
  // escapes, so interim half-plane clips allocate no arrays or closures.
  let ax = new Float64Array(32),
    ay = new Float64Array(32)
  let bx = new Float64Array(32),
    by = new Float64Array(32)
  grid.forEach(([x, y], k) => {
    ax[0] = ax[3] = ay[0] = ay[1] = -0.55
    ax[1] = ax[2] = ay[2] = ay[3] = 0.55
    let size = 4
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const n = k + j * m + i
        if (n === k || !grid[n] || Math.abs((n % m) - (k % m)) > 2) continue
        const a = grid[n][0],
          b = grid[n][1]
        const u = a - x,
          v = b - y,
          mx = (x + a) / 2,
          my = (b + y) / 2
        let count = 0
        for (let l = 0; l < size; l++) {
          const next = (l + 1) % size
          const da = (ax[l] - mx) * u + (ay[l] - my) * v
          const db = (ax[next] - mx) * u + (ay[next] - my) * v
          if (da <= 0) {
            bx[count] = ax[l]
            by[count++] = ay[l]
          }
          if (da > 0 !== db > 0) {
            const t = da / (da - db)
            bx[count] = ax[l] + (ax[next] - ax[l]) * t
            by[count++] = ay[l] + (ay[next] - ay[l]) * t
          }
        }
        const tx = ax,
          ty = ay
        ax = bx
        ay = by
        bx = tx
        by = ty
        size = count
      }
    }
    const poly = []
    for (let i = 0; i < size; i++) poly.push([ax[i], ay[i]])
    let jag = []
    for (let i = 0; i < poly.length; i++) {
      let a = poly[i],
        b = poly[(i + 1) % poly.length],
        d = Math.hypot(a[0] - b[0], a[1] - b[1])
      jag.push(a)
      if (d > 0.014) {
        const hash = Math.sin((a[0] + b[0]) * 91 + (a[1] + b[1]) * 164)
        const t = 0.5 + Math.sign(a[0] - b[0]) * 0.17 * hash
        // Bound the kink by the narrower fan triangle. Both seeds
        // bordering a Voronoi edge are equidistant from its endpoints,
        // so this yields the same kink on both halves of the seam.
        const cross = (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x)
        const arm = Math.max(Math.hypot(a[0] - x, a[1] - y), Math.hypot(b[0] - x, b[1] - y))
        const bump = Math.min(0.0026, (0.2 * Math.abs(cross)) / arm)
        jag.push([
          a[0] * t + b[0] * (1 - t) + bump * hash,
          a[1] * t + b[1] * (1 - t) + bump * Math.cos(17 * hash),
        ])
      }
    }
    cells.push({ x, y, poly: jag, v: 0, t: 0.69 + random() * 0.69, r: random() })
  })
  return cells
}
