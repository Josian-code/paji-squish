import recorded from './recorded.js'
import { recordTouch } from './collection.js'
import { earnKeepsake } from './archive.js'
import { createToy } from './toy.js'
import { albumOrder, rnd, firstItem } from './catalog.js'

export function createSession(
  archive,
  sound,
  clock,
  host = typeof dy === 'undefined' ? null : dy,
  entry = firstItem,
) {
  let root = null,
    current = null,
    hasNewKeepsake = false,
    lastBuzz = -Infinity
  let restoring = false
  const past = [],
    future = []
  const remember = (list, item) => {
    if (list[list.length - 1] !== item) list.push(item)
    if (list.length > 120) list.shift()
  }
  function jump(item) {
    if (current.item !== item) {
      remember(past, current.item)
      future.length = 0
    }
  }
  sound.setMuted?.(archive.data.muted)
  function shake(kind) {
    if (restoring) return
    if (archive.data.haptics === false || !host) return
    const elapsed = clock() - lastBuzz
    const big = kind === 'burst'
    if (!big && kind !== 'enabled' && elapsed < (kind === 'rub' ? 260 : 105)) return
    if (big && current?.gesture === '揉开' && elapsed < 260) return
    lastBuzz = clock()
    const unavailable = () => {
      if (archive.data.haptics === false) return
      archive.data.haptics = false
      archive.write()
      api.redraw()
    }
    const short = () => {
      if (archive.data.haptics === false) return
      if (typeof host.vibrateShort !== 'function') return unavailable()
      try {
        host.vibrateShort({ fail: unavailable })?.catch?.(unavailable)
      } catch {
        unavailable()
      }
    }
    if (
      (typeof host.vibrateShort === 'function' && !current?.fruit) ||
      !big ||
      typeof host.vibrateLong !== 'function'
    )
      return short()
    let tried = false
    const fallback = () => {
      if (!tried) {
        tried = true
        short()
      }
    }
    try {
      host.vibrateLong({ fail: fallback })?.catch?.(fallback)
    } catch {
      fallback()
    }
  }
  function finish({ item, recipe, kind, star, trace, starAt }) {
    if (recipe || (restoring && archive.data.got[item])) return
    const d = archive.data
    if (item === 4) d.egg++
    else {
      const p = d.got[item]
      d.got[item] = { n: (p?.n || 0) + 1, star: star || !!p?.star, starAt, kind, trace }
    }
    archive.write()
  }
  function award(item, pocket) {
    if (restoring || !earnKeepsake(archive.data, item, pocket)) return
    hasNewKeepsake = true
    archive.write()
  }
  const create = (
    item,
    recipe = null,
    starAt = recipe?.star ?? rnd(4),
    feel = recipe ? recipe.feel : archive.data.carry && current ? current.settings : null,
    preview = false,
  ) =>
    createToy(item, recipe, starAt, {
      clock,
      sound,
      shake,
      feel,
      finish: preview ? () => {} : finish,
      discover: (item) => !preview && award(item, false),
      collect: (item) => !preview && award(item, true),
      speech: (take) => archive.data.speech !== false && recorded.includes(item * 10 + take),
      wrapped: () => !!archive.data.wrapped,
    })
  const replace = (t) => {
    current?.cancel()
    sound.silence()
    current = t
  }
  current = create(entry)
  const api = {
    archive,
    sound,
    create,
    clock,
    get hasNewKeepsake() {
      return hasNewKeepsake
    },
    markDiscovery() {
      hasNewKeepsake = true
    },
    viewKeepsakes() {
      hasNewKeepsake = false
    },
    get current() {
      return current
    },
    get replay() {
      return !!root
    },
    restoreHoop(count, trail) {
      restoring = true
      try {
        if (current.restoreHoop(count, trail)) this.recordTouch()
      } finally {
        restoring = false
      }
    },
    restoreFruit(mask) {
      if (!mask || !current.fruit) return
      restoring = true
      sound.setVisible(false)
      try {
        current.fruit.forEach(([x, y], i) => {
          if (mask & (1 << i)) current.single(x, y, 0.023)
        })
      } finally {
        restoring = false
        sound.setVisible(true)
      }
      this.recordTouch()
    },
    recordTouch() {
      if (recordTouch(archive.data, current.item, current.recipe)) archive.write()
    },
    ensure: () => Promise.resolve(),
    redraw() {},
    toggleWrap() {
      if (current.recipe) current.toggleWrap()
      else {
        archive.data.wrapped = !archive.data.wrapped
        archive.write()
      }
      sound.one(current.bagged ? 'bagSeal' : 'bagOpen', current.bagged ? 0.74 : 0.82)
      shake('wrap')
    },
    toggleSpeech() {
      const d = archive.data
      d.speech = d.speech === false
      archive.write()
    },
    toggleMute() {
      archive.data.muted = !archive.data.muted
      sound.setMuted(archive.data.muted)
      archive.write()
    },
    toggleHaptics() {
      archive.data.haptics = archive.data.haptics === false
      archive.write()
      if (archive.data.haptics) shake('enabled')
    },
    favorite(v) {
      jump(v.item)
      if (!root) root = current
      const t = create(v.item, v.recipe, v.star, v.feel)
      if (t.bagged !== v.bag) t.toggleWrap()
      replace(t)
    },
    restart(feel = current.settings) {
      const t = create(current.item, current.recipe, current.starAt, feel)
      if (t.bagged !== current.bagged) t.toggleWrap()
      replace(t)
    },
    planNext(direction = -1) {
      const d = archive.data,
        order = albumOrder(d)
      const i = order.indexOf(current.item),
        trail = direction < 0 ? past : future
      const saved = trail[trail.length - 1]
      const item = saved !== undefined ? saved : order[(i + direction + order.length) % order.length]
      return { d, source: current, item, direction, trail, saved }
    },
    validPlan(p) {
      return p.d === archive.data && p.source === current && p.trail[p.trail.length - 1] === p.saved
    },
    commitNext(p, toy) {
      if (!this.validPlan(p) || toy?.item !== p.item) return false
      if (p.saved !== undefined) p.trail.pop()
      remember(p.direction < 0 ? future : past, current.item)
      replace(toy)
      if (!root && p.item !== 4) {
        p.d.last = p.item
        p.d.bag = p.d.bag.filter((i) => i !== p.item)
        p.d.draw++
        archive.write()
      }
      return true
    },
    next() {
      root = null
      const p = this.planNext(1)
      this.commitNext(p, create(p.item))
    },
    open(item, recipe, starAt) {
      jump(item)
      if (!root) root = current
      replace(create(item, recipe, starAt))
    },
    resume() {
      if (root) {
        jump(root.item)
        replace(root)
        root = null
      }
    },
  }
  return api
}
