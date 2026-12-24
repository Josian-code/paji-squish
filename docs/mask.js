import { clamp } from './catalog.js'
import { drawCoat, drawCentre } from './crust.js'
import { beadColor } from './season.js'
import { secretArt } from './discoveries.js'
import { bitColors } from './garnish.js'
const shade = (col, v = 1, light = 0, alpha = 1) =>
  'rgba(' + col.map((c) => Math.round(clamp(c * v + light) * 255)).join(',') + ',' + alpha + ')'
export function glaze(c, x, y, rx, ry, a, col, alpha, flat = false) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(rx, ry)
  c.fillStyle = '#ffffff'
  c.globalAlpha = alpha
  const g = c.createRadialGradient(-0.18, -0.14, 0.025, 0, 0, 1.03)
  g.addColorStop(0, shade(col, 0.85, 0.175))
  g.addColorStop(0.55, shade(col, 1, 0.035))
  g.addColorStop(0.87, shade(col, 0.8, 0.018))
  g.addColorStop(1, shade(col, 0.64, 0, 0.06))
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, 1, 0, 6.29)
  c.fill()
  if (!flat) {
    c.strokeStyle = 'rgba(255,255,246,.86)'
    c.lineWidth = 0.071
    c.lineCap = 'round'
    c.beginPath()
    c.arc(0, 0, 0.77, 3.62, 4.57)
    c.stroke()
    c.beginPath()
    c.arc(-0.62, -0.27, 0.083, 0, 6.29)
    c.fillStyle = '#fff9ea'
    c.fill()
    c.lineWidth = 0.042
    c.strokeStyle = '#fff9'
    c.beginPath()
    c.arc(0, 0, 0.88, 0.68, 1.48)
    c.stroke()
  }
  c.restore()
}
export function jewel(c, x, y, type, size, angle) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.rotate(angle)
  c.fillStyle = '#6a263652'
  c.beginPath()
  c.arc(0.13, 0.18, 0.98, 0, Math.PI * 2)
  c.fill()
  if (type === 0) glaze(c, 0, 0, 1, 1, 0, [0.98, 0.27, 0.055], 1)
  else {
    c.beginPath()
    if (type === 1)
      for (let i = 0; i < 10; i++) {
        let a = Math.PI * 0.2 * i - 1.571,
          r = i % 2 ? 0.57 : 1.11
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
    else c.rect(-0.96, -0.58, 1.92, 1.16)
    c.closePath()
    c.fillStyle = '#ffffff'
    const g = c.createLinearGradient(-0.44, -0.96, 0.54, 0.81)
    ;(type === 1 ? ['#fff9a5', '#ffcd29', '#e1820a'] : ['#c4fff9', '#31cbd7', '#00628c']).forEach(
      (v, i) => g.addColorStop(i / 2, v),
    )
    c.fillStyle = g
    c.fill()
    c.lineWidth = 0.058
    c.strokeStyle = '#fffcd7'
    c.stroke()
    c.fillStyle = '#ffffffe3'
    c.beginPath()
    c.arc(-0.26, -0.32, 0.18, 0, 6.3)
    c.fill()
  }
  c.restore()
}
export function redraw(c, sz, toy, pulp, projected = false) {
  const { wear, item, crumb, col } = toy
  c.setTransform(sz, 0, 0, sz, sz / 2, sz / 2)
  c.clearRect(-0.5, -0.5, 1, 1)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  // Keep the crack in material coordinates even when the bag is pulled.
  // Exposed fruit lobes already have their own surface. A transparent shell
  // lets the original flesh show through as pieces come away.
  const clear = !!toy.character || toy.material.core === 'flesh' || !!toy.fruit
  if (!projected && !wear.released) drawCoat(c, wear, crumb)
  if (!clear && !crumb) drawCentre(c, toy, shade)
  if (toy.fruit) {
    for (const i of wear.crushed) {
      const [x, y, r] = toy.fruit[i]
      const tile =
        item === 43
          ? 5 + (i % 2)
          : item === 7
            ? toy.surprise === i
              ? 4
              : 3
            : toy.surprise === i
              ? 2
              : i % 2
      const side = 2.36 * r
      c.save()
      c.translate(x, y)
      c.rotate(Math.sin(i * 4.3) * 0.42)
      c.globalAlpha = toy.stage === 2 ? 0.96 : 1
      c.drawImage(pulp, 192 * tile, 0, 192, 192, -side / 2, -side / 2, side, side)
      c.restore()
    }
  }
  for (const [x, y, r] of wear.tiles) {
    if (item === 18) {
      glaze(c, x, y, r, r, 0, [0.97, 0.014, 0.106], 0.95)
      continue
    }
    c.save()
    c.translate(x, y)
    c.rotate(item === 19 ? -0.49 : 0)
    const tint = item === 19 ? [1, 0.61, 0.026] : [0.335, 0.122, 0.056]
    c.beginPath()
    c.moveTo(-r * 0.9, -r * 0.76)
    c.lineTo(r * 0.86, -r * 0.84)
    c.lineTo(r * 0.87, r * 0.71)
    c.lineTo(-r * 0.84, r * 0.87)
    c.closePath()
    c.fillStyle = shade(tint, 0.56, 0, 0.86)
    c.fill()
    glaze(c, 0, 0.009, r * 0.9, r * 0.73, -0.19, tint, 0.97)
    if (item === 22) {
      c.beginPath()
      c.moveTo(-r * 0.94, -r * 0.62)
      c.lineTo(r * 0.46, -r * 0.91)
      c.lineTo(-r * 0.44, r * 0.19)
      c.closePath()
      c.fillStyle = '#88472c'
      c.fill()
      c.strokeStyle = '#d1a075'
      c.lineWidth = 0.003
      c.stroke()
    }
    c.restore()
  }
  for (const { x, y, k, i } of wear.spent) {
    // Cover the individual roe left in the baked surface.
    if (item === 46 && !toy.recipe) glaze(c, x, y, 0.051, 0.05, 0, col, 1, true)
    if (item === 24 && !toy.recipe) {
      glaze(c, x, y, 0.043, 0.043, 0, [0.68, 0.22, 0.04], 1, true)
    }
    const tint = (!toy.recipe && beadColor(item, i)) || bitColors[k]
    glaze(c, x, y, 0.035, 0.026, 0.42, tint, 0.76, true)
    glaze(c, x, y, 0.024, 0.015, 0.42, col, 0.65, true)
    for (let a = 0; a < 3; a++)
      glaze(
        c,
        x + 0.042 * Math.cos(a * 2.1),
        y + 0.037 * Math.sin(a * 2.1),
        0.005,
        0.004,
        a,
        tint,
        0.86,
        true,
      )
  }
  for (const o of wear.flow) {
    if (o.tint || (!crumb && !clear && toy.stage === 2)) {
      // Marks sink into the torn surface instead of stacking glossy domes.
      const size = toy.stage === 2 ? 0.58 : 0.79
      glaze(
        c,
        o.x,
        o.y,
        o.r * size,
        o.r * o.f * size,
        o.a,
        o.tint || col,
        o.alpha * (toy.stage === 2 ? 0.37 : 1),
        true,
      )
    }
  }
  // Special fillings occupy the same UV space as the dents.
  const s = wear.secret
  if (s) {
    const { x, y, style } = s
    c.save()
    c.translate(x, y)
    const scale = 1 - s.smeared * 0.81
    c.scale(scale, scale)
    paintFilling(c, style)
    c.restore()
  }
  wear.dirty = false
}

// The album prints the same filling that actually appeared on the toy.
export function paintFilling(c, style) {
  if (style === 'yolk') {
    const yolk = [1, 0.49, 0.018]
    for (let j = 0; j < 13; j++)
      glaze(
        c,
        -0.009 * Math.sin(j * 0.65),
        0.011 * j,
        0.047 - 0.0019 * j,
        0.033,
        j * 0.08,
        yolk,
        0.91,
        true,
      )
    glaze(c, 0, 0, 0.079, 0.068, 0.2, yolk, 0.94)
    glaze(c, -0.023, 0.148, 0.019, 0.028, 0.4, yolk, 1)
  } else if (style === 'heart') {
    c.fillStyle = '#c05018'
    c.beginPath()
    c.moveTo(0, 0.056)
    c.bezierCurveTo(-0.129, -0.032, -0.038, -0.084, 0, -0.031)
    c.bezierCurveTo(0.038, -0.084, 0.129, -0.032, 0, 0.056)
    c.fill()
    c.lineWidth = 0.005
    c.strokeStyle = '#ffeaa0'
    c.stroke()
  } else if (style === 'stick') {
    c.fillStyle = '#974118'
    c.fillRect(-0.039, -0.065, 0.078, 0.115)
    c.fillStyle = '#fff6dd'
    c.scale(0.001, 0.001)
    c.textAlign = 'center'
    c.font = 'bold 35px sans-serif'
    c.fillText('1+1', 0, 5)
  } else if (style === 'gold') {
    glaze(c, 0, 0, 0.043, 0.041, 0.11, [1, 0.81, 0.05], 1)
  } else if (style !== 'foam' && style !== 'soda') secretArt(c, style, glaze)
  else {
    const foam = style === 'foam'
    for (let i = 0; i < 28; i++) {
      const u = foam
        ? 0.11 * Math.sin(i * 7.3) * Math.sqrt(i / 28)
        : (0.11 * Math.sin(i * 4.2) * i) / 28
      const v = foam ? 0.11 * Math.cos(i * 7.3) * Math.sqrt(i / 28) : i * 0.011
      const r = 0.009 + 0.014 * (1 + Math.cos(i * 33))
      glaze(c, u, v, r, r, 0.14, foam ? [0.96, 0.94, 0.8] : [1, 0.69, 0.61], 0.85)
    }
  }
}
