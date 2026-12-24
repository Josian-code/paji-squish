import { safeBox } from './safe.js'

const palettes = [
  ['#fcf3e4', '#eddbc2', '#dfc19e', '#a03931', '#4e2f20'],
  ['#fcf3e4', '#eddbc2', '#dfc19e', '#8c405c', '#452d35'],
  ['#fcf3e4', '#eddbc2', '#dfc19e', '#994023', '#4c2a1d'],
  ['#fcf3e4', '#eddbc2', '#dfc19e', '#34633e', '#213c2c'],
  ['#fcf3e4', '#eddbc2', '#dfc19e', '#235f64', '#253f3e'],
]
export function makePaper(view) {
  const paper = view.paper
  let c = view.context2d,
    listSurface,
    listContext
  let font = 'sans-serif',
    scale = 1,
    box,
    top,
    left,
    w,
    h,
    ink,
    hot,
    buttons = [],
    clip = null,
    loc = null,
    H = 600
  function layout(width, height, snap, scene) {
    w = width
    h = height
    box = safeBox(width, height, snap, scene)
    const bw = box.right - box.left,
      bh = box.bottom - box.top
    scale = Math.max(0.1, Math.min(bw / 320, bh / (scene === 'feed' ? 413 : 530)))
    H = Math.min(bh / scale, scene === 'feed' ? 591 : 744)
    top = box.top + (bh - H * scale) / 2
    left = box.left + (bw - 320 * scale) / 2
  }
  function disk(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, 6.284)
    c.fill()
  }
  function boxPath(x, y, width, height, r) {
    r = Math.min(r, width / 2, height / 2)
    c.beginPath()
    c.moveTo(x + r, y)
    c.arcTo(x + width, y, x + width, y + height, r)
    c.arcTo(x + width, y + height, x, y + height, r)
    c.arcTo(x, y + height, x, y, r)
    c.arcTo(x, y, x + width, y, r)
    c.closePath()
  }
  function rect(x, y, width, height, r, fill, stroke, lw = 1) {
    boxPath(x, y, width, height, r)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = lw
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function text(s, x, y, size, color = ink, align = 'center', weight = 700, max = 312) {
    size = size < 14 ? size + 1.8 : size < 16 ? size + 1 : size
    c.font = weight + ' ' + size + 'px ' + font
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(String(s), x, y, max)
  }
  function spark(x, y, r, color, spin = 0) {
    c.save()
    c.translate(x, y)
    c.rotate(spin)
    c.beginPath()
    c.moveTo(0, -r)
    for (let i = 0; i < 4; i++) {
      c.quadraticCurveTo(r * 0.13, -r * 0.13, r, 0)
      c.rotate(Math.PI / 2)
    }
    c.closePath()
    c.fillStyle = color
    c.fill()
    c.restore()
  }
  function line(x, y, u, v, col, lw = 2) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.strokeStyle = col
    c.lineWidth = lw
    c.lineCap = 'round'
    c.stroke()
  }
  function heart(x, y, r, color, outline = false) {
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, 0.83)
    c.bezierCurveTo(-2, -0.42, -0.68, -1.46, 0, -0.56)
    c.bezierCurveTo(0.68, -1.46, 2, -0.42, 0, 0.83)
    c.closePath()
    if (outline) {
      c.lineWidth = 2.2 / r
      c.lineJoin = 'round'
      c.strokeStyle = color
      c.stroke()
    } else c.fill()
    c.restore()
  }
  function paw(x, y, r, color) {
    disk(x, y + r * 0.24, r * 0.58, color)
    for (const [a, b] of [
      [-0.77, -0.23],
      [-0.31, -0.76],
      [0.31, -0.76],
      [0.77, -0.23],
    ])
      disk(x + a * r, y + b * r, r * 0.265, color)
  }
  function button(id, name, x, y, bw, bh, style = 'light', icon = '') {
    const dark = style === 'bold',
      accent = style === 'accent',
      lit = style === 'selected'
    const fill = dark ? ink : accent ? hot : lit ? '#ffe38b' : '#fffcf4'
    const col = dark || accent ? '#fffdf5' : ink,
      r = Math.min(bh * 0.51, 22)
    rect(x, y + 3, bw, bh, r, dark ? '#371828' : accent ? '#ad3447' : '#b26e653d')
    rect(x, y, bw, bh, r, fill, lit ? ink : dark || accent ? null : '#ffffffcc', lit ? 1.6 : 1)
    const size = bh < 37 ? 14 : bw < 95 ? 16 : bh >= 46 ? 18 : 17
    if (icon) {
      const ox =
          x + bw / 2 - ((name.length - (name.match(/[0-9 /]/g) || []).length * 0.5) * size) / 2 - 8,
        oy = y + bh * 0.51
      if (icon === 'heart') heart(ox, oy, 8, col)
      if (icon === 'spark') spark(ox, oy, 9, col, 0.24)
      if (icon === 'paw') paw(ox, oy, 8, col)
      if (icon === 'up') {
        line(ox - 5, oy + 2, ox, oy - 3, col)
        line(ox, oy - 3, ox + 5, oy + 2, col)
      }
    }
    text(
      name,
      x + bw / 2 + (icon ? 10 : 0),
      y + bh * 0.49,
      size,
      col,
      'center',
      700,
      bw - (icon ? 30 : 7),
    )
    hit(id, x, y, bw, bh)
  }
  function clipList(top, bottom, draw) {
    // The mini-app 2D API supports source rectangles but does not expose clip().
    // Reuse one 2x surface for the visible rows, independent of the list length.
    if (!listSurface) {
      const list = view.makeListSurface()
      listSurface = list.surface
      listContext = list.context
    }
    const pixels = Math.round((bottom - top) * 2)
    c = listContext
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, 640, pixels)
    c.setTransform(2, 0, 0, 2, 0, -2 * top)
    clip = { top, bottom }
    try {
      draw()
    } finally {
      clip = null
      c = view.context2d
    }
    c.drawImage(listSurface, 0, 0, 640, pixels, 0, top, 320, bottom - top)
  }

  let list = null
  function rows(spec) {
    list = { ...spec, slots: [], offset: -1 }
    moveRows(spec.offset)
  }
  function moveRows(offset) {
    if (!list || list.offset === offset) return
    const { top: start, bottom: end, cols, count, pitch, draw, max, slots } = list
    list.offset = offset
    const span = end - start,
      capacity = Math.ceil(span / pitch) + 1
    const first = Math.floor(offset / pitch)
    const last = Math.min(Math.ceil(count / cols), Math.ceil((offset + span) / pitch))
    view.hideRows()
    buttons = buttons.filter((b) => !b.clip)
    const leftUV = left / w,
      widthUV = (320 * scale) / w
    for (let r = first; r < last; r++) {
      const slot = r % capacity
      const row = view.getRow(slot)
      const y = start + r * pitch - offset
      const from = Math.max(start - y, 0),
        to = Math.min(pitch, end - y)
      if (to <= from) continue
      const fresh = slots[slot]?.index !== r
      if (fresh) {
        c = row.ctx
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.clearRect(0, 0, 640, 416)
        c.setTransform(2, 0, 0, 2, 0, 0)
        clip = { top: start, bottom: end }
        const before = buttons.length
        try {
          for (let i = r * cols; i < Math.min(count, (r + 1) * cols); i++) draw(i, 0)
          slots[slot] = { index: r, hits: buttons.splice(before) }
        } finally {
          clip = null
          c = view.context2d
        }
      }
      for (const b of slots[slot].hits) buttons.push({ ...b, y: b.y + y })
      row.place(
        leftUV,
        (top + (y + from) * scale) / h,
        widthUV,
        ((to - from) * scale) / h,
        from * 2,
        to * 2,
        fresh,
      )
    }
    const thumb = view.getRow(capacity)
    const size = Math.max(24, (span * span) / (max + span))
    if (!list.thumb) {
      thumb.ctx.setTransform(1, 0, 0, 1, 0, 0)
      thumb.ctx.clearRect(0, 0, 640, 416)
      thumb.ctx.fillStyle = '#99563299'
      thumb.ctx.fillRect(0, 0, 640, 416)
    }
    thumb.place(
      (left + 317 * scale) / w,
      (top + (start + ((span - size) * offset) / max) * scale) / h,
      (2.5 * scale) / w,
      (size * scale) / h,
      1,
      415,
      !list.thumb,
    )
    list.thumb = true
  }
  function hit(id, x, y, bw, bh) {
    const d = Math.max(44, (w * 44) / (360 * scale))
    buttons.push({
      id,
      clip,
      x: x + bw * 0.5,
      y: y + bh * 0.5,
      w: Math.max(bw, d),
      h: Math.max(bh, d),
    })
  }
  function command(p) {
    const found = buttons.filter(
      (b) =>
        (!b.clip || (p.y >= b.clip.top && p.y < b.clip.bottom)) &&
        Math.abs(p.x - b.x) <= b.w * 0.5 &&
        Math.abs(p.y - b.y) <= b.h * 0.5,
    )
    found.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
    return found[0]?.id
  }
  function begin(theme) {
    list = null
    view.hideRows?.()
    const pal = palettes[theme]
    ink = pal[4]
    hot = pal[3]
    buttons = []
    loc = null
    c.setTransform(paper.width / w, 0, 0, paper.height / h, 0, 0)
    c.globalAlpha = 1
    c.fillStyle = pal[0]
    const bg = c.createLinearGradient(0, 0, w * 0.42, h)
    bg.addColorStop(0, pal[0])
    bg.addColorStop(0.51, pal[1])
    bg.addColorStop(1, pal[2])
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.globalAlpha = 0.79
    if (view.images.table) c.drawImage(view.images.table, 0, 0, w, h)
    c.globalAlpha = 1
    // Leave enough contrast behind the host's white navigation glyphs.
    c.fillStyle = ink
    const edge = c.createLinearGradient(0, 0, 0, Math.max(top, 1))
    edge.addColorStop(0, ink + '68')
    edge.addColorStop(0.59, ink + '39')
    edge.addColorStop(1, ink + '00')
    c.fillStyle = edge
    c.fillRect(0, 0, w, top)
    c.translate(left, top)
    c.scale(scale, scale)
  }
  function brand(y) {
    text('啪叽脆皮捏捏', 160, y + 6, 33, ink)
  }
  function subject(toy, y, size, decor = true) {
    loc = { x: left + 160 * scale, y: top + y * scale, size: size * scale }
    const r = size * 0.406,
      wrap = toy.bagged ? 2 : toy.recipe?.wrap === 1 ? 1 : 0
    c.save()
    c.translate(160, y)
    if (wrap === 1) {
      disk(1, 6, r * 1.11, '#c49486')
      disk(0, 0, r * 1.11, '#fffffb')
      disk(0, 0, r * 1.045, '#d5cbbd')
      disk(0, 0, r * 1.032, '#fff6ed')
    }
    c.restore()
  }
  function meter(toy, y) {
    const a = [5, 9, 15, 8, 19, 13, 22, 12, 7, 18, 24, 15, 8, 15, 11, 7, 5]
    const bars = toy.meterBars
    for (let i = 0; i < a.length; i++) {
      const h = a[i] * 0.75
      rect(
        160 + (i - 8) * 6.5 - 1.65,
        y - h / 2,
        3.3,
        h,
        2,
        i + 1 <= bars ? hot : i < bars ? hot + ['', '60', '98', 'c8'][(bars - i) * 4] : '#79364130',
      )
    }
  }
  function subtitle(name, y) {
    text(name, 160, y, 16, hot)
  }
  function point(x, y) {
    const inside = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
    return {
      x: (x - left) / scale,
      y: (y - top) / scale,
      inside,
      u: loc ? (x - loc.x) / loc.size : 0,
      v: loc ? (y - loc.y) / loc.size : 0,
      radius: loc ? Math.max(0.06, (w * 44) / 720 / loc.size) : 0,
    }
  }
  return {
    layout,
    begin,
    brand,
    subject,
    point,
    clipList,
    rows: view.getRow ? rows : null,
    moveRows,
    command,
    button,
    rect,
    disk,
    spark,
    paw,
    heart,
    line,
    hit,
    subtitle,
    text,
    meter,
    get c() {
      return c
    },
    setFont(f) {
      font = f
    },
    get pageSpan() {
      return h / scale
    },
    tile(id, x, y, size) {
      const atlas = view.images.catalog
      if (atlas) {
        const step = atlas.width / 10
        c.drawImage(atlas, (id % 10) * step, Math.floor(id / 10) * step, step, step, x, y, size, size)
      } else {
        disk(x + size / 2, y + size / 2, size * 0.33, '#e3c6a780')
        text('加载中', x + size / 2, y + size / 2, 11, hot)
      }
    },
    get H() {
      return H
    },
    get ink() {
      return ink
    },
    get hot() {
      return hot
    },
    get loc() {
      return loc
    },
    images: view.images,
  }
}
