import profiles from '../profiles.js'
import { deskNames, deskMark } from './table.js'
import { season } from '../season.js'
import { drawRows } from './scroll.js'
import { toys, secrets, eggReady } from '../catalog.js'
import { encounters } from '../encounters.js'
import { pocketShapes } from '../pocketShapes.js'
import { glaze, paintFilling } from '../mask.js'

// Fit the marks drawn in toy UV coordinates into the centre of a small print.
// [width in UV, centre x, centre y]
const framing = {
  double: [0.34],
  swirl: [0.32],
  rain: [0.67, 0, 0.232],
  petals: [0.26],
  flake: [0.29],
  ruby: [0.14],
  sprout: [0.24, 0, -0.075],
  cherry: [0.3, 0, 0.05],
  cheese: [0.48, 0, 0.03],
  silk: [0.48],
  lobe: [0.34],
  honey: [0.26],
  white: [0.26],
  pips: [0.31],
  seeds: [0.4, 0, 0.16],
  jewels: [0.3],
  milk: [0.3],
  lemon: [0.3],
  yolk: [0.28, 0, 0.052],
  heart: [0.16],
  stick: [0.16],
  gold: [0.11],
  foam: [0.31],
  soda: [0.4, 0, 0.15],
  lotus: [0.28, 0.032, 0.022],
  oranges: [0.24],
  flame: [0.25, 0, -0.02],
  saturn: [0.25],
  tears: [0.29, -0.036, 0.098],
  loaf: [0.25],
  carrots: [0.23],
}
function objectPrint(ui, shape) {
  const { c, images } = ui
  // Local drawing area is one unit wide, with the origin at the centre.
  const piece = (key, x = 0, y = 0, size = 1) => {
    const i = pocketShapes.indexOf(key)
    if (!images.pockets) return
    const r = images.pockets.width / 8
    c.drawImage(
      images.pockets,
      (i % 8) * r,
      Math.floor(i / 8) * r,
      r,
      r,
      x - size / 2,
      y - size / 2,
      size,
      size,
    )
  }
  if (shape.endsWith('Prize')) {
    const which = season.find((t) => t.id + 'Prize' === shape)
    piece(which.part, 0, 0, 0.92)
    piece(
      [
        'gem',
        'snow',
        'crumb',
        'sugarStar',
        'curl',
        'gem',
        'bow',
        'choc',
        'flower',
        'shoot',
        'ingot',
        'frost',
        'bow',
        'seed',
      ][season.indexOf(which)] || 'seed',
      0.285,
      0.255,
      0.35,
    )
  } else if (
    shape === 'bunflower' ||
    shape === 'kiwistar' ||
    shape === 'redheart' ||
    shape === 'pods'
  ) {
    piece({ bunflower: 'flower', kiwistar: 'sugarStar', redheart: 'heart', pods: 'nut' }[shape])
  } else if (shape === 'sugar') {
    const colors = [
      [1, 0.4, 0.57],
      [1, 0.64, 0.06],
      [0.6, 0.84, 0.18],
      [0.38, 0.77, 0.95],
      [0.98, 0.13, 0.16],
      [1, 0.94, 0.78],
    ]
    colors.forEach((rgb, i) =>
      glaze(c, 0.33 * Math.cos(i * 1.047), 0.33 * Math.sin(i * 1.047), 0.15, 0.15, 0, rgb, 1),
    )
  } else if (shape === 'drop') {
    glaze(c, -0.137, -0.09, 0.293, 0.35, 0.49, [1, 0.96, 0.87], 1)
    glaze(c, 0.24, 0.22, 0.181, 0.217, -0.3, [1, 0.94, 0.81], 1)
  } else if (shape === 'bubble') {
    for (const [x, y, r] of [
      [-0.083, -0.066, 0.38],
      [0.224, 0.223, 0.213],
    ]) {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, '#c5f7ff50')
      g.addColorStop(0.64, '#89d5fa82')
      g.addColorStop(0.86, '#bbabf6')
      g.addColorStop(1, '#fffceb')
      ui.disk(x, y, r, g)
      ui.disk(x - 0.42 * r, y - 0.53 * r, r * 0.16, '#ffffff')
      ui.disk(x - 0.68 * r, y - 0.21 * r, r * 0.069, '#fffdf5')
    }
  } else if (shape === 'packet') {
    piece('packet', -0.17, -0.1, 0.72)
    piece('sachet', 0.18, 0.13, 0.71)
  } else if (shape === 'heart') {
    piece(shape, -0.175, -0.105, 0.66)
    piece(shape, 0.18, 0.158, 0.65)
  } else if (shape === 'gem') {
    for (let i = 0; i < 4; i++) piece(shape, (i - 1.5) * 0.235, Math.sin(i * 1.04) * 0.19 - 0.095, 0.32)
  } else if (shape === 'cube') {
    for (let i = 0; i < 4; i++)
      piece(shape, ((i % 2) - 0.5) * 0.44, (Math.floor(i / 2) - 0.5) * 0.44, 0.47)
  } else if (shape === 'seed' || shape === 'pip') {
    piece(shape, -0.27, 0.12, 0.47)
    piece(shape, 0, -0.22, 0.49)
    piece(shape, 0.27, 0.12, 0.47)
  } else piece(shape)
}
function portrait(ui, id, pocket, x, y, size) {
  const { c } = ui
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  if (pocket) objectPrint(ui, encounters[toys[id].id][1])
  else {
    const style = secrets[id][4]
    const [width, u = 0, v = 0] = framing[style] || [0.214]
    c.scale(1 / width, 1 / width)
    c.translate(-u, -v)
    paintFilling(c, style)
  }
  c.restore()
}

function emptyBook(ui) {
  const { c, H, rect, disk, text, heart, spark, line } = ui
  const y = (H + 30) / 2
  c.save()
  c.translate(160, y - 30)
  c.rotate(-0.13)
  rect(-50, -55, 106, 127, 14, '#722d1520')
  rect(-52, -57, 104, 124, 12, '#953923')
  rect(-47, -53, 97, 116, 10, '#fff0cb')
  line(-37, 58, 41, 58, '#e9cda2', 1)
  rect(17, 49, 13, 25, 1, '#679689')
  rect(-52, -67, 104, 121, 12, '#b94928')
  rect(-52, -67, 104, 117, 12, '#d96237')
  rect(-37, -66, 2, 115, 1, '#b94d2a')
  rect(-32, -59, 77, 102, 8, '#d96237', '#ffe3a190')
  disk(6, -8, 25, '#ab4426')
  disk(6, -10, 25, '#ffd882')
  disk(6, -10, 21, '#ffeab4')
  heart(6, -9, 13, '#d96237')
  spark(73, -30, 11, '#fff9d8')
  spark(84, -45, 5, '#fff9d8')
  spark(-77, 8, 7, '#fff9d8')
  c.restore()
  text('这里还空着', 160, y + 79, 17, ui.ink)
}

const tints = ['#f9dbd1', '#f4dae2', '#fbdfaf', '#e5ebc8', '#d4e9ed']
export function drawKeepsakes(ui, data, keys, scroll) {
  const { H, rect, disk, text, hit, images, ink, hot, spark } = ui
  if (!keys.length) {
    scroll.layout('book4', 103, H - 82, 0)
    return emptyBook(ui)
  }
  const solo = keys.length === 1
  const rows = Math.ceil(keys.length / 2)
  const available = H - 185
  const pitch = Math.min(available / Math.min(rows, 3), solo ? 310 : 202)
  const start = 103 + Math.max(0, (available - pitch * rows) / 2)
  drawRows(ui, scroll, 'book4', start, H - 82, keys.length, 2, pitch, (j, y) => {
    const c = ui.c
    const key = keys[keys.length - 1 - j]
    const desk = key < 0 ? -key - 1 : -1
    const id = desk >= 0 ? 0 : Math.floor(key / 2),
      pocket = key % 2 === 1
    const toy = toys[id]
    const title = desk >= 0 ? deskNames[desk] : pocket ? encounters[toy.id][0] : profiles[id][5]
    const w = solo ? 230 : 151,
      h = pitch - 9
    const x = solo ? 160 : j % 2 ? 240 : 80
    const footer = solo ? 76 : h >= 138 ? 55 : 41
    const r = Math.min((h - footer - 8) / 2, solo ? 93 : 60)
    const cy = y + (h - footer) / 2
    const left = x - w / 2
    rect(left, y + 3, w, h, 17, '#8f54212d')
    rect(left, y, w, h, 17, '#fffaf0', '#fffefa', 1.3)
    disk(x, cy, r, tints[toy.color])
    disk(x, cy, r * 0.875, '#fff9e957')
    spark(x + r * 0.78, cy - r * 0.66, r * 0.16, '#f0a430', 0.13)
    spark(x - r * 0.86, cy + r * 0.51, r * 0.11, '#f2ac38', 0.28)
    if (desk >= 0) deskMark(ui, desk, x, cy, r / 16, true)
    else portrait(ui, id, pocket, x, cy, 1.68 * r)
    const nameSize = solo ? 13 : 11
    const sourceY = y + h - (solo ? 26 : h >= 138 ? 17 : 12)
    if (solo) {
      const lineY = y + h - footer - 2
      for (let i = -13; i <= 13; i++) ui.disk(x + 7 * i, lineY, 1, '#cb8b6059')
    }
    text(title, x, sourceY - (solo ? 27 : 19), solo ? 21 : 15, ink, 'center', 700, w - 14)
    if (desk >= 0) {
      text('木桌上的秘密', x, sourceY, nameSize, hot)
      hit('back', left, y, w, h)
      return
    }
    text(toy.title, x + 11, sourceY, nameSize, hot)
    const iconSize = solo ? 26 : 20
    ui.tile(id, x - (toy.title.length * nameSize) / 2 + 9 - iconSize, sourceY - iconSize / 2, iconSize)
    if (id !== 4 || eggReady(data)) hit(id === 4 ? 'egg' : 'open' + id, left, y, w, h)
  })
  text(
    data.desk?.length === 3
      ? '木桌上的秘密都找齐了！'
      : keys.some((k) => k < 0)
        ? '木桌上还有 ' + (3 - (data.desk?.length || 0)) + ' 个秘密没发现'
        : '点卡片，重玩这款捏捏',
    160,
    H - 70,
    12,
    hot,
  )
}
