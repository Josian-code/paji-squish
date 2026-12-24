// Distances are in paper units. Motion follows the finger until release.
export function createSwipe(game, ui, desk) {
  let gesture = null,
    offset = 0,
    tween = null,
    plan = null,
    incoming = null,
    ticket = 0,
    waiting = false,
    error = false
  function reset() {
    ticket++
    gesture = tween = plan = incoming = null
    offset = 0
    waiting = error = false
  }
  function prepare(direction = -1) {
    if (plan && plan.direction === direction && game.validPlan(plan)) return
    ticket++
    incoming = null
    error = false
    plan = game.planNext(direction)
    const version = ticket
    game
      .ensure(plan.item)
      .then(() => {
        if (ticket !== version) return
        incoming = game.create(plan.item)
        if (waiting) settle(true)
        game.redraw()
      })
      .catch(() => {
        if (ticket !== version) return
        error = true
        if (waiting) settle(false)
        game.redraw()
      })
  }
  function start(id, p, button) {
    if (error) reset()
    prepare()
    gesture = { id, p, button, y: p.y, at: game.clock(), v: 0, axis: '', max: 0 }
  }
  function settle(change) {
    waiting = false
    if (change && !incoming && !error) waiting = true
    const end = change && !error ? Math.sign(offset || plan?.direction || -1) * (waiting ? 0.12 : 1) : 0
    tween = {
      from: offset,
      end,
      at: game.clock(),
      duration: end === 0 ? 185 : Math.max(145, 285 * Math.abs(end - offset)),
    }
  }
  function handle(type, p, id) {
    if (tween || waiting) return true
    const g = gesture
    if (!g) return false
    if (g.id !== id) {
      if (type === 'down') {
        gesture = null
        if (offset) settle(false)
        else return false
      }
      return true
    }
    if (type === 'cancel' || !Number.isFinite(p.y)) {
      gesture = null
      if (offset) settle(false)
      return true
    }
    const dx = p.x - g.p.x,
      dy = p.y - g.p.y,
      now = game.clock()
    g.max = Math.max(g.max, Math.hypot(dx, dy))
    if (!g.axis && g.max >= 8) g.axis = Math.abs(dy) > Math.abs(dx) * 1.25 ? 'y' : 'x'
    if (g.axis === 'y') {
      if (dy) prepare(dy < 0 ? -1 : 1)
      if (p.y !== g.y || now - g.at > 85) {
        g.v = (p.y - g.y) / Math.max(8, now - g.at)
        g.y = p.y
        g.at = now
      }
      const distance = dy / (ui.pageSpan || ui.H)
      const limit = incoming ? 1 : 0.12
      offset = Math.max(-limit, Math.min(limit, distance))
    }
    if (type === 'up') {
      gesture = null
      if (g.axis === 'y')
        settle(
          Math.abs(dy) >= Math.min(ui.H * 0.14, 78) ||
            (Math.abs(dy) > 28 && g.v * Math.sign(dy) > 0.55),
        )
      else if (g.button && g.max < 10 && ui.command(p) === 'next') {
        prepare(1)
        offset = 0.001
        settle(true)
      } else if (!g.button && g.max < 10 && now - g.at <= 400 && p.y > 86 && p.y < ui.H - 170)
        if (!desk?.tap(p)) game.current.encounter?.knock(p.u, p.v, now)
    }
    return true
  }
  function step(now) {
    if (!tween) return false
    const f = Math.min(1, Math.max(0, (now - tween.at) / tween.duration))
    offset = tween.from + (tween.end - tween.from) * (1 - (1 - f) ** 3)
    if (f === 1) {
      if (Math.abs(tween.end) === 1) {
        game.commitNext(plan, incoming)
        reset()
      } else tween = null
    }
    return true
  }
  return {
    prepare,
    start,
    handle,
    step,
    reset,
    get animating() {
      return !!tween
    },
    get dragging() {
      return !!gesture
    },
    get offset() {
      return offset
    },
    get incoming() {
      return incoming
    },
    get busy() {
      return !!(gesture || waiting || tween)
    },
    get error() {
      return error
    },
    get waiting() {
      return waiting
    },
  }
}
