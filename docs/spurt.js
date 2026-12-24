// Short-lived filaments are additional samples of the same implicit surface
// as the filling. A jet joins the lip, necks down and pinches off into drops.
import { clamp } from './catalog.js'
const { min, max, sin, cos, sqrt, hypot } = Math
const ease = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const styles = [
  null,
  null,
  // branches, reach, lift, width, time to pinch off, floor rebound
  [4, 0.44, 0.24, 0.24, 0.33, 0.03], // clay
  [8, 1.26, 0.68, 0.168, 0.235, 0.025], // liquid
  [6, 1.02, 0.72, 0.192, 0.264, 0.36], // jelly
  [5, 0.58, 0.45, 0.212, 0.31, 0.055], // cream
  [4, 0.98, 0.38, 0.175, 0.47, 0.12], // candy
  [8, 1.12, 0.64, 0.155, 0.224, 0.16], // sparkling gel
]
export function makeSpurt(m, packed, points) {
  const samples = [],
    cache = [],
    rays = []
  let seed = 9081
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function fire(u, v, dir, finish = false, grip = false) {
    if (m.dry) return
    seed = (seed + Math.round(773 * u + 1433 * v) + 311 * points.length + 751 * m.mode) >>> 0
    let [branches, reach, rise, width, neck, bounce] = styles[m.mode]
    if (m.mode === 3) {
      reach *= 1.15 - 0.47 * m.paste
      width *= 0.81 + 0.31 * m.paste
      neck *= 0.71 + 0.79 * m.paste
      branches -= Math.round(3 * m.paste)
    }
    reach *= m.jet
    width *= 0.91 + 0.18 * m.cohesion
    rise *= 0.94 + 0.25 * m.jet
    neck *= 0.79 + 0.51 * m.cohesion
    if (m.type === 'ice' || m.type === 'clay') branches = 3
    if (m.type === 'frappe' || m.type === 'shake') branches = 6
    const amount = sqrt(m.volume)
    const erupt = finish && grip
    const wet = m.mode === 3 || m.mode === 4 || m.mode === 7
    const liftOff = erupt && (wet || m.type === 'shake' || m.type === 'frappe' || m.type === 'yolk')
    if (erupt) {
      // The initial fan clears the silhouette before gravity curls the tips.
      // Shorter branches still join the breach as the longer ones pinch off.
      if (m.mode === 5) reach *= liftOff ? 2.06 : 1.39
      else if (m.mode === 4) reach *= 1.29
      rise *= 1.24
      neck *= wet ? 0.79 : 0.65
    }
    const scale = (finish ? 1.34 : grip ? 1 : 0.72) * (0.65 + 0.35 * amount) * (0.86 + 0.14 * m.soft)
    const direction = dir ? Math.atan2(-dir[1], dir[0]) : random() * 6.283
    const swipe = dir && !finish && !grip
    const count = swipe ? 3 : Math.round((branches + (finish ? 3 : 0)) * (0.75 + 0.25 * amount))
    let top = 0.4,
      bestZ = Number.POSITIVE_INFINITY
    for (const p of points) {
      const d = (p.x - u) ** 2 + (p.y * 0.95385 + p.z * 0.3003 - v) ** 2 - p.z * 0.075
      if (d < bestZ) {
        bestZ = d
        top = p.z
      }
    }
    top = clamp(top + 0.052, 0.19, 0.84)
    // y here is the projected material coordinate. At launch, every
    // branch starts inside the same visible breach, even on a tilted pad.
    const y = (v - top * 0.3003) / 0.95385
    let ink = 0,
      best = Infinity
    if (m.mix)
      for (const p of points) {
        const d = (p.x - u) ** 2 + (p.y * 0.95385 + p.z * 0.3003 - v) ** 2 + 0.15 * (p.z - top) ** 2
        if (d < best) {
          ink = p.ink
          best = d
        }
      }
    for (let j = 0; j < count; j++) {
      const n = random(),
        ang =
          direction +
          (dir ? (!swipe && j % 2 ? Math.PI : 0) + (n - 0.5) * 1.56 : (6.283 * (j + 0.68 * n)) / count)
      const leading = liftOff && (j === 0 || n > 0.36)
      const speed = (0.51 + random() * 0.82) * reach * scale * (leading ? 1.21 : erupt ? 0.82 : 1)
      const t = (erupt ? 0.161 : 0.205) + 0.13 * random()
      const dx = cos(ang) * speed,
        dy = sin(ang) * speed
      const z = min(0.83, rise * scale * (0.65 + 0.52 * random()))
      const cap = (6.14 + 2.89 * n) / max(0.01, speed)
      const vx = dx * min(cap, 1 / t),
        vy = dy * min(cap, 1 / t)
      const r = width * (0.61 + 0.54 * random()) * (0.78 + 0.22 * amount) * (swipe ? 0.82 : 1)
      const tilt = (random() - 0.5) * (erupt ? 1.87 : 1)
      if (rays.length >= 24) detach(rays.shift())
      const ray = {
        u,
        v,
        y,
        top,
        ink,
        vx,
        vy,
        tilt,
        r,
        z,
        age: j === 0 ? 0 : -(erupt ? 0.049 : 0.021) * random(),
        neck: neck * (0.79 + 0.54 * n),
        bounce,
        lift: sqrt(2 * 17 * z),
        tip: null,
      }
      if (leading) {
        // Borrow one exposed particle for each leading drop. It returns
        // to the contact solver at landing and can be swept up or pinched.
        let best = 0.46
        for (const p of points) {
          if (!p.cap || p.ray || !p.loose) continue
          const d =
            (p.x - u - 0.13 * cos(ang)) ** 2 +
            (p.y - y - 0.13 * sin(ang)) ** 2 +
            0.06 * (p.z - top) ** 2
          if (d < best) {
            best = d
            ray.tip = p
          }
        }
        const p = ray.tip
        if (p) {
          p.ray = ray
          p.kick = 0
          p.delay = 0
          p.flight = 0.1
          p.drop = 0.12 + 0.87 * random() ** 1.6
          ray.ink = p.ink
          p.trailX = cos(ang)
          p.trailY = sin(ang)
        }
      }
      rays.push(ray)
    }
    for (const p of points) {
      const dx = p.x - u,
        dy = p.y * 0.95385 + p.z * 0.3003 - v,
        d2 = dx * dx + dy * dy
      if (d2 > 0.164 || p.level < 0.38) continue
      const weight = ease(1 - d2 / 0.164) * p.level
      if (!p.loose && weight < 0.28) continue
      const speed = scale * weight * (0.048 + 0.024 * reach) * (1 - 0.47 * m.cohesion)
      const inv = 1 / (sqrt(d2) + 0.051)
      p.hot = 1
      p.damage = 1
      p.loose = true
      p.mix = max(0.34, p.mix)
      p.vx += speed * dx * inv
      p.vy += speed * dy * inv
      p.vz = max(p.vz, speed * (0.61 + rise))
      p.flight = max(0.23, p.flight)
    }
  }
  function detach(j) {
    const p = j.tip
    if (p && p.ray === j) {
      p.ray = null
      p.delay = 0
      p.flight = 0
      p.vx = j.vx * 0.002
      p.vy = j.vy * 0.002
      p.vz = 0.003 + j.bounce * 0.018
    }
    j.tip = null
  }
  function put(j, x, y, z, r, mass) {
    if (r < 0.058) return
    const i = samples.length,
      p = cache[i] || (cache[i] = { mix: 0.12, w: 0.42, damage: 1 })
    const limit = packed() ? 1.045 : 1.92
    p.ink = j.ink
    p.worked = 0.23
    p.u = j.u
    p.v = j.v
    p.x = clamp(x, -limit, limit)
    p.y = clamp(y, -limit, limit)
    p.z = clamp(z, 0.057, 1.49)
    p.r = min(0.284, r)
    p.mass = mass
    samples.push(p)
  }
  function tick(dt, size) {
    samples.length = 0
    const span = packed() ? 1.0 : min(1.84, 0.418 / size)
    for (let i = rays.length - 1; i >= 0; i--) {
      const j = rays[i],
        t = (j.age += dt)
      if (t < 0) continue
      const land = (j.lift + sqrt(j.lift * j.lift + 34 * (j.top - 0.071))) / 17
      const after = max(0, t - land),
        air = min(land, t)
      if (after > 0.29) {
        detach(j)
        rays[i] = rays[rays.length - 1]
        rays.pop()
        continue
      }
      const drag = 3.23 + 0.38 * j.tilt
      const age = (1 - Math.exp(-air * drag)) / drag + min(0.07, after) * 0.27
      const px = j.u + j.vx * age,
        py = j.y + j.vy * age
      const bound = span * (0.947 - 0.083 * j.tilt * j.tilt)
      const x = clamp(px, -bound, bound) * 1.29 - 0.29 * px,
        y = clamp(py, -bound, bound) * 1.29 - 0.29 * py
      const height =
        j.top + j.lift * air - 8.5 * air * air + max(0, j.bounce * after * 4 - 8.5 * after * after)
      const z = min(1.47, height)
      if (j.tip) {
        const p = j.tip
        if (p.ray !== j) {
          rays[i] = rays[rays.length - 1]
          rays.pop()
          continue
        }
        p.x = clamp(x, -span, span)
        p.y = clamp(y, -span, span)
        p.z = z
        if (t >= land) detach(j)
      }
      const f = ease(0.66 + t * 13) * (1 - ease((after - 0.06) / 0.23))
      put(j, x, y, z, j.r * f * (1 + 0.24 * ease(after * 26)), 2.4)
      // A trailing taper follows velocity, compressing into the landing spot.
      const close = ease((land - t) * 10) * ease(t * 17)
      if (close > 0.02) {
        const back = (0.026 * close) / (1 + air * 2.9)
        put(j, x - back * j.vx, y - back * j.vy, z - back * (j.lift - 17 * air), j.r * f * 0.85, 2.04)
        put(
          j,
          x - 1.55 * back * j.vx,
          y - 1.55 * back * j.vy,
          z - 1.55 * back * (j.lift - 17 * air),
          j.r * f * 0.63,
          1.87,
        )
      }
      const thread = 1 - ease((t - j.neck * 0.8) / (j.neck * 0.62))
      if (thread > 0) {
        const dx = x - j.u,
          dy = y - j.y
        const n = min(16, Math.ceil(hypot(dx, dy, z - j.top) / (0.54 * j.r)))
        for (let k = 0; k < n; k++) {
          const a = k / n,
            b = a * (1 - a)
          const waist = ease(t * 5.4) * ease(b * 4)
          const rad =
            j.r * (1.67 - 0.74 * a - 1.53 * b - 0.25 * waist + 0.086 * sin(9 * a + 7 * j.tilt)) * thread
          put(
            j,
            j.u + dx * a - j.tilt * dy * b,
            j.y + dy * a + j.tilt * dx * b,
            j.top - 0.15 * (1 - a) + a * (z - j.top) + b * j.z * (1.38 + 0.41 * j.tilt),
            rad,
            1.68,
          )
        }
      }
      if (j.r < 0.17 && t > j.neck * 1.1 && t < land) {
        put(
          j,
          j.u + (x - j.u) * 0.77,
          j.y + (y - j.y) * 0.77,
          max(0.055, z * 0.81),
          j.r * 0.68 * ease((land - t) * 11),
          2.5,
        )
      }
    }
    return rays.length > 0
  }
  function clear() {
    for (const j of rays) detach(j)
    samples.length = 0
    rays.length = 0
  }
  return { fire, tick, clear, samples }
}
