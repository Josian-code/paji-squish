// All distances are in paper coordinates. Keep positions per tab, independently
// for the album and the mold picker. A press on a moving list only stops it.
export function createScroll() {
  const offsets = new Map()
  let key,
    top = 0,
    bottom = 0,
    max = 0,
    offset = 0,
    speed = 0,
    drag = null
  function stop() {
    speed = 0
    drag = null
  }
  function place(y) {
    offset = Math.max(0, Math.min(max, y))
    if (offset === 0 || offset === max) speed = 0
    offsets.set(key, offset)
  }
  function contains(p) {
    return p.inside && p.y >= top && p.y < bottom
  }
  return {
    stop,
    reset(name) {
      offsets.delete(name)
      if (name === key) {
        stop()
        offset = 0
      }
    },
    layout(name, start, end, height, initial = 0) {
      if (name !== key) stop()
      key = name
      top = start
      bottom = end
      max = Math.max(0, height - (bottom - top))
      place(offsets.get(name) ?? initial)
      return { offset, max }
    },
    start(id, p, now) {
      if (!contains(p) || !max) return false
      const moved = !!speed
      speed = 0
      drag = { id, y: p.y, origin: p.y, time: now, velocity: 0, moved }
      return true
    },
    get position() {
      return offset
    },
    get busy() {
      return !!drag
    },
    get moving() {
      return !!speed
    },
    track(type, id, p, now) {
      if (!drag || drag.id !== id) return false
      if (type === 'cancel' || !p.inside) {
        stop()
        return true
      }
      const d = drag.y - p.y
      if (Math.abs(drag.origin - p.y) > 3.5) drag.moved = true
      if (drag.moved && d) {
        const dt = Math.max(8, now - drag.time)
        const v = Math.max(-3000, Math.min(3000, (1000 * d) / dt))
        drag.velocity = dt > 100 ? v : drag.velocity * 0.58 + v * 0.42
        place(offset + d)
        drag.y = p.y
        drag.time = now
      }
      const moved = drag.moved
      if (type === 'up') {
        if (moved && now - drag.time < 85 && Math.abs(drag.velocity) > 105) speed = drag.velocity
        drag = null
      }
      return moved
    },
    tick(dt) {
      if (!speed) return false
      const decay = Math.exp(-5.6 * dt)
      place(offset + (speed * (1 - decay)) / 5.6)
      speed *= decay
      if (Math.abs(speed) < 8) speed = 0
      return true
    },
    wheel(p, pixels) {
      if (drag || !max || !contains(p)) return false
      speed = 0
      place(offset + pixels)
      return true
    },
  }
}

// Draw just the rows intersecting the viewport. The same clip limits input,
// including the host-sized minimum tap rectangles used for small buttons.
export function drawRows(ui, scroll, name, top, bottom, count, cols, pitch, draw, initial = 0) {
  const height = Math.ceil(count / cols) * pitch
  const span = bottom - top
  const { offset, max } = scroll.layout(name, top, bottom, height, initial)
  if (ui.rows && max > 0) {
    ui.rows({ top, bottom, pitch, cols, count, draw, max, offset })
    return
  }
  const first = Math.floor(offset / pitch) * cols
  const end = Math.min(count, Math.ceil((offset + span) / pitch) * cols)
  ui.clipList(top, bottom, () => {
    for (let i = first; i < end; i++) draw(i, top + Math.floor(i / cols) * pitch - offset)
  })
  if (max > 0) {
    const size = Math.max(24, (span * span) / height)
    ui.rect(317, top, 2.5, span, 1.2, '#7a3e211c')
    ui.rect(317, top + ((span - size) * offset) / max, 2.5, size, 1.2, '#99563299')
  }
}
