import { clamp, dist } from './catalog.js'
import { rebound } from './pouchSpace.js'
import { wetPoint } from './inclusions.js'
import { ct, st, offset } from './pulp.js'

// Pressure releases gas. Large bubbles stay on the surface and tiny ones fizz out.
// The clock advances only while the toy is being played.
export function makeFizz(item, material, bagged, film, sound, shake, body) {
  const active =
    material.mode === 7 ||
    material.core === 'soda' ||
    (!material.custom &&
      !material.dry &&
      ([57, 68, 6, 20, 21, 23, 25, 44, 46, 48, 49, 54].includes(item) || material.kind === 'foam'))
  const foam = material.kind === 'foam'
  const strong = foam || material.core === 'soda' || material.core === 'pearl'
  const pearl = material.core === 'pearl'
  const drops = []
  const soda =
    active &&
    !material.dry &&
    (material.type === 'fizz' || material.type === 'foam' || material.core === 'soda')
  const mist = []
  let swirl = 0,
    ventAt = -1
  // Dense condensation leaves the rupture before the slower surface
  // bubbles. Split jets follow the actual direction of separation.
  function vent(x, y, pressure, count, dir) {
    if (!soda) return
    const angle = dir ? Math.atan2(dir[1], dir[0]) : -1.57
    for (let i = 0; i < count && mist.length < 36; i++) {
      const seed = (++swirl * 0.618034) % 1
      const a = angle + (dir && i % 2 ? Math.PI : 0) + (seed - 0.5) * (dir ? 1.56 : 3.9)
      const v = (0.23 + 0.61 * pressure) * (0.52 + 0.46 * Math.sin(swirl * 1.57) ** 2)
      const q = swirl * 2.37
      mist.push({
        x,
        y,
        z: 0.008,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * 0.61,
        vz: (0.23 + 0.63 * pressure) * (0.57 + 0.51 * seed),
        q,
        r: (0.079 + 0.053 * Math.cos(q) ** 2) * (0.64 + 0.48 * pressure),
        strength: (material.type === 'foam' ? 0.69 : 1) * (0.177 + 0.202 * pressure),
        age: -0.008 * i,
        life: 0.53 + 0.39 * seed + 0.42 * pressure,
      })
    }
    ventAt = elapsed
  }
  let duration = 0,
    remainingGas = 0,
    nextPuff = 0,
    sourceX = 0,
    sourceY = 0
  let last = -1,
    elapsed = 0,
    voice = -1,
    seq = 0
  function emit(x, y, count, small = false, playable = true) {
    if (!active || (!small && count < 8 && elapsed - last < 0.092)) return
    if (!small) last = elapsed
    for (let j = 0; j < count; j++) {
      const a = 2.4 * (j + (seq++ % 5) * 0.037) + elapsed * 3
      const large = !small && j % (pearl ? 3 : 4) === 0 && (playable || strong)
      const r =
        (large ? 0.031 + Math.random() * 0.024 : 0.004 + Math.random() * 0.011) * (foam ? 1.08 : 1)
      const d = (small ? 0.086 : 0.122 + Math.random() * 0.163) * (large ? 1 : 0.83)
      let u = rebound(x + d * Math.cos(a), r),
        v = rebound(y + d * Math.sin(a), r)
      if (large && drops.some((p) => p.large && !p.popping && dist(p.u, p.v, u, v) < r + p.r)) continue
      if (drops.length >= 38) {
        const k = drops.findIndex((p) => !p.large)
        if (k < 0) break
        drops.splice(k, 1)
      }
      drops.push({
        x,
        y,
        ox: x,
        oy: y,
        u,
        v,
        r,
        large,
        size: 0,
        age: -j * (small ? 0.003 : 0.012),
        phase: a,
        life: large
          ? playable
            ? 3.9 + Math.random() * 1.4
            : pearl
              ? 1.24
              : 0.75
          : 0.41 + Math.random() * 0.69,
        popping: 0,
      })
    }
  }
  function find(x, y) {
    let target = null,
      score = 1
    for (const p of drops) {
      if (!p.large || p.popping || p.age < 0.16) continue
      const [u, v] = bagged() ? film.warp(p.x, p.y) : [p.x, p.y]
      const d = dist(u, v, x, y) / Math.max(0.048, p.size * 1.11)
      if (d < score) {
        score = d
        target = p
      }
    }
    return target
  }
  function pop(p) {
    if (!p || p.popping || !drops.includes(p)) return false
    p.popping = 0.001
    emit(p.x, p.y, 5, true)
    vent(p.x, p.y, 0.28, 3)
    sound.one('fizz', 0.92, 0.94)
    shake('pearl')
    voice = elapsed
    return true
  }
  function advance(dt, release) {
    elapsed += dt
    for (let i = mist.length - 1; i >= 0; i--) {
      const p = mist[i]
      p.age += dt
      if (p.age >= p.life) {
        mist.splice(i, 1)
        continue
      }
      if (p.age <= 0) continue
      const k = Math.min(dt, p.age),
        drag = Math.exp(-3.1 * k)
      p.vx = p.vx * drag + k * 0.34 * Math.cos(p.q + p.age * 5)
      p.vy = p.vy * drag - 0.285 * k
      p.vz = p.vz * Math.exp(-2.31 * k) + 0.08 * k
      p.z += k * p.vz
      p.x += k * p.vx
      p.y += k * p.vy
      if (bagged()) {
        p.x = rebound(p.x, 0.066)
        p.y = rebound(p.y, 0.071)
        p.z = Math.min(0.072, p.z)
      }
    }
    if (remainingGas > 0) {
      remainingGas -= dt
      nextPuff -= dt
      if (nextPuff <= 0) {
        const pressure = clamp(remainingGas / duration)
        const tail = duration > 1 ? 1 : 0.19
        const x = sourceX + Math.sin(elapsed * 32) * (0.022 + 0.15 * (1 - pressure) * tail)
        const y = sourceY + 0.19 * (1 - pressure) * tail
        emit(x, y, Math.ceil(2 + pressure * 6 * tail), true)
        if (pressure > 0.19) vent(x, y, pressure * 0.63, pressure > 0.56 ? 3 : 1)
        nextPuff = 0.05 + 0.27 * (1 - pressure) ** 2
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i]
      p.age += dt
      if (p.age < 0) continue
      if (p.popping) {
        p.popping += dt
        if (p.popping > 0.14) drops.splice(i, 1)
        continue
      }
      const f = 1 - (1 - clamp(p.age / 0.34)) ** 3
      const bob = Math.sin(p.age * 7 + p.phase)
      p.size = p.r * clamp(p.age * 7) * (1 + 0.038 * bob)
      p.x = rebound(p.ox + (p.u - p.ox) * f + f * bob * 0.014, p.size)
      p.y = rebound(p.oy + (p.v - p.oy) * f - p.age * (p.large ? 0.024 : 0.106), p.size)
      if (soda && body && p.large && p.age > 0.26) {
        if (p.carrier === undefined) p.carrier = wetPoint(body, p.x, p.y, 0.105) || null
        if (p.carrier) {
          const a = p.carrier,
            s = body.size(),
            lock = clamp((p.age - 0.26) * 5)
          p.x += (a.x * s - p.x) * lock
          p.y += ((offset - a.y * ct - a.z * st) * s - p.y) * lock
        }
      }
      if (p.age > p.life) {
        p.popping = 0.001
        if (release && elapsed - voice > 0.148 && p.age < 1.55 && p.r > 0.018) {
          sound.one('fizz', 0.26)
          voice = elapsed
        }
      }
    }
    return drops.length > 0 || remainingGas > 0 || mist.length > 0
  }
  return {
    drops,
    mist,
    advance,
    find,
    pop,
    get remaining() {
      let count = 0
      for (const p of drops) if (p.large && !p.popping && p.age >= 0.16) count++
      return count
    },
    press(x, y, after, rub, opened, dx = 0, dy = 0) {
      if (soda && after && elapsed - ventAt > 0.16) {
        vent(x, y, rub ? 0.21 : 0.42, rub ? 2 : 5)
        emit(x, y, rub ? 3 : 6, true)
      }
      if (soda && after && rub) {
        for (const p of drops) {
          const f = clamp(1 - dist(x, y, p.x, p.y) / 0.27)
          p.u = rebound(p.u + f * dx * 1.6, p.r)
          p.v = rebound(p.v + f * dy * 1.6, p.r)
        }
      }
      if (active && opened && !after) {
        emit(x, y, Math.ceil((rub ? 3 : strong ? 8 : 2) * material.volume), false, true)
        if (soda && !rub) {
          vent(x, y, 0.57, 8)
          remainingGas = duration = 0.42 * material.volume
          sourceX = x
          sourceY = y
          nextPuff = 0.092
        }
      }
    },
    burst(x, y, silent = false, dir = null) {
      if (active) {
        if (!soda) drops.length = 0
        else if (!silent) {
          if (mist.length > 12) mist.splice(0, mist.length - 12)
          vent(x, y, 1, 19, dir)
          remainingGas = duration = 1.85
          sourceX = x
          sourceY = y
          nextPuff = 0.11
        }
        if (soda) {
          for (const p of drops) if (p.large && !p.popping) p.life = Math.max(p.life, p.age + 3.6)
          emit(x, y, 12)
          emit(x * 0.3, 0.075, 16)
        } else emit(x, y, strong ? 24 : 14)
        if (!silent) sound.one('fizz', 0.48, 1, 0.14)
      }
    },
    clear() {
      remainingGas = 0
      mist.length = 0
      drops.length = 0
    },
  }
}
