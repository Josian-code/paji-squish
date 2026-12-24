import { dist, clamp } from './catalog.js'

// Grid centres match the individual pieces in the Blender scenes, including the mango's tilt.
function tileAt(item, x, y) {
  if (item === 22) {
    const i = Math.round(x / 0.173),
      j = Math.round(y / 0.169 - 0.5)
    if (Math.abs(i) > 1 || j < -2 || j > 1) return null
    return [i * 0.173, (j + 0.5) * 0.169, 0.077]
  }
  const u = Math.round((x * 0.882 - y * 0.47) / 0.084) * 0.084
  const v = Math.round((y * 0.882 + x * 0.47) / 0.093) * 0.093
  if (Math.hypot(u / 0.289, v / 0.37) > 0.9) return null
  return [u * 0.882 + v * 0.47, v * 0.882 - u * 0.47, 0.043]
}
export function breakTile(item, wear, x, y) {
  const square = tileAt(item, x, y)
  if (!square || wear.tiles.some(([u, v]) => dist(u, v, square[0], square[1]) < 0.05)) return false
  wear.tiles.push(square)
  const [cx, cy, r] = square
  for (let j = 0; j < 19; j++)
    for (let i = 0; i < 19; i++) {
      const q = ((i / 18 - 0.5 - cx) ** 2 + (j / 18 - 0.5 - cy) ** 2) / (r * r)
      const k = (i + j * 19) * 3
      wear.knots[k + 2] = Math.max(-0.134, wear.knots[k + 2] - 0.081 * Math.exp(-q))
    }
  return true
}
export function discovered(item, info, wear, x, y, kind, hand, count) {
  const [, cx, cy, r, , mode] = info,
    near = dist(x, y, cx, cy) <= r
  if ((item === 65 || item === 60) && kind === 'hold') return !!hand?.zone && hand.load >= 0.55
  if (item === 99 && kind === 'rub') {
    const [a, b, c] = hand?.route || []
    return (
      c !== undefined &&
      Math.floor(a / 3) === Math.floor(c / 3) &&
      Math.abs(a - c) === 2 &&
      2 * b === a + c
    )
  }
  if (item === 54 && kind === 'rub') {
    const path = hand?.route || [],
      k = path.length
    return k >= 2 && [1, 2].includes(path[k - 1] ^ path[k - 2])
  }
  switch (mode) {
    case 'tap':
      return near && (kind === 'tap' || kind === 'hold')
    case 'hold':
      return near && kind === 'hold' && hand?.load >= 0.55
    case 'knock':
      return kind === 'tap' && near && ++wear.targetHits >= 3
    case 'surprise':
      return kind === 'surprise'
    case 'pearls':
      return kind === 'pearl' && wear.pop.length === count
    case 'pinch':
      return kind === 'pair' && hand?.pinch && hand.ratio > 0.49
    case 'stretch':
      return kind === 'pair' && !hand?.pinch && hand?.ratio > 0.56
    case 'twist':
      return kind === 'pair' && Math.abs(hand?.angle) > 0.63
    case 'down':
      return kind === 'rub' && hand?.a.oy < -0.136 && y > 0.126 && Math.abs(x) < 0.225
    case 'tiles':
      return wear.tiles.length >= (item === 19 ? 6 : 5)
    case 'rub':
      return kind === 'rub' && (wear.miles >= 12 || wear.swept >= 0.32)
    case 'smear':
      return kind === 'rub' && near && ++wear.targetHits >= 5
    case 'circle':
      if (!['tap', 'rub'].includes(kind) || Math.hypot(x, y) < 0.121) return false
      wear.targets.add(Math.floor(((Math.atan2(y, x) + Math.PI) * 8) / (2 * Math.PI)) % 8)
      return wear.targets.size >= 7
    case 'seeds':
      if (!near || kind !== 'tap') return false
      if (!wear.tiles.some(([u, v]) => dist(u, v, x, y) < 0.053)) wear.tiles.push([x, y, 0.024])
      return wear.tiles.length >= 5
  }
  return false
}
export function secretArt(c, style, glaze) {
  const cream = [1, 0.93, 0.72],
    milk = [1, 0.988, 0.932],
    honey = [1, 0.59, 0.045],
    red = [0.94, 0.036, 0.133],
    pink = [1, 0.36, 0.58],
    leaf = [0.47, 0.79, 0.103]
  const drop = (x, y, r, tint, stretch = 1, angle = 0) => glaze(c, x, y, r, r * stretch, angle, tint, 1)
  function flower(n, r, rx, ry, tint, centre) {
    for (let i = 0; i < n; i++) {
      const a = (i * 6.283) / n
      drop(Math.cos(a) * r, Math.sin(a) * r, rx, tint, ry / rx, a)
    }
    drop(0, 0, 0.025, centre)
  }
  function line(points, color, width) {
    c.beginPath()
    points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y))
    c.lineCap = 'round'
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  if (style.startsWith('seal')) {
    const k = Number(style.slice(4)),
      blue = [0.17, 0.71, 1],
      purple = [0.53, 0.26, 0.94],
      cocoa = [0.34, 0.13, 0.046]
    const hue = [
      purple,
      blue,
      honey,
      cocoa,
      honey,
      milk,
      pink,
      cocoa,
      honey,
      pink,
      red,
      leaf,
      purple,
      honey,
    ][k]
    if (k === 2) {
      for (let j = 0; j < 5; j++)
        for (const sign of [-1, 1]) drop(sign * 0.024, (j - 2) * 0.033, 0.012, honey, 2.13, sign * 0.68)
    } else if (k === 3 || k === 5 || k === 6) {
      for (let j = 0; j < 9; j++) {
        const a = Math.PI * (0.09 + (0.82 * j) / 8) + (k === 5 ? 1.4 : 0)
        drop(
          0.083 * Math.cos(a),
          0.037 - 0.081 * Math.sin(a),
          0.016,
          k === 6 ? [red, honey, leaf, blue, purple][j % 5] : hue,
        )
      }
    } else if (k === 7) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          drop(0.047 * i, 0.047 * j, 0.023, (i + j) % 2 === 0 ? cocoa : milk)
    } else if (k === 4 || k === 12) {
      for (const x of [-0.05, 0.05])
        for (const y of [-0.031, 0.031]) drop(x, y, 0.025, hue, 1.75, x * y > 0 ? -0.91 : 0.91)
      drop(0, 0, 0.019, cream, 2.5)
    } else {
      const petals = [5, 8, 0, 0, 0, 0, 0, 0, 10, 5, 3, 7, 0, 6][k]
      flower(
        petals,
        0.052,
        k === 10 ? 0.043 : 0.036,
        k === 1 ? 0.008 : 0.018,
        hue,
        k === 8 ? red : milk,
      )
      if (k === 13 || k === 1) flower(petals, 0.034, 0.025, 0.009, milk, honey)
    }
    return
  }
  switch (style) {
    case 'basket':
      drop(0, 0, 0.071, [1, 0.31, 0.035])
      for (const s of [-1, 1]) {
        line(
          [
            [s * 0.031, -0.061],
            [s * 0.018, -0.033],
            [s * 0.014, 0],
            [s * 0.018, 0.033],
            [s * 0.031, 0.061],
          ],
          '#89401a',
          0.005,
        )
        line(
          [
            [s * 0.045, -0.063],
            [s * 0.069, -0.084],
            [s * 0.082, -0.087],
          ],
          '#ffcc2b',
          0.009,
        )
      }
      line(
        [
          [-0.068, 0],
          [0.068, 0],
        ],
        '#89401a',
        0.006,
      )
      line(
        [
          [0, -0.068],
          [0, 0.068],
        ],
        '#89401a',
        0.006,
      )
      break
    case 'lotus':
      flower(7, 0.046, 0.038, 0.022, [1, 0.5, 0.7], cream)
      for (let i = 0; i < 4; i++)
        drop(0.042 * i, 0.074 + Math.sin(i * 1.5) * 0.033, 0.013 + i * 0.003, [0.45, 0.96, 0.86])
      break
    case 'cabbage':
      flower(6, 0.043, 0.052, 0.034, leaf, cream)
      flower(5, 0.024, 0.025, 0.016, [0.87, 1, 0.37], milk)
      break
    case 'oranges':
      for (const s of [-1, 1]) {
        drop(0.06 * s, 0.023, 0.049, [1, 0.37, 0.022])
        drop(0.058 * s, -0.025, 0.028, leaf, 0.45, s * 0.61)
      }
      break
    case 'flame':
      drop(0, 0.009, 0.058, [1, 0.32, 0.023], 1.3)
      drop(0.012, -0.035, 0.036, [1, 0.32, 0.023], 2.4, 0.46)
      drop(0.003, 0.03, 0.035, honey, 1.42)
      drop(-0.004, 0.045, 0.021, cream)
      break
    case 'cowbell':
      drop(0, 0.082, 0.019, honey)
      drop(0, 0, 0.052, honey, 1.22)
      drop(0, 0.053, 0.08, honey, 0.25)
      line(
        [
          [-0.059, 0.049],
          [0.059, 0.049],
        ],
        '#b86023',
        0.007,
      )
      break
    case 'scratch':
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.042
        line(
          [
            [x + 0.029, -0.062],
            [x + 0.018, -0.022],
            [x - 0.025, 0.067],
          ],
          '#cc743e',
          0.019,
        )
        line(
          [
            [x + 0.022, -0.059],
            [x + 0.009, -0.021],
            [x - 0.034, 0.066],
          ],
          '#fff3bb',
          0.011,
        )
      }
      break
    case 'rattle':
      line(
        [
          [0, 0.071],
          [0, 0],
        ],
        '#488adb',
        0.027,
      )
      drop(0, -0.028, 0.062, honey)
      drop(-0.032, -0.04, 0.018, pink)
      drop(0.027, -0.016, 0.015, [0.26, 0.75, 1])
      drop(0, 0.074, 0.026, [0.48, 0.86, 1])
      break
    case 'saturn':
      drop(0, 0, 0.061, [0.73, 0.42, 1])
      line(
        [
          [-0.109, 0.025],
          [-0.111, 0.05],
          [-0.055, 0.048],
          [0.05, 0.011],
          [0.112, -0.038],
          [0.088, -0.049],
        ],
        '#fff69a',
        0.012,
      )
      for (const s of [-1, 1]) drop(0.096 * s, 0.057 * s, 0.012, honey)
      break
    case 'tears':
      for (let i = 0; i < 5; i++)
        drop(-0.018 * i, 0.045 * i, 0.015 + 0.003 * i, [0.33, 0.82, 1], 1.37, 0.26)
      break
    case 'love':
      for (const s of [-1, 1]) {
        drop(0.027 * s, 0.009, 0.04, red, 1.71, 0.65 * s)
        drop(0.06 * s, -0.06, 0.016, pink, 1.46, 0.59 * s)
      }
      break
    case 'bamboo':
      for (let i = 0; i < 4; i++) {
        drop(0, 0.065 - i * 0.041, 0.014, [0.35, 0.71, 0.15], 1.36)
        drop(i % 2 ? 0.035 : -0.035, 0.051 - i * 0.041, 0.039, leaf, 0.38, i % 2 ? -0.67 : 0.67)
      }
      break
    case 'ingot':
      drop(0, 0.029, 0.089, honey, 0.42)
      drop(0, -0.004, 0.048, [1, 0.83, 0.1], 0.86)
      for (const s of [-1, 1]) drop(0.068 * s, 0.012, 0.024, honey, 1.98, 0.73 * s)
      break
    case 'loaf':
      for (const [x, y] of [
        [-0.053, 0.024],
        [0.053, 0.024],
        [0, -0.038],
      ]) {
        drop(x, y, 0.056, [1, 0.62, 0.24], 0.79)
        for (const dx of [-0.018, 0.012]) drop(x + dx, y - 0.007, 0.006, cream, 3, 0.47)
      }
      break
    case 'notes':
      for (const s of [-1, 1]) {
        drop(0.058 * s, 0.017 - 0.015 * s, 0.027, [0.16, 0.73, 0.93], 0.79, -0.39)
        line(
          [
            [0.058 * s + 0.018, 0.012 - 0.015 * s],
            [0.058 * s + 0.018, -0.044 - 0.015 * s],
            [0.058 * s + 0.043, -0.03 - 0.015 * s],
          ],
          '#1b698a',
          0.012,
        )
      }
      break
    case 'carrots':
      for (let i = -1; i <= 1; i++) {
        drop(0.065 * i, 0.004, 0.023, [1, 0.4, 0.02], 2.65, 0.33 * i)
        drop(0.08 * i, -0.057, 0.013, leaf, 2.32, 0.56)
        drop(0.08 * i - 0.019, -0.057, 0.013, leaf, 2.16, -0.56)
      }
      break
    case 'paw':
      drop(0, 0.019, 0.058, pink, 0.77)
      for (let i = 0; i < 4; i++)
        drop((i - 1.5) * 0.044, -0.042 + Math.abs(i - 1.5) * 0.017, 0.018, pink, 1.24)
      break
    case 'double':
      drop(0, 0, 0.152, milk, 0.74)
      drop(-0.056, 0.015, 0.062, honey)
      drop(0.056, -0.017, 0.064, honey)
      break
    case 'swirl': {
      const a = Array.from({ length: 92 }, (_, i) => [
        i * 0.00145 * Math.cos(i * 0.173),
        i * 0.00145 * Math.sin(i * 0.173),
      ])
      line(a, '#c06a1499', 0.028)
      line(a, '#ffb02b', 0.019)
      line(a, '#fff1b0', 0.004)
      drop(...a[a.length - 1], 0.021, honey)
      break
    }
    case 'rain':
      for (let j = 0; j < 40; j++) {
        const a = j * 2.4,
          r = 0.169 + (j % 5) * 0.034
        drop(
          r * Math.cos(a),
          0.232 + r * Math.sin(a),
          0.014,
          [pink, cream, leaf, honey, red][j % 5],
          0.49,
          a,
        )
      }
      break
    case 'petals':
      flower(5, 0.064, 0.054, 0.039, [1, 0.61, 0.71], honey)
      break
    case 'flake':
      flower(8, 0.07, 0.059, 0.012, milk, cream)
      break
    case 'frost':
      flower(6, 0.045, 0.045, 0.028, milk, cream)
      break
    case 'ruby':
      flower(5, 0.032, 0.026, 0.03, red, pink)
      break
    case 'crystal':
      flower(6, 0.041, 0.047, 0.018, [1, 0.72, 0.86], milk)
      break
    case 'sprout':
      line(
        [
          [0, 0.029],
          [0.003, -0.079],
          [-0.014, -0.132],
        ],
        '#5c831c',
        0.011,
      )
      drop(-0.045, -0.133, 0.056, leaf, 0.54, 0.69)
      drop(0.043, -0.107, 0.061, [0.3, 0.62, 0.055], 0.53, -0.69)
      break
    case 'cherry':
      for (const s of [-1, 1]) {
        line(
          [
            [0, -0.026],
            [0.065 * s, 0.008],
            [s * 0.094, 0.079],
          ],
          '#5b621a',
          0.006,
        )
        drop(s * 0.094, 0.091, 0.041, red, 1.12)
      }
      break
    case 'cheese':
    case 'silk':
      for (let i = 0; i < 6; i++) {
        const v = (i - 2.5) * 0.031
        const p = Array.from({ length: 29 }, (_, j) => {
          const x = (j - 14) * 0.015
          return style === 'cheese'
            ? [x, v + 0.06 - 1.5 * x * x + 0.012 * Math.sin(j * 0.47 + i)]
            : [x * Math.cos(i), x * Math.sin(i) + 0.024 * Math.sin(18 * x)]
        })
        line(p, '#bf6e18', 0.018)
        line(p, i % 2 ? '#fff1a0' : '#ffcc56', 0.014)
        line(p, '#fffad1', 0.003)
      }
      break
    case 'lobe':
      drop(-0.006, 0, 0.078, [1, 0.69, 0.054], 2.22, 0.51)
      drop(0.014, 0.029, 0.052, [1, 0.82, 0.21], 1.51, 0.46)
      break
    case 'white':
    case 'honey':
      for (const [u, v, r] of [
        [0, 0, 0.044],
        [0.046, 0.063, 0.03],
        [-0.06, -0.053, 0.031],
        [0.037, 0.096, 0.017],
      ])
        drop(u, v, r, style === 'white' ? milk : honey, 1.44, -0.43)
      break
    case 'pips':
    case 'seeds':
    case 'jewels':
    case 'milk':
    case 'lemon':
      for (let i = 0; i < 21; i++) {
        const u = 0.126 * Math.sin(i * 21) * Math.sqrt(i / 22)
        const v =
          style === 'seeds'
            ? 0.016 * i
            : style === 'pips'
              ? -0.139 + i * 0.013
              : 0.11 * Math.cos(i * 21) * Math.sqrt(i / 22)
        const color =
          style === 'pips'
            ? [0.144, 0.076, 0.03]
            : style === 'seeds'
              ? honey
              : style === 'jewels'
                ? red
                : style === 'milk'
                  ? milk
                  : [1, 0.88, 0.34]
        drop(
          u,
          v,
          style === 'pips' || style === 'seeds' ? 0.01 : 0.012 + 0.018 * clamp(Math.sin(i * 7)),
          color,
          style === 'pips' || style === 'seeds' ? 1.7 : 1,
          i * 0.3,
        )
      }
      break
  }
}
