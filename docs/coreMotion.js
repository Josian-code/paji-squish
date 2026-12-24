import { clamp } from './catalog.js'
import { rebound } from './pouchSpace.js'

// Surface failure is shared, while a toy's interior keeps its own response.
export function coreFor(item, kind, recipe) {
  if (recipe) return recipe.thread === 2 ? 'stretch' : 'custard'
  if (item === 27) return 'curd'
  if ([30, 31, 33, 37, 38, 40, 42].includes(item)) return 'vent'
  if ([20, 44, 54, 57, 70, 76, 91, 94, 95].includes(item)) return 'soda'
  if (item === 48 || item === 46) return 'pearl'
  if (kind === 'foam') return 'foam'
  if (kind === 'ice') return 'ice'
  if (item === 56 || item === 13 || kind === 'mochi' || kind === 'cheese') return 'stretch'
  if (['crumb', 'curl', 'wafer', 'rice', 'square'].includes(kind)) return 'flake'
  if (kind === 'fleshy') return 'flesh'
  if (kind === 'pulp' || kind === 'drink') return 'nectar'
  return 'custard'
}

export function makeCoreMotion(material, color, bagged, sound) {
  const mode = material.core
  const jets = []
  const vent = mode === 'vent',
    soda = mode === 'soda'
  const pale = color.map((n) => n * 0.42 + 0.58)
  let time = 0,
    last = -1,
    breath = -1,
    serial = 0
  let pressure = 0,
    lost = 0
  function emit(x, y, dx, dy, force, burst = false) {
    if (!burst && time - last < 0.105) return
    last = time
    // Dry items crumble in the opaque fragment batch. No liquid here.
    if (mode === 'curd' || mode === 'flake' || mode === 'flesh' || mode === 'ice') return
    const angle =
      Math.hypot(dx, dy) > 0.012
        ? Math.atan2(dy, dx)
        : -Math.PI * 0.5 + 0.89 * Math.sin(++serial * 2.4 + x * 11 - y * 9)
    const jet = vent || soda
    if (jet && (burst || time - breath > 0.49)) {
      breath = time
      if (!burst || !soda || !sound.detail) sound.air?.(burst, vent ? 0.51 : 0.39)
      pressure = burst ? 1 : Math.min(0.94, pressure + 0.49)
      lost = clamp(lost + (burst ? 0.32 : 0.07))
    }
    const thick = mode === 'custard' || mode === 'stretch'
    const count = Math.max(
      1,
      Math.round((jet ? 10 : mode === 'foam' ? 4 : thick ? 6 : 9) * material.volume),
    )
    const initial = burst ? 1 : clamp(0.44 + force * 0.12, 0.48, 0.91)
    for (let i = 0; i < count; i++) {
      const q = (i * 0.61803 + time * 0.711) % 1
      const a = angle + (jet ? 0.45 : thick ? 2.8 : 4.17) * (q - 0.5)
      const fast = jet || !thick
      const size = jet ? 0.018 + q * 0.026 : thick ? 0.012 + q * 0.013 : 0.005 + q * 0.011
      const speed =
        (fast ? 0.87 : 0.47) *
        Math.sqrt(material.volume) *
        initial *
        (0.8 + 0.86 * Math.cos(i * 17) ** 2)
      if (jets.length >= 48) jets.shift()
      jets.push({
        x,
        y,
        a,
        age: -0.012 * i,
        r: size,
        life: jet ? 0.32 + q * 0.26 : thick ? 0.46 + q * 0.19 : 0.36 + 0.25 * q,
        vx: Math.cos(a) * speed + dx * 0.75,
        vy: Math.sin(a) * speed + dy * 0.75,
        shade: i % 4 === 0 ? pale : color,
        seed: q,
        air: jet,
      })
    }
  }
  function advance(dt) {
    time += dt
    pressure *= Math.exp(-dt * 5.6)
    for (let i = jets.length - 1; i >= 0; i--) {
      const p = jets[i]
      p.age += dt
      if (p.age > p.life) {
        jets.splice(i, 1)
        continue
      }
      if (p.age <= 0) continue
      const k = Math.min(dt, p.age)
      const friction = Math.exp(-k * (p.air ? 3.1 : 4.4))
      p.vx = p.vx * friction + (p.air ? 0.68 * Math.sin(p.age * 14 + p.seed * 6) * k : 0)
      p.vy = p.vy * friction + k * (p.air ? -0.19 : 1.63)
      p.x += p.vx * k
      p.y += p.vy * k
      const margin = p.air ? 0.074 : p.r * 1.65
      if (bagged()) {
        const x = rebound(p.x, margin),
          y = rebound(p.y, margin)
        if (x !== p.x) p.vx *= -0.23
        if (y !== p.y) p.vy *= -0.23
        p.x = x
        p.y = y
      } else {
        p.x = clamp(p.x, -0.47, 0.47)
        p.y = clamp(p.y, -0.46, 0.46)
      }
    }
    return jets.length > 0 || pressure > 0.015
  }
  return {
    emit,
    advance,
    jets,
    get compression() {
      return vent ? lost * 0.057 + pressure * 0.068 : 0
    },
    clear() {
      jets.length = 0
      pressure = 0
    },
  }
}

const fog = [0.94, 0.985, 1],
  shadow = [0.22, 0.08, 0.03]
export function drawJets(toy, dot) {
  for (const p of toy.core.jets) {
    if (p.age <= 0) continue
    const k = p.age / p.life
    const size = p.r * clamp(k * 9) * clamp((1 - k) * 4)
    if (p.air) {
      // A narrow stream opens into a fading curl of vapour. Shader softens its edge.
      const width = size * (0.16 + k * 0.97)
      dot(
        p.x,
        p.y,
        size * 1.56,
        width,
        fog,
        -2 - 0.57 * (1 - k),
        p.a + Math.sin(k * 6 + p.seed) * k,
        12,
      )
    } else {
      const stretch = 1 + 0.55 * clamp(Math.hypot(p.vx, p.vy))
      const a = Math.atan2(p.vy, p.vx)
      const height = 0.042 * Math.sin(k * Math.PI)
      const y = toy.bagged ? rebound(p.y - height, size * 1.65) : p.y - height
      dot(p.x + 0.003, p.y + 0.006, size, size * 0.69, shadow, -0.17 * (1 - k), 0, 9)
      dot(p.x, y, size * stretch, size / stretch, p.shade, 0.95, a, 12)
    }
  }
}
