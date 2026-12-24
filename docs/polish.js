// A surface-net cell can be almost a full cell away from its neighbour.
// Relax the connected quads, then put curved midpoints only on the visible
// horizon (including the inner horizons of folded cream and flying drops).
export function finishMesh(pos, nor, uv, injury, optics, faces, ct, st) {
  const capacity = pos.length / 3
  const shift = new Float32Array(pos.length),
    turn = new Float32Array(pos.length)
  const degree = new Uint8Array(capacity),
    eye = new Float32Array(capacity)
  const first = new Int32Array(capacity),
    next = new Int32Array(capacity),
    end = new Uint16Array(capacity)
  const output = new Uint16Array(faces.length)
  const { abs, min, max, sqrt } = Math
  function edge(a, b) {
    degree[a]++
    degree[b]++
    for (let i = 3 * a, j = 3 * b, k = 0; k < 3; k++, i++, j++) {
      const d = pos[j] - pos[i],
        e = nor[j] - nor[i]
      shift[i] += d
      shift[j] -= d
      turn[i] += e
      turn[j] -= e
    }
  }
  let count = 0,
    used = 0
  function split(a, b) {
    // One shared sample on both sides of every subdivided edge. The
    // decision depends only on its endpoints, even on a non-manifold fold.
    const u = eye[a],
      v = eye[b]
    if ((u > 0.57 && v > 0.57) || (u < -0.57 && v < -0.57)) return -1
    if (b < a) {
      const c = a
      a = b
      b = c
    }
    for (let k = first[a]; k !== -1; k = next[k]) if (end[k] === b) return k
    if (count === capacity) return -1
    const x = a * 3,
      y = b * 3,
      z = count * 3
    const dx = pos[y] - pos[x],
      dy = pos[y + 1] - pos[x + 1],
      dz = pos[y + 2] - pos[x + 2]
    const la = dx * nor[x] + dy * nor[x + 1] + dz * nor[x + 2]
    const lb = dx * nor[y] + dy * nor[y + 1] + dz * nor[y + 2]
    // Cubic Hermite midpoint, capped for nearly opposed normals.
    const w = 0.125 * min(1, 1 + nor[x] * nor[y] + nor[x + 1] * nor[y + 1] + nor[x + 2] * nor[y + 2])
    for (let k = 0; k < 3; k++) {
      pos[z + k] = 0.5 * (pos[x + k] + pos[y + k]) + w * (lb * nor[y + k] - la * nor[x + k])
      nor[z + k] = 0.5 * (nor[x + k] + nor[y + k])
    }
    pos[z + 2] = max(0.003, pos[z + 2])
    for (let k = 0; k < 2; k++) {
      const i = a * 2 + k,
        j = b * 2 + k,
        l = count * 2 + k
      uv[l] = (uv[i] + uv[j]) * 0.5
      injury[l] = (injury[i] + injury[j]) * 0.5
      optics[l] = (optics[i] + optics[j]) * 0.5
    }
    next[count] = first[a]
    first[a] = count
    end[count] = b
    return count++
  }
  function tri(a, b, c) {
    output[used++] = a
    output[used++] = b
    output[used++] = c
  }
  function halves(a, b, c, ab, bc) {
    tri(ab, b, bc)
    tri(a, ab, c)
    tri(ab, bc, c)
  }
  // Smooth only the band where the surface turns out of view. Adjacent
  // rows of cells can otherwise alternate between the front and back of
  // the silhouette as the material moves by less than a cell.
  function rimEdge(a, b) {
    const i = 3 * a,
      j = 3 * b
    if (abs(eye[a]) > 0.66 && abs(eye[b]) > 0.66) return
    const x = pos[j] - pos[i],
      y = pos[j + 1] - pos[i + 1],
      z = pos[j + 2] - pos[i + 2]
    shift[i] += x
    shift[j] -= x
    shift[i + 1] += y
    shift[j + 1] -= y
    shift[i + 2] += z
    shift[j + 2] -= z
  }

  function sum(a, b, c) {
    degree[a] += 2
    const x = a * 3,
      y = b * 3,
      z = c * 3
    shift[x] += pos[y] + pos[z] - 2 * pos[x]
    shift[x + 1] += pos[y + 1] + pos[z + 1] - 2 * pos[x + 1]
    shift[x + 2] += pos[y + 2] + pos[z + 2] - 2 * pos[x + 2]
  }
  function polish(n, nf, grains) {
    count = n
    used = 0
    shift.fill(0, 0, n * 3)
    turn.fill(0, 0, n * 3)
    degree.fill(0, 0, n)
    for (let j = 0; j < nf; j += 6) {
      const a = faces[j],
        b = faces[j + 1],
        c = faces[j + 2],
        d = faces[j + 5]
      edge(a, b)
      edge(b, c)
      edge(c, d)
      edge(d, a)
    }
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const inv = 1 / max(1, degree[i]),
        f = (0.54 - 0.14 * grains) * inv
      let x = nor[j] + f * turn[j],
        y = nor[j + 1] + f * turn[j + 1],
        z = nor[j + 2] + f * turn[j + 2]
      const l = 1 / sqrt(0.00000001 + x * x + y * y + z * z)
      nor[j] = x *= l
      nor[j + 1] = y *= l
      nor[j + 2] = z *= l
      eye[i] = z * ct - y * st
      // Keep most curvature at the tips of jets. Tangential redistribution
      // can be larger without eating into a narrow strand or filling a hole.
      const s = shift[j],
        t = shift[j + 1],
        r = shift[j + 2],
        flat = s * x + t * y + r * z
      const keep = min(0.72, 0.36 + abs(flat) * inv * 6) * (0.38 + 0.62 * min(1, abs(eye[i]) * 2))
      const k = inv * (0.65 - 0.12 * min(1, optics[i * 2 + 1]))
      pos[j] += k * (s - flat * keep * x)
      pos[j + 1] += k * (t - flat * keep * y)
      pos[j + 2] = max(0.003, pos[j + 2] + k * (r - flat * keep * z))
    }
    shift.fill(0, 0, n * 3)
    for (let j = 0; j < nf; j += 6) {
      const a = faces[j],
        b = faces[j + 1],
        c = faces[j + 2],
        d = faces[j + 5]
      rimEdge(a, b)
      rimEdge(b, c)
      rimEdge(c, d)
      rimEdge(d, a)
    }
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const view = abs(eye[i])
      if (view >= 0.66) continue
      const k = (0.76 * min(1, (0.66 - view) * 2.5)) / max(1, degree[i])
      pos[j] += k * shift[j]
      pos[j + 1] += k * shift[j + 1]
      pos[j + 2] = max(0.003, pos[j + 2] + k * shift[j + 2])
    }
    // Worst case is four faces per source triangle. Avoid partial output.
    if (nf * 4 > output.length) return n
    first.fill(-1, 0, n)
    for (let j = 0; j < nf; j += 3) {
      const a = faces[j],
        b = faces[j + 1],
        c = faces[j + 2]
      if (
        (eye[a] > 0.57 && eye[b] > 0.57 && eye[c] > 0.57) ||
        (eye[a] < -0.57 && eye[b] < -0.57 && eye[c] < -0.57)
      ) {
        tri(a, b, c)
        continue
      }
      const ab = split(a, b),
        bc = split(b, c),
        ca = split(c, a)
      if (ab >= 0 && bc >= 0 && ca >= 0) {
        tri(a, ab, ca)
        tri(ab, b, bc)
        tri(ca, bc, c)
        tri(ab, bc, ca)
      } else if (ab >= 0 && bc >= 0) halves(a, b, c, ab, bc)
      else if (bc >= 0 && ca >= 0) halves(b, c, a, bc, ca)
      else if (ca >= 0 && ab >= 0) halves(c, a, b, ca, ab)
      else if (ab >= 0) {
        tri(a, ab, c)
        tri(ab, b, c)
      } else if (bc >= 0) {
        tri(b, bc, a)
        tri(bc, c, a)
      } else if (ca >= 0) {
        tri(c, ca, b)
        tri(ca, a, b)
      } else tri(a, b, c)
    }

    // The subdivided one-ring includes diagonal silhouette edges of a
    // thin pool. Smooth it twice, leaving the face of the fold untouched.
    for (let i = n; i < count; i++) eye[i] = nor[3 * i + 2] * ct - nor[3 * i + 1] * st
    for (let pass = 0; pass < 2; pass++) {
      shift.fill(0, 0, count * 3)
      degree.fill(0, 0, count)
      for (let j = 0; j < used; j += 3) {
        const a = output[j],
          b = output[j + 1],
          c = output[j + 2]
        if (a < n && b < n && c < n) continue
        sum(a, b, c)
        sum(b, c, a)
        sum(c, a, b)
      }
      for (let i = 0, j = 0; i < count; i++, j += 3) {
        if (!degree[i]) continue
        const w = (0.7 * min(1, max(0, (0.55 - abs(eye[i])) * 3.4))) / degree[i]
        pos[j] += w * shift[j]
        pos[j + 1] += w * shift[j + 1]
        pos[j + 2] = max(0.003, pos[j + 2] + w * shift[j + 2])
      }
    }
    faces.set(output.subarray(0, used))
    return count
  }
  return {
    polish,
    get size() {
      return used
    },
  }
}
