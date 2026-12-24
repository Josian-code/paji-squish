import { clamp } from './catalog.js'
import { cellsForToy } from './rupture.js'
import { eachSeam } from './peel.js'

// The brittle coat is separate from the compressible mould underneath it.
export function stressShell(wear, item, x, y, power, radius) {
  wear.revision = (wear.revision || 0) + 1
  const cells = wear.cells || (wear.cells = cellsForToy(item))
  let best = 0,
    opened = 0
  const limit = radius * radius
  for (const o of cells) {
    const rr = (x - o.x) ** 2 + (y - o.y) ** 2
    if (rr > limit * 2.5) continue
    const prev = o.v / o.t
    o.v = Math.min(16, o.v + Math.exp(-rr / (limit * 0.76)) * power * 1.15)
    const load = o.v / o.t
    if (prev < 1.85 && load >= 1.85) opened++
    best = Math.max(load, best)
  }
  return { best, opened }
}

export function finishShell(wear, item, x, y) {
  // A pull or a long hold can break a new toy without any prior taps.
  wear.revision = (wear.revision || 0) + 1
  const cells = wear.cells || (wear.cells = cellsForToy(item))
  for (const o of cells) {
    const distance = Math.hypot(o.x - x, o.y - y)
    const wave = clamp(1 - distance / 0.39)
    o.v = Math.max(o.v, o.t * (wave * (2.3 + 0.94 * o.r) + o.r * 0.48))
  }
}

function trace(c, cell, size, dy = 0) {
  const { x, y, poly } = cell
  for (let i = 0; i < poly.length; i++) {
    const [u, v] = poly[i]
    c[i ? 'lineTo' : 'moveTo'](x + (u - x) * size, y + (v - y) * size + dy)
  }
  c.closePath()
}

function edge(c, color, w) {
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}

// Flat previews use the same remaining edges as the WebGL shell.
export function drawCoat(c, wear, dry) {
  eachSeam(wear, (x, y, u, v, width, tip, strength) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    edge(c, 'rgba(110,72,42,' + strength * 0.55 + ')', (dry ? 0.0023 : 0.0021) * (width + tip) * 0.5)
    c.beginPath()
    c.moveTo(x, y + 0.0018)
    c.lineTo(u, v + 0.0018)
    edge(c, 'rgba(255,254,232,' + strength * 0.7 + ')', 0.0014)
  })
}

// Draw the interior once. Outlining the individual polygons produces
// dark seams across the filling, especially after the shell has fallen.
export function drawCentre(c, toy, shade) {
  const { wear, col, material } = toy
  const broken = wear.cells?.filter((o) => o.chipped)
  if (!broken?.length) return
  let x = 0,
    y = 0
  for (const o of broken) {
    x += o.x
    y += o.y
  }
  x /= broken.length
  y /= broken.length
  const r = 0.044 + 0.027 * Math.sqrt(broken.length)
  const color = material.core === 'foam' ? col.map((a) => a * 0.48 + 0.52) : col
  const silk = material.core === 'custard' || material.core === 'nectar'
  const light = material.core === 'ice' || material.core === 'pearl'
  c.save()
  c.beginPath()
  for (const o of broken) trace(c, o, 1.008)
  c.fillStyle = '#ffffff'
  const g = c.createRadialGradient(x - 0.41 * r, y - 0.52 * r, 0, x, y, r * 1.29)
  g.addColorStop(0, shade(color, 0.88, light ? 0.31 : 0.2))
  g.addColorStop(0.43, shade(color, 1, 0.03))
  g.addColorStop(0.74, shade(color, 0.91, 0.01))
  g.addColorStop(0.95, shade(color, 0.72, 0.05))
  g.addColorStop(1, shade(color, 0.87, 0.05))
  c.globalAlpha = 1
  c.fillStyle = g
  c.fill()
  c.globalAlpha = 1
  // The mask was cleared before the exposed centre was filled. Composite
  // highlights only onto that alpha, even on hosts without path clipping.
  c.globalCompositeOperation = 'source-atop'
  for (const o of broken) {
    const len = 0.022 + o.r * 0.059
    c.fillStyle = '#ffffff'
    const shine = c.createRadialGradient(o.x - 0.009, o.y - 0.01, 0, o.x, o.y, len)
    shine.addColorStop(0, shade(color, 1, light ? 0.38 : 0.23, 0.7))
    shine.addColorStop(0.61, shade(color, 0.97, 0.02, 0.44))
    shine.addColorStop(1, shade(color, 0.87, 0.01, 0))
    c.fillStyle = shine
    c.fillRect(o.x - len, o.y - len, 2 * len, 2 * len)
    if (o.r > 0.73) {
      c.beginPath()
      const span = 0.009 + 0.014 * Math.abs(Math.cos(o.x * 43 + o.y * 23))
      c.moveTo(o.x - span, o.y + 0.003)
      c.quadraticCurveTo(o.x - span * 0.94, o.y - span, o.x + span * 0.42, o.y - span)
      edge(c, 'rgba(255,255,249,.83)', silk ? 0.005 : 0.003)
    }
    if (o.r < 0.18 && o.v < 3.5) {
      c.beginPath()
      trace(c, o, 0.61, -0.006)
      c.fillStyle = 'rgba(255,249,220,.8)'
      c.fill()
    }
  }
  // Rubbing drags a bright folded streak through the existing opening.
  for (const p of wear.flow.slice(-9)) {
    if (!p.tint && p.r < 0.033) continue
    c.save()
    c.translate(p.x, p.y)
    c.rotate(p.a)
    c.beginPath()
    c.moveTo(-p.r, -p.r * 0.08)
    c.quadraticCurveTo(-p.r * 0.21, -p.r * 0.71, p.r * 0.71, -p.r * 0.34)
    edge(c, 'rgba(255,250,222,.24)', silk ? 0.007 : 0.004)
    c.restore()
  }
  c.restore()
}
