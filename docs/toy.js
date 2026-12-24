import { defaults, resolve, makeZones } from './feel.js'
import { makePulp } from './pulp.js'
import { settleChips } from './inclusions.js'
import { decodeTrail } from './trail.js'
import { cellsForToy } from './rupture.js'
import { network, detach, liftCluster, fractures } from './peel.js'
import { stressShell, finishShell } from './crust.js'
import { makeCoreMotion } from './coreMotion.js'
import { makeFizz } from './effervescence.js'
import { makeEncounter } from './encounters.js'
import { reactions, alternateShadows } from './characters.js'
import beats from './lineBeats.js'
import lineLengths from './lineLengths.js'
import { makeGrips, onFilm, rebound, contain } from './pouchSpace.js'
import { release, stepPool, stir, candyHeight } from './filling.js'
import { breakTile, discovered } from './discoveries.js'
import {
  toys,
  toppings,
  fittedBits,
  artName,
  recipeName,
  onToy,
  pads,
  clamp,
  dist,
  secrets,
} from './catalog.js'
import { makeLattice, params } from './lattice.js'

export function createToy(
  item,
  recipe,
  starAt,
  { sound, finish, clock, shake, discover, wrapped, speech, collect, feel },
) {
  let stage = 0,
    hand = null,
    tear = null,
    hits = [],
    gesture = '',
    reveal = false,
    carry = null
  let lastBit = -1
  const film = makeGrips()
  let bagOverride = null
  const bagged = () => bagOverride ?? (recipe ? recipe.wrap === 2 : !!wrapped?.())
  const character = toys[item].lines ? toys[item] : null
  let reactUntil = 0,
    lineUntil = 0,
    nextReply = -Infinity,
    lastTake = -1,
    caption = '',
    queued = null,
    pulse = null
  const hoop = item === 27 && !recipe
  const cracked = () => stage === 2 || !!wear.cells?.some((o) => o.v >= 0.32 * o.t)
  function reply(strong, bursting = false, ball = false) {
    if (!character || (stage === 2 && !bursting)) return
    const now = clock()
    reactUntil = Math.max(
      reactUntil,
      now + (alternateShadows.includes(item) ? 920 : strong ? 740 : 540),
    )
    if (hoop) {
      // The first ball touch can interrupt the opening caption once.
      if (ball && (wear.ballAt == null || now - wear.ballAt > 720)) wear.ballAt = now
      if (!bursting && strong && hand?.responded) return
      const steal = ball && lastTake !== 3 && !bursting
      if (!bursting && !steal && now < nextReply) return
      if (bursting && (lastTake === 0 || lastTake === 3) && now < lineUntil + 300) return
      if (strong && hand && !bursting) hand.responded = true
      const take = bursting
        ? lastTake === 4 || lastTake === 3
          ? 2
          : 4
        : steal
          ? 3
          : strong
            ? lastTake === 4
              ? 1
              : 4
            : lastTake === 0
              ? 3
              : lastTake === 3
                ? 1
                : lastTake === 1
                  ? 4
                  : 0
      const duration = take < 3 ? lineLengths[take] : take === 3 ? 3022 : 948
      const delay = bursting ? Math.max(520, lineUntil - now + 70) : 0
      lastTake = take
      lineUntil = now + delay + duration
      nextReply = lineUntil + 420
      pulse = bursting
        ? null
        : {
            start: now,
            times:
              take < 2
                ? beats[take]
                : take === 3
                  ? [114, 335, 591, 815, 1260, 1450, 1670, 1860, 2140, 2540]
                  : [73, 284, 540, 735],
            next: 0,
          }
      if (delay) {
        if (delay <= 240) caption = ''
        queued = { at: now + delay, caption: character.lines[take] }
      } else caption = character.lines[take]
      if (speech?.(take) !== false) sound.speak?.(item, take, delay)
      return
    }
    // Avoid overlapping reactions on rapid taps.
    if (item === 27 && bursting && lastTake === 0 && now < lineUntil + 300) return
    if (!bursting && now < nextReply) return
    const take = bursting ? 2 : item === 27 && lastTake < 0 ? 0 : strong || lastTake === 0 ? 1 : 0
    const delay = bursting ? Math.max(485, lineUntil - now + 60) : 0
    const length = lineLengths[(item - 27) * 3 + take]
    pulse = bursting ? null : { start: now, times: beats[(item - 27) * 2 + take], next: 0 }
    lastTake = take
    lineUntil = now + delay + length
    nextReply = lineUntil + 965
    reactUntil = Math.max(reactUntil, lineUntil)
    if (delay) {
      queued = { at: now + delay, caption: character.lines[take] }
    } else caption = character.lines[take]
    if (speech?.(take) !== false) sound.speak?.(item, take, delay)
  }
  const secret = secrets[item]
  function hidden(x, y, trigger) {
    if (!secret || wear.secret || (stage === 2 && trigger !== 'pearl')) return
    const [name, u, v, r, style] = secret
    if (!discovered(item, secret, wear, x, y, trigger, hand, bits.length)) return
    const local = ['gold', 'foam', 'frost', 'ruby'].includes(style)
    wear.secret = {
      name: material.profile[5],
      style,
      smeared: 0,
      x: local ? x : u,
      y: local ? y : v,
      t: clock(),
    }
    wear.dirty = true
    if (trigger !== 'pearl') grid.press(x, y, 0.61)
    flecks(x, y, 0, -0.23, 3)
    if (style === 'soda') one('soda', 0.97)
    else if (style === 'yolk') one('squirt', 0.84)
    else if (style === 'foam') one('wet', 0.53)
    else if (strike && trigger !== 'surprise')
      strike(['crystal', 'rain', 'pips', 'white'].includes(style) ? 'split' : 'ooze', 0.9)
    else if (!strike) one('charm', 0.72)
    if (trigger !== 'pearl') shake('secret')
    discover?.(item)
  }
  const tips = new Map(),
    bits = recipe ? fittedBits(recipe) : toppings[item]
  const { one, fx, hushBeds, foley, strike } = sound.forItem?.(item) || sound
  const fruit = toys[item].fruit

  // One hidden berry or cream centre in each bunch.
  const surprise = fruit ? Math.floor(Math.random() * fruit.length) : -1
  const accent = item === 7 ? [1, 0.91, 0.75] : [0.98, 0.05, 0.29]
  const crispy = !recipe && !!(toys[item].crispy || [1, 2, 13, 15, 22, 26].includes(item))
  const coating = toys[item].crispy
    ? toys[item].jam
    : item === 22
      ? [0.32, 0.13, 0.07]
      : crispy
        ? [0.82, 0.39, 0.065]
        : item === 14
          ? [0.42, 0.53, 0.12]
          : item === 7
            ? [0.72, 0.11, 0.13]
            : item === 11
              ? [0.48, 0.65, 0.06]
              : null
  function fruitAt(x, y) {
    if (!fruit) return -1
    let best = 1.17,
      nearest = -1
    fruit.forEach(([u, v, r], i) => {
      const q = dist(x, y, u, v) / r
      if (q < best) {
        best = q
        nearest = i
      }
    })
    return nearest
  }
  function candyAt(x, y) {
    if (!tear || !material.candies) return null
    let target = null,
      best = 0.069
    for (const p of tear.pool.mass) {
      if (!p.candy || p.lag > tear.pool.age) continue
      const h = p.y - candyHeight(tear.pool, p)
      const [u, v] = bagged() ? film.warp(p.x, h) : [p.x, h]
      const d = dist(x, y, u, v)
      if (d < best) {
        target = p
        best = d
      }
    }
    return target
  }
  const inReaction = () =>
    !!character && (clock() < reactUntil || !!(hand && !hand.filmOnly && hand.bit < 0))
  function shardAt(x, y) {
    const now = clock()
    for (let i = wear.shards.length - 1; i >= 0; i--) {
      const f = wear.shards[i]
      if (now - f.t < f.life * 1000 + f.delay) continue
      const u = f.u + f.dx,
        v = f.v + f.dy
      const r = f.radius + 0.012
      if ((x - u) ** 2 + (y - v) ** 2 < r * r) return f
    }
    return null
  }
  function grind(f) {
    const n = f.end - f.start
    if (n < 2) return false
    const at = f.start + Math.floor(n / 2),
      j = f.seed * 6.28
    const dx = Math.cos(j) * 0.024,
      dy = Math.sin(j) * 0.024
    const twin = {
      ...f,
      start: at,
      dx: f.dx - dx,
      dy: f.dy - dy,
      rot: f.rot - 0.38,
      radius: f.radius * 0.71,
      seed: (f.seed + 0.41) % 1,
    }
    f.end = at
    f.dx += dx
    f.dy += dy
    f.rot += 0.37
    f.radius *= 0.71
    if (f.wet) {
      // Both splinters re-enter the volume at their own landing point.
      f.wet = twin.wet = null
      f.checkX = twin.checkX = null
    }
    wear.shards.push(twin)
    flecks(f.u + f.dx, f.v + f.dy, dx, dy, 4)
    sound.detail?.('crackle', 0.5)
    shake('crack')
    return true
  }
  function surface(x, y) {
    return onToy(item, x, y) || pulp.hit(x, y)
  }
  function hitTest(x, y) {
    if (pulp.hit(x, y) || shardAt(x, y)) return true
    return (
      (!recipe &&
        stage === 2 &&
        [20, 44, 54, 57, 63, 68, 70, 76, 91, 94, 95].includes(item) &&
        Math.max(Math.abs(x), Math.abs(y)) < 0.39) ||
      // The two remaining pastry edges can outlive the model silhouette.
      // Their tap targets must be independent of random crumb positions.
      (!recipe &&
        stage === 2 &&
        (item === 45 ||
          item === 58 ||
          item === 64 ||
          item === 72 ||
          item === 79 ||
          item === 80 ||
          item === 82 ||
          item === 96) &&
        Math.abs(x) > 0.125 &&
        Math.abs(x) < 0.345 &&
        Math.abs(y) < 0.142) ||
      onToy(item, x, y, stage === 2) ||
      (inReaction() && onToy(item, x, y, true)) ||
      !!candyAt(x, y) ||
      !!tear?.pool.mass.some((p) => dist(x, y, p.x, p.y) < p.r * 1.33)
    )
  }
  const fresh = () => ({
    total: 0,
    sections: [],
    splitEnds: [0, 0],
    wave: 0,
    drift: 0,
    swell: 0,
    spillAt: 0,
    rippleX: 0,
    rippleY: 0,
    foamTime: 0,
    roll: 0,
    rollSpeed: 0,
    rollY: -0.173,
    jump: 0,
    fold: 0,
    pulseAt: -1000,
    sweets: 0,
    tiles: [],
    targets: new Set(),
    targetHits: 0,
    after: 0,
    collapse: 0,
    vent: 0,
    dirty: true,
    cells: null,
    flow: [],
    spent: [],
    pop: [],
    crushed: [],
    peel: fruit ? fruit.map(() => 0) : [],
    compression: 0,
    sink: 0,
    pits: [],
    dust: [],
    shards: [],
    chips: [],
    openings: [],
    scores: [],
    exposedFruit: [],
    released: false,
    presses: 0,
    miles: 0,
    knots: new Float32Array(19 * 19 * 3),
    last: 0,
  })
  let wear = fresh()
  let preparedCells
  function prepareShell() {
    if (wear.cells || preparedCells || stage === 2) return
    preparedCells = cellsForToy(item)
    network(preparedCells, item)
  }
  const softSkin = () =>
    material.custom
      ? !dry() && material.hard < 3
      : recipe
        ? settings.thick === 1
        : item === 1 || item === 3 || !!toys[item].soft
  const settings = {
    ...defaults(item),
    ...(recipe ? { juice: recipe.juice, thick: [0, 2, 1][recipe.shell] } : {}),
    ...(feel || recipe?.feel),
  }
  const originalTone = () =>
    recipe
      ? [
          [0.92, 0.035, 0.185],
          [0.485, 0.147, 0.882],
          [1, 0.79, 0.48],
          [0.24, 0.72, 0.36],
        ][recipe.tint]
      : toys[item].jam ||
        [
          [0.95, 0.035, 0.19],
          [1, 0.5, 0.028],
          [0.87, 0.53, 0.23],
          [1, 0.334, 0.09],
          [1, 0.4, 0.012],
        ][item]
  const material = resolve(item, recipe, settings, originalTone())
  const tone = () => material.tone,
    dry = () => material.dry,
    amount = () => material.volume,
    strand = () => material.thread
  const zones = makeZones(item, wear, material),
    goal = () => zones.count
  wear.mech = material
  wear.zones = zones
  const pulp = makePulp(item, material, zones, bagged, sound)
  wear.body = pulp
  function worldMove(id, x, y) {
    x = clamp(x, -0.45, 0.45)
    y = clamp(y, -0.421, 0.421)
    const p = tips.get(id)
    if (!p) return move(id, x, y)
    if (!pulp.grip.has(id) && !p.filmOnly) {
      // A stroke can enter the material from a loose flake or a gap.
      const steps = Math.max(1, Math.ceil(dist(x, y, p.x, p.y) / 0.025))
      for (let j = 0; j <= steps; j++) {
        const u = p.x + ((x - p.x) * j) / steps,
          v = p.y + ((y - p.y) * j) / steps
        if (!pulp.hit(u, v)) continue
        pulp.start(id, u, v, false)
        break
      }
    }
    const g = pulp.grip.get(id)
    if (!g) return move(id, x, y)
    const dx = x - g.x,
      dy = y - g.y
    const h = hand
    if (h?.press && !h.b && Math.hypot(x - h.a.ox, y - h.a.oy) < (h.load > 0 ? 0.022 : 0.008)) return
    if (h && (Math.hypot(x - g.downX, y - g.downY) >= 0.008 || g.travel > 0.082)) {
      if (h.press) sound.stopWind?.()
      h.press = false
      h.load = 0
      if (h.b || g.travel > 0.082) p.canTap = false
    }
    pulp.travel(id, x, y)
    // Trace every crossed note and discovery, including fast swipes.
    if (hand && !hand.b && g.travel > 0.009 && !wear.secret) {
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.02))
      for (let i = 1; i <= n && !wear.secret; i++) {
        const u = x - dx * (1 - i / n),
          v = y - dy * (1 - i / n)
        wear.swept = (wear.swept || 0) + Math.hypot(dx, dy) / n
        if (item === 99 || item === 54) {
          const zone = zones.at(u, v)
          const route = hand.sweep || (hand.sweep = [hand.zone?.i])
          if (route[route.length - 1] !== zone.i) {
            route.push(zone.i)
            if (item === 99) sound.detail?.('note' + zone.i, 0.36)
            if (route.length > 3) route.shift()
            hand.route = route.slice()
          }
        }
        if (['rub', 'smear', 'down'].includes(secrets[item]?.[5]) || item === 99 || item === 54)
          hidden(u, v, 'rub')
      }
    }
    return move(id, x, y)
  }
  let core = makeCoreMotion(material, tone(), bagged, sound),
    fizz = makeFizz(item, material, bagged, film, sound, shake, pulp)
  function adjust(f) {
    const prev = material
    const next = resolve(item, recipe, { ...settings, ...f }, originalTone())
    if (next.dry !== prev.dry && (wear.total || stage)) return false
    Object.assign(settings, f)
    const changed = next.mode !== prev.mode || next.core !== prev.core || next.custom !== prev.custom
    Object.assign(material, next)
    if (changed) {
      wear.swell = 0
      wear.vent = 0
      fizz = makeFizz(item, material, bagged, film, sound, shake, pulp)
    }
    core = makeCoreMotion(material, tone(), bagged, sound)
    pulp.tint()
    if (tear)
      Object.assign(tear.pool, {
        drag: material.drag,
        strand: material.thread,
        kind: material.kind,
        wet: [3, 7].includes(material.mode),
      })
    wear.dirty = true
    return true
  }
  function jet(x, y, dir, last, strong) {
    if (dry()) return
    pulp.spurt(x, y, dir, last, strong)
    if (!last && strong) {
      sound.detail?.(
        material.mode === 4
          ? 'burstJelly'
          : material.mode === 3 || material.mode === 7
            ? 'burstJuice'
            : material.mode === 6
              ? 'stretchEnd'
              : 'burstPulp',
        0.81,
      )
    }
  }
  function localBreak(c, x, y, sx, sy, dir, units, kind, dx, dy) {
    const final = !zones.left()
    // Keep the next ring of chips close to the finger even on an old opening.
    const prior = wear.openings.reduce((n, q) => n + Math.max(0, 1 - dist(q.x, q.y, sx, sy) / 0.078), 0)
    const base = material.burst
      ? 0.115
      : dry()
        ? 0.078
        : material.shellDepth > 1
          ? 0.064
          : material.shellDepth > 0.8
            ? 0.077
            : 0.088
    const radius = Math.min(0.145, (base + (units === 2 ? 0.03 : 0) + 0.014 * prior) * material.packing)
    wear.openings.push({ x: sx, y: sy, r: radius * (dry() ? 0.56 : 0.62) })
    wear.breach = { x, y, t: clock(), index: c.i, final }
    wear.opened = true
    pulp.eject(x, y, radius, final, dir)
    const press = kind === 'hold' || kind === 'rip'
    if (final) jet(x, y, dir, true, press)
    else if (material.burst && kind !== 'pair') jet(x, y, dir, false, false)
    else if (
      kind === 'rub' &&
      !dry() &&
      hand &&
      !hand.sweptJuice &&
      (hand.speed > 0.52 || hand.travel * 1000 > 0.62 * Math.max(1, clock() - hand.start))
    ) {
      // One small leading spray on a quick cut. A slow knead stays cohesive.
      hand.sweptJuice = true
      jet(x, y, [dx, dy], false, false)
    }
    const flavor = material.mode
    if (!final) {
      if (!dry() || material.core === 'soda') {
        core.emit(x, y, 0, 0, 3.5 * amount())
        fizz.press(x, y, false, false, true)
      }
      if (item === 99 && !material.instant && !dry()) {
        sound.detail?.('crackle', 0.61)
      }
      if (material.instant || dry()) {
        sound.detail?.(material.burst || material.kind === 'ice' ? 'snapIce' : 'crackle', 0.83)
        if (material.burst) sound.detail?.('crackle', 0.65)
        else if (dry() && material.hard <= 2) one('crumb', 0.48, 1.17, 0.043)
        else if (dry() && material.hard >= 4) one('chip', 0.64, 0.83, 0.027)
      }
      if (!press && !dry() && (item !== 99 || material.custom || material.burst)) {
        sound.detail?.(
          material.custom
            ? material.tail
            : flavor === 6
              ? 'stretchEnd'
              : flavor === 7
                ? 'shush'
                : 'rollDrop',
          0.31 + 0.15 * amount(),
        )
      }
      if (strike && item !== 99) strike(dry() ? 'split' : 'ooze', 0.52)
      grid.press(x, y, dry() ? 0.62 : 1.15 * material.soft)
      shake('crack')
    } else if (!dry() && flavor !== 7)
      sound.detail?.(flavor === 4 ? 'burstJelly' : flavor === 3 ? 'burstJuice' : 'burstPulp', 0.78)
    if (!wear.cells) wear.cells = preparedCells || cellsForToy(item)
    const reach = Math.min(0.177, radius + (dry() || material.burst ? 0.052 : 0.011))
    const patches = wear.cells.filter(
      (q) => !q.chipped && (q.x - sx) ** 2 + (q.y - sy) ** 2 < reach * reach && onToy(item, q.x, q.y),
    )
    patches.sort((a, b) => dist(sx, sy, a.x, a.y) - dist(sx, sy, b.x, b.y))
    const count = Math.ceil(material.shatter * (units === 2 || material.burst ? 1.59 : 1))
    const limit = Math.min(patches.length, count)
    const now = clock()
    for (let j = 0; j < limit; j++) {
      const chip = detach(
        wear,
        item,
        patches[j],
        now,
        1.56,
        bagged(),
        [sx, sy],
        j * (material.burst ? 1.8 : 2.4),
      )
      if (chip && (dry() || material.burst)) {
        // Split the real UV fan into several independent slivers. All its
        // triangles are conserved and landed pieces can be crushed again.
        const n = chip.end
        const pieces = Math.min(
          n,
          1 + Math.floor((5 - material.hard) * 0.58 + chip.seed + (material.burst ? 0.78 : 0.28)),
        )
        const radius = chip.radius / Math.sqrt(pieces)
        const dx = chip.dx,
          dy = chip.dy
        for (let k = 0; k < pieces; k++) {
          const part = k ? { ...chip } : chip
          const a = 6.283 * (chip.seed + k / pieces)
          part.start = Math.floor((n * k) / pieces)
          part.end = Math.floor((n * (k + 1)) / pieces)
          part.radius = radius
          const reach = material.burst ? 0.082 : material.shellDepth > 1 ? 0.027 : 0.047
          part.dx = clamp(chip.u + dx + Math.cos(a) * reach, -0.411, 0.411) - chip.u
          part.dy = clamp(chip.v + dy + Math.sin(a) * reach, -0.411, 0.411) - chip.v
          if (k) {
            part.spin *= k % 2 ? -1.12 : 0.83
            part.seed = (chip.seed + 0.31 * k) % 1
            wear.shards.push(part)
          }
        }
      }
    }
    if (dry() || material.burst || !limit) flecks(x, y, 0, -0.09, Math.max(6, Math.min(18, limit)))
    wear.revision = (wear.revision || 0) + 1
    for (let j = 0; j < 19; j++)
      for (let i = 0; i < 19; i++) {
        const a = i / 18 - 0.5,
          b = j / 18 - 0.5
        if ((x - a) ** 2 + (y - b) ** 2 > 0.044) continue
        const k = 3 * (i + j * 19),
          q = Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 0.015)
        wear.knots[k + 2] = Math.max(-0.18, wear.knots[k + 2] - q * 0.076)
        wear.knots[k] += q * (a - x) * 0.23
        wear.knots[k + 1] += q * (b - y) * 0.23
      }
  }
  let nextSnap = -Infinity,
    snapIndex = item
  function snap(level, force = false) {
    if (!force && clock() < nextSnap) return
    nextSnap = clock() + 72
    sound.coat?.(snapIndex++, level * (bagged() ? 0.94 : 1))
  }
  // Lift an actual piece from the nearest remaining patch of glaze.
  // This never charges the filling or adds a second press to the meter.
  function chipAt(x, y, settled = false, force = 1, stroke = false, scoring = false) {
    // Walk out to a locally stressed edge. Repeatedly pressing the exposed
    // filling may not remove a distant, untouched piece of glaze.
    let cell,
      best = (stroke ? 0.047 : 0.113) ** 2
    for (const o of wear.cells) {
      if (o.chipped) continue
      const d = (x - o.x) ** 2 + (y - o.y) ** 2
      if (d >= best || !onToy(item, o.x, o.y)) continue
      if (d > 0.075 ** 2 && o.v < 0.3 * o.t) continue
      cell = o
      best = d
    }
    if (scoring) {
      // A scratch starts under the fingertip and meets real fracture edges.
      const cracks = cell ? fractures(wear, item, cell, force) : []
      const load = Math.max(0.29, zones.charge),
        t = clock()
      const root = { x, y }
      for (let i = 0; i < 4; i++) {
        const a = (cell?.r || 0) * 6.28 + i * 1.57 + wear.scores.length * 0.38
        const reach = 0.024 + load * 0.036
        const joint = { x: x + Math.cos(a) * reach * 0.48, y: y + Math.sin(a) * reach * 0.48 }
        const tip = {
          x: joint.x + Math.cos(a + 0.45) * reach * 0.58,
          y: joint.y + Math.sin(a + 0.45) * reach * 0.58,
        }
        const faces = cell ? [cell] : []
        cracks.push(
          { a: root, b: joint, faces, along: 1, width: 1, tip: 0.71 },
          { a: joint, b: tip, faces, along: 1, width: 0.71, tip: 0.27 },
        )
      }
      wear.scores.push({ cracks, t, load })
      wear.lineAt = t
      return null
    }
    return liftCluster(wear, item, cell, clock() - (settled ? 1100 : 0), force, bagged(), stroke)
  }
  function flecks(x, y, dx, dy, n) {
    for (let i = 0; i < n; i++) {
      let vel = Math.random() * 0.37 + 0.16,
        ang = Math.random() * 6.283
      wear.dust.push({
        x,
        y,
        u: Math.cos(ang) * vel + dx * 0.92,
        v: Math.sin(ang) * vel - 0.28 + dy * 0.9,
        r: 0.005 + Math.random() * 0.011,
        t: clock(),
        s: Math.random(),
      })
    }
    if (wear.dust.length > 54) wear.dust.splice(0, wear.dust.length - 54)
  }
  function openFruit(c) {
    const i = c.i
    wear.peel[i] = c.spent
    if (item === 7 && i === surprise && c.spent === 2) hidden(c.x, c.y, 'surprise')
    if (!zones.full(c)) return
    const [x, y, r] = fruit[i]
    wear.crushed.push(i)
    wear.exposedFruit.push([x, y, r])
    if (i === surprise) hidden(x, y, 'surprise')
  }
  // Keep pressure in material space. A new touch opens its own dent, while
  // repeated pressure rolls the rim of the old one outwards.
  function indent(x, y, force) {
    let pit,
      closest = 0.086
    for (const o of wear.pits) {
      const r = dist(x, y, o.x, o.y)
      if (r < closest) {
        closest = r
        pit = o
      }
    }
    if (!pit) {
      pit = {
        x,
        y,
        n: 0,
        a: 0.68 * Math.sin(item * 2.7 + wear.pits.length * 17.3 + x * 23 - y * 16),
      }
      wear.pits.push(pit)
    }
    const share = Math.min(0.25, force / (1 + pit.n))
    pit.x += (x - pit.x) * share
    pit.y += (y - pit.y) * share
    pit.n = Math.min(18, pit.n + force)
    return pit.n
  }
  function damage(x, y, force, kind, dx = 0, dy = 0, canFinish = true, restoring = false) {
    if (stage === 2 && Math.hypot(x, y) >= 0.35 && !hitTest(x, y)) return false
    const after = stage === 2,
      soft = softSkin(),
      tap = kind === 'tap',
      rub = kind === 'rub',
      pair = kind === 'pair'
    const now = clock(),
      tr = tear?.split
    const squares = item === 54 || item === 60,
      keys = item === 99
    const moving = rub || pair
    if (!after && kind !== 'hold' && kind !== 'rip' && !surface(x, y)) return false
    const [sx, sy] = after ? [x, y] : pulp.restAt(x, y)
    const c = zones.at(x, y)
    const fresh = !zones.full(c)
    if (keys && rub && !after && !wear.sections.includes(c.i)) wear.sections.push(c.i)
    if ((keys || item === 54) && rub && hand && !hand.sweep) {
      const path = hand.route || (hand.route = [hand.zone?.i])
      if (path[path.length - 1] !== c.i) {
        path.push(c.i)
        if (path.length > 3) path.shift()
        if (keys) sound.detail?.('note' + c.i, 0.36)
      }
    }
    const units = after ? 0 : zones.load(c, kind, force, dx, dy, hand)
    const openedSection = units > 0
    // Trigger the transient before particle emission and mesh work, on
    // exactly the input or simulation step that opened the shell.
    if (openedSection && !restoring) {
      const last = !zones.left()
      const gain = last
        ? keys
          ? 1
          : 0.88
        : material.burst || (keys && !dry())
          ? 1
          : dry()
            ? 0.89
            : tap
              ? 0.71
              : 0.78
      snap(gain, true)
    }
    if (keys && tap && !restoring) sound.detail?.('note' + c.i, fresh ? 0.39 : 0.34)
    if (openedSection) {
      if (fruit && fresh) openFruit(c)
      if (keys && !tap && !rub && !restoring) sound.detail?.('note' + c.i, 0.4)
      if (!restoring)
        localBreak(c, x, y, sx, sy, kind === 'rip' ? hand?.direction : null, units, kind, dx, dy)
      else pulp.eject(x, y, 0.078, !zones.left(), null)
    }
    if (!after) wear.total = zones.progress()
    if (!recipe && !material.custom) {
      wear.rippleX = x
      wear.rippleY = y
      wear.drift = clamp(wear.drift + dx * 1.8 + x * 0.08, -0.32, 0.32)
      wear.wave = clamp(wear.wave + Math.abs(dx) + Math.abs(dy) + (tap ? 0.075 : 0.027), 0, 0.24)
      if (item === 57)
        wear.rollSpeed = clamp(
          wear.rollSpeed + dx * 9 + (tap ? (x > wear.roll ? -0.55 : 0.55) : 0),
          -2,
          2,
        )
      if (item === 62 || item === 66) wear.jump = 1
      if (material.core === 'stretch')
        wear.fold = clamp(wear.fold + Math.hypot(dx, dy) * 1.8 + (pair ? 0.08 : 0.012))
      if (
        after &&
        (item === 45 ||
          item === 58 ||
          item === 64 ||
          item === 72 ||
          item === 79 ||
          item === 80 ||
          item === 82 ||
          item === 96)
      ) {
        const side = x > 0 ? 1 : 0
        if (!wear.splitEnds[side] && Math.abs(x) > 0.125) {
          wear.splitEnds[side] = 1
          const edge = wear.cells
            .filter((c) => !c.chipped && onToy(item, c.x, c.y) && c.x > 0 === !!side)
            .sort((a, b) => dist(x, y, a.x, a.y) - dist(x, y, b.x, b.y))
          for (const c of edge.slice(0, 12)) detach(wear, item, c, now, 1.3, bagged(), [x, y])
          wear.revision++
          sound.detail?.('crackle', 0.5)
          shake('crack')
        }
      }
      if (!after && item === 61 && (tap || rub)) {
        const col = Math.round(y / 0.114)
        const row = Math.round(x / 0.132 - col * 0.5)
        const key = row * 8 + col
        if (
          Math.abs(row) <= 2 &&
          Math.abs(col) <= 2 &&
          Math.abs(row + col) <= 2 &&
          !wear.sections.includes(key)
        ) {
          wear.sections.push(key)
          sound.detail?.('rollDrop', 0.38)
        }
      }
      if (
        after &&
        (item === 60 || item === 46 || item === 68 || item === 66) &&
        now - wear.pulseAt > 140
      ) {
        wear.pulseAt = now
        sound.detail?.(squares ? 'snapIce' : 'rollDrop', 0.38)
      }
    }
    if (after) {
      stir(tear.pool, x, y, dx, dy, tap)
      if (material.mode === 7 && (tap || rub) && pulp.hit(x, y))
        fizz.press(x, y, true, rub, false, dx, dy)
    }
    if (rub || pair)
      for (const f of wear.shards) {
        if (f.wet || now < f.t + f.delay + 1000 * f.life) continue
        const x1 = bagged() ? rebound(f.u + f.dx, f.radius) : f.u + f.dx
        const y1 = bagged() ? rebound(f.v + f.dy, f.radius) : f.v + f.dy
        const m = clamp(1 - dist(x, y, x1, y1) / 0.164)
        if (m && bagged()) {
          f.dx = x1 - f.u
          f.dy = y1 - f.v
        }
        f.dx = clamp(f.u + f.dx + dx * m, -0.42, 0.42) - f.u
        f.dy = clamp(f.v + f.dy + dy * m, -0.42, 0.42) - f.v
        f.rot += m * dx * 6
      }
    if (tr) {
      let d = tear.dir,
        q = (x - tear.mid[0]) * d[0] + (y - tear.mid[1]) * d[1],
        move = Math.sign(q) * Math.min(Math.abs(q), 0.059 * tear.pool.open)
      x -= d[0] * move
      y -= d[1] * move
    }
    const tile =
      !recipe &&
      !after &&
      (item === 19 || item === 22) &&
      (tap || rub || kind === 'hold') &&
      breakTile(item, wear, x, y)
    if (tile) {
      grid.press(x, y, item === 22 ? 1.44 : 1.1)
      shake('crack')
    }
    if (!wear.cells) wear.cells = preparedCells || cellsForToy(item)
    const softForce = soft ? 0.91 : 1
    let power = (force * softForce) / material.resistance
    let reach = 0
    for (let o of wear.cells) {
      const r = dist(sx, sy, o.x, o.y)
      if (r < 0.079) reach = Math.max(reach, o.v)
    }
    const depth = !after && (tap || kind === 'hold') ? indent(x, y, force) : 0
    const radius = (tap ? 0.094 : rub ? 0.076 : 0.083) + Math.min(0.15, reach * 0.0095 + 0.004 * depth)
    const impact = after
      ? { best: reach, opened: 0 }
      : stressShell(wear, item, sx, sy, power, Math.min(0.112, radius))
    // Motion is already resampled at a constant material-space spacing.
    // Never wait for repeated pressure at the same coordinate during a rub.
    const scrape = (rub || pair) && !fruit
    // A light tap below the shell threshold scores the surface. It does
    // not remove polygons, bleed filling or play the wet release sound.
    const scoring = tap && !after && !openedSection
    const lifted =
      !after && (tap || scrape || impact.opened > 0 || kind === 'hold')
        ? chipAt(sx, sy, restoring, force, scrape, scoring)
        : null
    const best = impact.best,
      changed = impact.opened > 0 || (scrape && !!lifted)
    const wet = !scoring && (after || !!fruit || depth >= 2 || best >= (soft ? 2.85 : 1.85))
    if (wet) wear.opened = true
    if (
      !restoring &&
      !after &&
      !keys &&
      !openedSection &&
      (tap || changed || kind === 'hold' || pair || rub) &&
      (!canFinish || wear.total + force < goal())
    ) {
      if (scoring) sound.detail?.('stress', 0.25 + 0.55 * zones.charge)
      else snap(changed ? 0.78 : tap ? 0.71 : 0.38, tap)
    }
    const direction = Math.atan2(dy, dx)
    let tint
    const reward = wear.secret
    if (reward && rub) {
      const d = dist(x, y, reward.x, reward.y)
      if (
        d < 0.14 &&
        !['stick', 'gold', 'paw', 'rain', 'sprout', 'cherry', 'seeds', 'pips'].includes(reward.style)
      ) {
        const k = 0.73 * clamp(1 - d / 0.14)
        const u = reward.x + dx * k,
          v = reward.y + dy * k
        if (onToy(item, u, v)) {
          reward.x = u
          reward.y = v
          reward.smeared = clamp(reward.smeared + 0.045 * k)
        }
        const pale = ['milk', 'foam', 'white', 'frost', 'flake'].includes(reward.style)
        const shade = pale
          ? [1, 0.96, 0.85]
          : ['yolk', 'lobe', 'cheese', 'silk', 'honey', 'swirl'].includes(reward.style)
            ? [1, 0.69, 0.073]
            : [1, 0.164, 0.32]
        wear.flow.push({
          x,
          y,
          r: 0.074 + reward.smeared * 0.049,
          a: direction,
          f: 0.72,
          tint: shade,
          alpha: 0.89,
          flat: true,
        })
        if (wear.miles % 5 === 0) one('wet', 0.42)
      }
    }
    if (fruit && wet) {
      const finger = hand?.a
      const picked = fruitAt(x, y) === surprise
      // Pigment rides on the fingertip and is diluted by the next fruit.
      const dye = picked ? 0.97 : rub ? (finger?.dye || 0) * 0.84 : 0
      if (finger) finger.dye = dye
      if (dye > 0.035) tint = tone().map((c, i) => c * (1 - dye) + accent[i] * dye)
    }
    if (rub || pair) {
      // Move existing drops with the stroke. Leave the brittle shell fixed.
      for (const o of wear.flow) {
        const f = clamp(1 - dist(o.x, o.y, x, y) / 0.184)
        if (!f) continue
        o.x += dx * f * 0.67
        o.y += dy * f * 0.67
        o.r = Math.min(0.149, o.r + 0.003 * f)
        o.a = direction
        o.f = clamp(o.f - 0.06 * f, 0.39, 1)
      }
    }
    if (!scoring && (wet || soft) && !dry() && (wet || !depth)) {
      const r =
        (0.032 + 0.0055 * Math.min(12, best) + (after ? 0.021 : 0)) *
        Math.sqrt(amount()) *
        (rub ? 1.22 : 1)
      if (
        tap &&
        (after || wear.presses % 3 === 0) &&
        wet &&
        best > 3 &&
        material.cover > 0.35 &&
        !['pulp', 'fleshy', 'ice'].includes(material.kind)
      )
        for (let i = 0; i < 3; i++) {
          let a = i * 2.09 + wear.total * 0.74,
            b = 0.5 * r + 0.85 * r * Math.random()
          wear.flow.push({
            x: x + Math.cos(a) * b,
            y: y + Math.sin(a) * b,
            r: 0.006 + Math.random() * 0.016,
            f: 0.81,
            a,
            alpha: 0.87,
          })
        }
      wear.flow.push({
        x: x + 0.015 * Math.sin((wear.total + wear.after) * 4),
        y: y + 0.014 * Math.cos((wear.total + wear.after) * 5),
        tint,
        a: rub ? direction : Math.sin(wear.total * 2.4) * 0.83,
        r,
        f: rub ? 0.62 : 0.66 + 0.17 * Math.cos(wear.total * 4.64),
        alpha:
          (depth && !recipe ? 0.21 : wet ? (rub ? 0.68 : 0.94) : 0.16) *
          (material.cover > 0.35 && !['pulp', 'fleshy', 'ice'].includes(material.kind) ? 0.77 : 0.47),
        flat: !wet || (rub && wear.miles % 3 !== 0),
      })
    }
    if (wear.flow.length > 74) wear.flow.splice(0, wear.flow.length - 74)
    for (let j = 0; j < 19; j++)
      for (let i = 0; i < 19; i++) {
        let u = i / 18 - 0.5 - x,
          v = j / 18 - 0.5 - y,
          d = u * u + v * v,
          k = (i + j * 19) * 3
        const width = (soft ? 0.012 : 0.008) + 0.0023 * depth
        let f = Math.exp(-d / width) * power,
          s = wear.knots
        const current = wear.mech
        const oldX = s[k],
          oldY = s[k + 1]
        const reach2 = (u + oldX) ** 2 + (v + oldY) ** 2
        if (rub || pair) f = Math.exp(-reach2 / (0.014 * current.soft)) * Math.min(1.2, force * 3.4)
        const drag = (after ? 1.13 : 1.04) * (0.56 + 0.58 * current.plastic) * current.soft
        const locked = item === 5 && Math.hypot(u + x, v + y - 0.05) < 0.081
        if (locked) f *= 0.08
        if (item === 67 || item === 93) {
          const twist = Math.sin((v + y) * 33 + (u + x) * 18)
          s[k] += dy * twist * f * 0.28
          s[k + 1] -= dx * twist * f * 0.28
        }
        if ((item === 45 || item === 50) && moving)
          f *= item === 45 ? 0.65 + Math.abs(dy) * 23 : 0.61 + Math.abs(dx) * 22
        const limit = bagged() ? 0.135 : current.dry ? 0.152 : 0.238 + 0.085 * current.plastic
        const spread = depth ? 0.107 / (1 + 0.13 * depth) : 0.073
        s[k] = clamp(s[k] + f * (dx * drag + u * spread), -limit, limit)
        s[k + 1] = clamp(s[k + 1] + f * (dy * drag + v * spread), -limit, limit)
        const curl = depth ? 0.009 * power * Math.exp(-((d / width - 1.83) ** 2) / 0.54) : 0
        s[k + 2] = clamp(
          s[k + 2] -
            f * (soft ? 0.046 : 0.032) * current.depth * (0.33 + current.plastic) +
            Math.exp(-d / 0.025) * power * 0.003 +
            curl,
          -0.135,
          0.034,
        )
      }
    if (after) wear.after += power
    else {
      wear.total = zones.progress()
      if (
        hits.length < 20 &&
        (tap || !hits.length || dist(x + 0.5, y + 0.5, ...hits[hits.length - 1]) > 0.11)
      )
        hits.push([x + 0.5, y + 0.5])
    }
    if (!after && (tap || kind === 'hold' || rub)) {
      // The remaining shell buckles as pressure builds. Breaking beads alone
      // never flattens the object or advances the main contact animation.
      const load = wear.total / goal()
      wear.sink = Math.max(wear.sink, clamp((load - 0.13) / 0.87) ** 1.24 * (soft ? 0.47 : 0.35))
    }
    if (tap || kind === 'crisp') {
      if (!after) wear.presses++
      grid.press(x, y, dry() ? 0.51 : after ? 0.93 : material.soft * (soft ? 1.15 : 1.36))
    }
    if (kind === 'hold') grid.press(x, y, 0.39 + force * 0.34)
    if (rub) {
      wear.miles++
      encounter.rub(x, y, wear.miles)
    }
    if (restoring) {
      wear.dirty = true
      stage = 1
      return true
    }
    hidden(x, y, kind)
    const finalHit = !after && openedSection && zones.left() === 0
    const rewarded = !reward && wear.secret
    if (!after && !finalHit && (tap || pair || rub || kind === 'hold'))
      reply(!tap, false, hoop && tap && dist(x, y, 0.232, 0.151) < 0.158)
    if (!finalHit && (changed || tap)) shake(rub ? 'rub' : changed ? 'crack' : 'tap')
    else if (rub && wear.miles % 5 === 0) shake('rub')
    if (
      !finalHit &&
      !rewarded &&
      !keys &&
      !openedSection &&
      (tap || now - wear.last > 96 || (changed && now - wear.last > 64))
    ) {
      const rapid = wear.last && now - wear.last < 145
      wear.last = now
      const rate =
        (settings.thick === 2 ? 0.84 : soft ? 0.91 : 1.04) * (1 - 0.11 * clamp(wear.total / goal()))
      if (strike) {
        const stress = clamp(wear.total / goal())
        const tearing = tile || changed || depth >= 2 || (crispy && best > 1.3)
        const centre = after || fruit || (wet && (depth > 2 || best > 3.1))
        let key = tearing ? 'split' : 'tap'
        // A growing opening catches the torn lip again between pushes into
        // the centre. Spread-out taps can still break a weakened outer skin.
        const catchesEdge = Math.floor(depth) % (soft ? 4 : 3) === (soft ? 1 : 0)
        if (centre && (!tearing || !catchesEdge)) key = 'ooze'
        if (tap && !after && depth < 1.5 && !tile && !fruit)
          key = stress < 0.29 ? 'tap' : stress > 0.6 && wear.presses % 2 ? 'ooze' : 'split'
        if (tap && !after && stress > 0.38 && stress < 0.82 && wear.presses % 5 === 2) key = 'tap'
        if (!after && (stress >= 0.82 || (kind === 'hold' && hand?.load > 0.76))) key = 'give'
        if (tap || changed || tile || (!rub && !pair)) {
          const gain = tap ? 0.68 + 0.21 * stress : kind === 'hold' ? 0.53 + 0.32 * hand.load : 0.56
          // Keep the brief shell transient even while the filling is being pushed.
          if (
            !after &&
            !fruit &&
            (key === 'tap' || (key === 'ooze' && !wet) || (hoop && stress >= 0.22))
          )
            key = stress > 0.81 ? 'give' : 'split'
          if (scoring) key = zones.charge > 0.65 ? 'split' : 'tap'
          strike(key, gain * (bagged() ? 0.94 : 1) * (rapid ? 0.88 : 1))
        }
      } else if (crispy && !after && (changed || tap || rub))
        one('crunch', changed ? 0.81 : tap ? 0.62 : 0.26)
      else if (wet && !dry() && (!changed || best > 3.6)) {
        one('pop', tap ? 0.73 : 0.25, rate)
        if (changed) one('chip', tap ? 0.48 : 0.23, rate, 0.012)
      } else if (soft) one(wet ? 'pop' : 'soft', tap ? 0.69 : 0.32, rate)
      else one(changed ? 'chip' : tap ? 'hair' : 'crumb', changed ? 0.79 : tap ? 0.63 : 0.26, rate)
      if (!strike && changed && !soft) one('crumb', tap ? 0.3 : 0.18, 1.14, 0.069)
    }
    if (
      !scoring &&
      !finalHit &&
      !openedSection &&
      !after &&
      !dry() &&
      material.mode !== 7 &&
      (tap || changed || rub || pair || kind === 'hold')
    ) {
      const released = after || changed || depth >= 2 || best >= 1.85
      if (released) core.emit(x, y, dx, dy, Math.min(4, best))
      fizz.press(x, y, after, rub, released, dx, dy)
    }
    wear.dirty = true
    if (!after) stage = 1
    if (finalHit) {
      burst(
        kind === 'rip'
          ? hand.endKind
          : rub
            ? '揉开'
            : pair
              ? '拧开'
              : kind === 'hold'
                ? '按爆'
                : '敲开',
        hand?.direction || [1, 0],
        [x, y],
      )
      return true
    }

    return false
  }

  // The auxiliary lattice is only for the package drape, never a second body.
  const cloth = makeLattice(item, recipe, wear)
  const grid = { anchor: pulp.anchor, press: pulp.impulse, clear: cloth.clear }
  const encounter = makeEncounter(toys[item].id, {
    film,
    bagged,
    grid,
    item,
    vibrate: shake,
    collect,
    custom: !!recipe,
    audio: (event, level) => sound.encounter?.(item, event, level * (bagged() ? 0.88 : 1)),
  })
  let pocketFinger = null
  function deform(mesh) {
    cloth.deform(mesh)
  }
  function locate(i, t = clock(), projected = true) {
    const [x, y] = bits[i]
    const q = pulp.anchor(x, y)
    if (secret?.[5] === 'pearls') {
      const limit = bagged() ? 0.33 : 0.365
      q[0] = clamp(q[0], -limit, limit)
      q[1] = clamp(q[1], -limit, limit)
    }
    return projected && bagged() ? film.warp(...q) : q
  }
  function findBit(x, y, radius) {
    // Include spent positions in nearest-centre selection. Touching a stain must
    // go through to the skin, never redirect to a nearby intact pearl.
    let index = -1,
      best = Infinity
    for (let i = 0; i < bits.length; i++) {
      const [u, v] = locate(i)
      if (Math.abs(x - u) > radius || Math.abs(y - v) > radius) continue
      const d = dist(x, y, u, v)
      if (stage === 2 && wear.pop.includes(i)) continue
      if (d < best) {
        best = d
        index = i
      }
    }
    return wear.pop.includes(index) ? -1 : index
  }
  function pop(i) {
    if (i < 0 || wear.pop.includes(i)) return false
    const [x, y, k] = bits[i]
    wear.pop.push(i)
    wear.spent.push({ x, y, k, t: clock(), i })
    wear.dirty = true
    lastBit = i
    // Shell progress is accounted for by the contact, never the decoration.
    const load = k === 0 ? 0.15 : 0.19
    for (let v = 0; v < 19; v++)
      for (let u = 0; u < 19; u++) {
        const d = (u / 18 - 0.5 - x) ** 2 + (v / 18 - 0.5 - y) ** 2,
          j = 3 * (u + 19 * v) + 2
        wear.knots[j] = Math.max(-0.119, wear.knots[j] - 0.026 * load * Math.exp(-d / 0.0035))
      }
    grid.press(x, y, load * 1.6)
    if (!recipe && [46, 49, 56].includes(item) && strike)
      strike(item === 56 ? 'split' : item === 49 ? 'give' : 'ooze', 0.89)
    else if (k && strike)
      sound.forItem([0, 2, 23, 9, 12, 11, 22, 25, 6][k]).strike(k === 3 ? 'ooze' : 'split', 0.82)
    else one(k === 0 ? 'seed' : 'chip', 0.93)
    shake('pearl')
    hidden(x, y, 'pearl')
    return true
  }
  function tapAt(p, bit, load = 0) {
    if (p.bubble && fizz.pop(p.bubble) && (stage === 2 || !surface(p.ox, p.oy))) return
    const flake = shardAt(p.ox, p.oy)
    if (flake && bit < 0 && !p.candy && grind(flake) && (stage === 2 || !surface(p.ox, p.oy))) return
    if (pop(bit) && (stage === 2 || !surface(p.ox, p.oy))) {
      encounter.tap(p.ox, p.oy, clock())
      return
    }
    // Capture on contact. A bouncing candy can move before the finger lifts.
    const candy = p.candy
    if (candy) {
      if (!candy.candy) return
      candy.candy = false
      candy.r = 0.015
      wear.sweets++
      stir(tear.pool, candy.x, candy.y, 0, 0, true)
      flecks(candy.x, candy.y, 0, -0.06, 3)
      grid.press(candy.x, candy.y, 0.65)
      one('seed', 0.86)
      if (wear.sweets === 5) one('charm', 0.57, 1, 0.106)
      shake('pearl')
      return
    }
    lastBit = -1
    const pad = item === 0 ? pads.findIndex(([x, y]) => dist(p.ox, p.oy, x, y) < 0.105) : -1
    if (pad >= 0 && !reveal && pad === starAt && stage !== 2) {
      reveal = true
      fx('charm')
    }
    const intact = stage !== 2
    const hitsBefore = wear.presses
    const follow = intact && bit < 0 && surface(p.x, p.y)
    damage(follow ? p.x : p.ox, follow ? p.y : p.oy, 1 + 0.8 * clamp((load - 0.4) / 0.6), 'tap')
    if (hitsBefore < wear.presses && intact === (stage !== 2)) encounter.tap(p.ox, p.oy, clock())
  }
  function point(id, x, y, bit) {
    return {
      id,
      x,
      y,
      ox: x,
      oy: y,
      lx: x,
      ly: y,
      prevX: x,
      prevY: y,
      bit,
      candy: candyAt(x, y),
      canTap: true,
    }
  }
  function rebase(p) {
    p.ox = p.prevX = p.lx = p.x
    p.oy = p.prevY = p.ly = p.y
  }
  function down(id, x, y, radius) {
    if (pocketFinger?.id === id || tips.has(id) || tips.size >= 2) return false
    if (bagged() && !onFilm(x, y)) return false
    const bit = findBit(x, y, radius)
    if (!tips.size && !pocketFinger) {
      const prize = encounter.find(x, y)
      if (prize && bit < 0 && (stage === 2 || !surface(x, y))) {
        pocketFinger = { id, x, y, start: clock() }
        encounter.take(prize, x, y)
        if (bagged()) one('bag', 0.35)
        return true
      }
    }
    // Only capture bubbles on the broken filling. Active beads and the original
    // surface remain available for multi-touch even beneath a bubble.
    const bubble = bit < 0 && !tips.size && !pocketFinger && !candyAt(x, y) && fizz.find(x, y)
    const empty = !bubble && bit < 0 && !hitTest(x, y)
    const rim = bagged() && empty
    if (empty && !rim && !(hand && Math.hypot(x, y) < 0.475)) return false
    // A second real touch can take over a prop press for a two-finger stretch.
    if (pocketFinger) {
      const first = pocketFinger
      if (!hitTest(first.x, first.y)) return false
      encounter.release(true)
      pocketFinger = null
      const finger = point(first.id, first.x, first.y, -1)
      finger.canTap = false
      tips.set(first.id, finger)
      beginSingle(finger)
    }
    // A finger may join a rub just as the shell breaks.
    if (carry) {
      rebase(carry.a)
      beginSingle(carry.a)
      carry = null
    }
    const p = point(id, x, y, bit)
    p.bubble = bubble
    if (!rim && (!bubble || (stage !== 2 && surface(x, y)))) pulp.start(id, x, y, true)
    if (rim) {
      p.filmOnly = true
      p.canTap = false
      film.grab(id, x, y)
      one('bag', 0.72)
      shake('rub')
    }
    tips.set(id, p)
    if (hand) {
      pairWith(p)
      return true
    }
    beginSingle(p)
    if (!rim && stage !== 2 && material.instant && hand.press) {
      if (bubble) {
        fizz.pop(bubble)
        p.bubble = null
      }
      // A brittle recipe breaks on the down event. Suppress the release
      // tap. Continued pressure can still shatter the remaining shell.
      const h = hand
      if (bit >= 0) {
        pop(bit)
        h.bit = p.bit = -1
      }
      p.canTap = false
      const before = zones.left()
      damage(x, y, 1.28, 'crisp')
      h.cuts = before - zones.left()
      h.lastCut = 0
      if (!h.cuts) p.canTap = true
    }
    // A quiet contact is distinct from the fracture. Film and brittle
    // materials already have their own downstroke. Never predict a break.
    if (!rim && !bagged() && !bubble && bit < 0 && !material.instant && hand?.press)
      sound.press?.(item, material.soft > 1 ? 0.19 : 0.24)
    if (bagged() && !rim) one('bag', 0.43)
    if (!rim && bit < 0 && !strike && hand && !material.instant)
      one(softSkin() || hand.after ? 'soft' : 'touch', 0.21)
    return true
  }
  function beginSingle(p) {
    const after = stage === 2
    const f = fruitAt(p.x, p.y)
    hand = {
      a: p,
      filmOnly: !!p.filmOnly,
      fruit: f,
      b: null,
      bit: p.canTap ? p.bit : -1,
      start: clock(),
      after,
      load: 0,
      pressedSteps: 0,
      zone: zones.at(p.x, p.y),
      duration: material.hold - 170,
      ratio: 0,
      angle: 0,
      dist: 0,
      now: 0,
      speed: 0,
      peak: 0,
      moved: 0,
      crack: false,
      travel: 0,
      press: !after && p.canTap && surface(p.x, p.y),
      lastMove: clock(),
      foldAt: clock(),
      foldTravel: 0,
      bagTravel: 0,
    }
    hand.charge = zones.left() - zones.charge
  }
  function pairWith(b) {
    const h = hand,
      a = h.a
    sound.stopWind?.()
    if (pulp.grip.get(a.id)?.sweeping) pulp.start(a.id, a.x, a.y, false)
    h.b = b
    h.path = 0
    h.ripped = h.cutPulp = false
    h.filmOnly = !!(a.filmOnly || b.filmOnly)
    h.start = clock()
    h.foldAt = h.start
    h.foldTravel = 0
    rebase(a)
    h.dist = h.now = Math.max(0.045, dist(a.x, a.y, b.x, b.y))
    h.bearing = Math.atan2(b.y - a.y, b.x - a.x)
    h.speed = h.peak = h.angle = h.ratio = h.load = h.moved = h.mark = h.travel = 0
    h.initial = clamp(wear.total / goal())
    h.pullLimit = Math.min(
      material.tearDistance * (1 - 0.21 * h.initial),
      Math.max(0.09, (0.87 - h.dist) * 0.66),
    )
    if (tear) h.open = tear.pool.open
    h.crack = h.press = false
    h.a.canTap = b.canTap = false
    if (!h.filmOnly) fx('soft')
  }
  function move(id, x, y) {
    if (pocketFinger?.id === id) {
      pocketFinger.x = x
      pocketFinger.y = y
      encounter.drag(x, y, clamp((clock() - pocketFinger.start) / 670))
      return
    }
    const p = tips.get(id)
    if (!p) return
    if (carry) {
      const q = carry
      const crossed = dist(x, y, p.x, p.y) > 0.005
      if (!crossed) return
      for (const finger of tips.values()) rebase(finger)
      carry = null
      hand = {
        ...q,
        after: true,
        prior: 2,
        press: false,
        load: 0,
        peak: 0,
        speed: 0,
        angle: 0,
        ratio: 0,
        travel: 0.001,
        foldAt: clock(),
        foldTravel: 0,
        bagTravel: 0,
        moved: 0,
        mark: 0,
      }
      if (q.b) {
        hand.dist = hand.now = Math.max(0.045, dist(q.a.x, q.a.y, q.b.x, q.b.y))
        hand.bearing = Math.atan2(q.b.y - q.a.y, q.b.x - q.a.x)
        hand.open = tear.pool.open
      }
    }
    if (!hand) return

    const h = hand
    p.x = clamp(x, -0.64, 0.64)
    p.y = clamp(y, -0.64, 0.64)
    h.lastMove = clock()
    if (bagged()) film.move(id, p.x, p.y)
    if (h.filmOnly) {
      // Track the whole stroke, including fast swipes through a narrow part.
      // Pinching two empty corners must never start the toy's pressure timer.
      if (p.filmOnly) {
        const x0 = p.lx,
          y0 = p.ly
        const steps = Math.max(1, Math.ceil(dist(p.x, p.y, x0, y0) / 0.018))
        for (let j = 1; j <= steps; j++) {
          p.lx = x0 + ((p.x - x0) * j) / steps
          p.ly = y0 + ((p.y - y0) * j) / steps
          if (!hitTest(p.lx, p.ly)) continue
          p.filmOnly = false
          pulp.start(id, p.lx, p.ly, false)
          shake('tap')
          break
        }
      }
      if (h.a.filmOnly || h.b?.filmOnly) {
        if (dist(p.x, p.y, p.ox, p.oy) > 0.019) {
          h.a.canTap = false
          if (h.b) h.b.canTap = false
        }
        return
      }
      const endX = p.x,
        endY = p.y
      p.x = p.lx
      p.y = p.ly
      rebase(p)
      if (h.b) {
        rebase(h.b)
        pairWith(h.b)
      } else {
        beginSingle(p)
        hand.press = false
        hand.a.canTap = false
        grid.press(p.x, p.y, 0.56)
      }
      return worldMove(id, endX, endY)
    }
    h.moved = Math.max(h.moved, dist(p.x, p.y, p.ox, p.oy))
    h.path = (h.path || 0) + dist(p.x, p.y, p.prevMoveX ?? p.ox, p.prevMoveY ?? p.oy)
    p.prevMoveX = p.x
    p.prevMoveY = p.y
    if (h.moved >= (h.b ? 0.024 : 0.032) || h.path > 0.082) {
      if (h.press) sound.stopWind?.()
      h.load = 0
      h.a.canTap = false
      if (h.b) h.b.canTap = false
      h.press = false
      lastBit = -1
    }
    if (h.b) {
      // Solve the seam in this input callback, before local abrasion. A
      // single coalesced move must be enough to rupture a loaded pair.
      h.travel = h.path
      measure(h)
      return
    }
    if (
      !h.after &&
      !bagged() &&
      !h.filmOnly &&
      h.moved > 0.235 &&
      h.moved > 0.87 * h.path &&
      (Math.abs(p.x) >= 0.407 || Math.abs(p.y) >= 0.4) &&
      !onToy(item, p.x, p.y) &&
      Math.hypot(p.x, p.y) > Math.hypot(p.ox, p.oy) + 0.13 &&
      surface(p.ox, p.oy)
    ) {
      const dx = p.x - p.ox,
        dy = p.y - p.oy,
        len = Math.hypot(dx, dy)
      rupture(h, '拉爆', [dx / len, dy / len], [p.ox + 0.36 * dx, p.oy + 0.36 * dy])
      return
    }
    {
      const finger = p
      const dx = finger.x - finger.lx,
        dy = finger.y - finger.ly,
        d = Math.hypot(dx, dy)
      const step = 0.032,
        n = Math.floor(d / step)
      if (n > 0) {
        for (let j = 0; j < n; j++) {
          let u = (dx * step) / d,
            v = (dy * step) / d
          finger.lx += u
          finger.ly += v
          h.travel += step
          if (damage(finger.lx, finger.ly, 0.3, 'rub', u, v)) return
        }
      }
    }

    measure(h)
  }
  function rupture(h, kind, dir, point) {
    if (h.ripped || stage === 2 || h.filmOnly) return
    h.ripped = true
    h.direction = dir
    h.endKind = kind
    let [x, y] = point
    if (!surface(x, y)) {
      x = h.a.ox
      y = h.a.oy
    }
    damage(x, y, 1.96, 'rip')
  }
  function measure(h) {
    const { a, b } = h
    if (b) {
      h.now = dist(a.x, a.y, b.x, b.y)
      const diff = Math.max(0.045, h.now) - h.dist
      if (h.after && !h.ripped && !h.cutPulp && diff > material.tearDistance && !h.filmOnly) {
        h.cutPulp = true
        const seam = pulp.tear(a, b)
        if (seam && !dry()) {
          jet(seam[0], seam[1], [(b.x - a.x) / h.now, (b.y - a.y) / h.now], false, true)
          shake('pull')
        }
      }
      h.pinch = diff < 0
      let ang = Math.atan2(b.y - a.y, b.x - a.x) - h.bearing
      h.angle = Math.atan2(Math.sin(ang), Math.cos(ang))
      if (h.now < 0.05) h.angle *= h.now / 0.05
      const cfg = params[item]
      let max = h.pinch
        ? Math.max(0.078, Math.min(cfg[1], h.dist * 0.79))
        : Math.min(cfg[0], Math.max(0.17, (0.94 - h.dist) * 0.89))
      let r = Math.abs(diff) / max
      const swift = clamp((h.speed - 1) * 0.072, 0, 0.115)
      h.ratio = r * (1 + swift)
      h.peak = Math.max(h.peak, clamp(h.ratio))
      const bias = recipe
        ? (recipe.rule === (h.pinch ? 3 : 2) ? 0.82 : 1.13) *
          (recipe.shell === 1 ? 1.085 : recipe.shell === 0 ? 0.95 : 1)
        : 1
      h.ratio /= bias * (1 - h.initial * 0.38)
      if (!h.pinch) h.ratio = diff / h.pullLimit
      const tx = (a.ox + b.ox) * 0.5,
        ty = (a.oy + b.oy) * 0.5
      if (h.ripped && !h.after) return
      if (h.after) {
        if (h.cutPulp) h.ripped = true
        const pool = tear.pool
        if (!tear.split && diff > 0.12) {
          tear.split = true
          tear.dir = [(b.x - a.x) / h.now, (b.y - a.y) / h.now]
          tear.mid = [clamp(tx, -0.128, 0.128), clamp(ty, -0.128, 0.128)]
        }
        if (tear.split) pool.open = clamp((h.open || 0) + diff * 3.92, 0, 1.63)
        if (h.pinch && diff < -0.117 && pool.open < 0.22 && !pool.reunited) {
          pool.reunited = true
          pool.mix = clamp(pool.mix + 0.46)
          pool.energy = 1
          pool.settled = 0
          for (const p of pool.mass) {
            p.vx += (tx - p.x) * 2.8
            p.vy += (ty - p.y) * 2.8
          }
          one('pop', 0.79)
          shake('crack')
        }
        if (!h.pinch && diff > 0.174 && pool.reunited) {
          pool.reunited = false
          one('snap', 0.65)
          shake('pull')
        }
        h.ratio = Math.min(0.94, h.ratio)
        return
      }
      hidden(tx, ty, 'pair')
      const twist = Math.abs(h.angle) > 1.63 && h.travel > 0.3
      if (h.ratio >= (h.pinch ? 1 + 0.085 * (settings.hard - 3) : 1) || twist) {
        const d = Math.max(0.001, h.now)
        const dir =
          h.now < 0.018
            ? [Math.cos(h.bearing), Math.sin(h.bearing)]
            : [(b.x - a.x) / d, (b.y - a.y) / d]
        const seam = !twist && !h.pinch ? pulp.tear(a, b) : null
        rupture(
          h,
          twist ? '拧开' : h.pinch ? '双指捏爆' : '双指拉爆',
          dir,
          seam || [(a.x + b.x) * 0.5, (a.y + b.y) * 0.5],
        )
        return
      }
      if (h.ratio > 0.48 && !h.crack) {
        h.crack = true
        shake('pull')
        sound.detail?.('stress', 0.48)
      }
    } else if (h.travel > 0) {
      h.peak = Math.max(h.peak, clamp(h.travel * 0.95))
    }
  }
  // A crease comes from new travel, never from the spring's residual speed.
  // Distances are fractions of the film width. Limit even two fingers to one burst.
  function rustle(h, t, distance) {
    if (distance < 0.0005 || t - h.lastMove > 95) return
    h.foldTravel += distance
    h.bagTravel += distance
    const ms = t - h.foldAt
    const fast = h.foldTravel >= 0.098 && h.foldTravel * 1000 >= Math.min(ms, 170) * 0.89
    if (ms < (fast ? 103 : 144) || h.foldTravel < 0.038) return
    const level = (h.filmOnly ? 0.66 : 0.31) * (0.69 + 0.31 * clamp(h.foldTravel / 0.17))
    sound.one(fast ? 'bagFold' : 'bagSlide', level)
    h.foldAt = t
    h.foldTravel = 0
  }
  function evolve(t, dt) {
    const h = hand
    if (!h) return
    let v = 0
    for (const p of [h.a, h.b]) {
      if (!p) continue
      v += dist(p.x, p.y, p.prevX, p.prevY)
      p.prevX = p.x
      p.prevY = p.y
    }
    h.speed = clamp(h.speed * Math.exp(-dt * 31) + v * 24, 0, 4)
    if (t - h.lastMove > 95) h.speed = 0
    if (v && bagged()) rustle(h, t, v)
    if (h.filmOnly) {
      foley(h.speed, !!h.b, false, false, false, true, true)
      return
    }
    if (!h.b && h.a.bubble && t - h.start >= 320 && !h.travel && !h.broken && !h.after) {
      fizz.pop(h.a.bubble)
      h.a.bubble = null
      h.press = h.press && surface(h.a.x, h.a.y)
    }
    if (!h.b && h.press && !h.after && h.bit >= 0 && t - h.start >= 330) {
      pop(h.bit)
      h.bit = h.a.bit = -1
    }
    if (!h.b && h.press && !h.after && h.bit < 0) {
      const prev = h.load
      h.load = clamp((t - h.start - 170) / h.duration)
      h.peak = Math.max(h.peak, h.load)
      if (!prev && h.load && h.load < 1) sound.wind?.()
      if (prev < 0.32 && h.load >= 0.32 && h.load < 0.69) {
        sound.detail?.('stress', 0.37)
        grid.press(h.a.x, h.a.y, 0.36)
      }
      if (prev < 0.55 && h.load >= 0.55) hidden(h.a.ox, h.a.oy, 'hold')
      if (prev < 0.69 && h.load >= 0.69 && h.load < 1) {
        sound.detail?.('stress', 0.73)
        grid.press(h.a.x, h.a.y, 0.62)
        shake('press')
      }
      if (h.load >= 1) {
        h.a.canTap = false
        h.press = false
        sound.stopWind?.()
        damage(h.a.x, h.a.y, 1.93, 'hold')
        h.load = 0
        return
      }
    } else if (h.b) measure(h)
    if (h === hand)
      foley(
        h.speed,
        !!h.b,
        wear.opened,
        softSkin(),
        dry(),
        bagged(),
        false,
        material.custom ? material.mode : 0,
      )
  }
  function up(id, cancelled = false) {
    if (pocketFinger?.id === id) {
      pocketFinger = null
      encounter.release(cancelled)
      return
    }
    const p = tips.get(id)
    if (!p) return
    // A slow frame must not lose a completed charge between tick and up.
    if (
      !cancelled &&
      hand?.press &&
      !hand.b &&
      !hand.after &&
      clock() - hand.start >= hand.duration + 170
    )
      evolve(clock(), 0)
    sound.stopWind?.()
    pulp.end(id)
    tips.delete(id)
    film.release(id)
    const h = hand
    hand = carry = null
    hushBeds()
    // A tap belongs to the finger that lifted, never to its stationary partner.
    if (h && !cancelled) {
      if (
        bagged() &&
        !tips.size &&
        (h.bagTravel > 0.033 || h.load > 0.14 || dist(p.x, p.y, p.ox, p.oy) > 0.033)
      )
        sound.one('bagLift', h.filmOnly ? 0.45 : 0.24)
      if (p.canTap && !h.broken) tapAt(p, p.bit, h.load)
      else if (!h.filmOnly && (h.peak > 0.045 || h.b)) {
        encounter.gesture(h)
        fx('relax', clamp(h.peak))
      }
    }
    for (const remaining of tips.values()) {
      // Re-grip at the current position so the previous pull cannot become a rub.
      if (cancelled || h?.b || (remaining.bit >= 0 && wear.pop.includes(remaining.bit)))
        remaining.canTap = false
      rebase(remaining)
      if (!remaining.filmOnly) pulp.start(remaining.id, remaining.x, remaining.y, false)
      beginSingle(remaining)
    }
  }
  function single(x, y, radius) {
    if (bagged() && !onFilm(x, y)) return false
    const bit = findBit(x, y, radius)
    const prize = encounter.find(x, y)
    if (prize && bit < 0 && (stage === 2 || !surface(x, y))) {
      encounter.take(prize, x, y)
      encounter.release()
      return true
    }
    if (bit < 0 && !candyAt(x, y) && fizz.pop(fizz.find(x, y)) && (stage === 2 || !surface(x, y)))
      return true
    if (bit < 0 && !hitTest(x, y)) {
      if (!bagged()) return false
      film.grab(0, x, y)
      film.release(0)
      one('bag', 0.67)
      shake('rub')
      return true
    }
    if (bagged()) one('bag', 0.43)
    if (bit < 0 || surface(x, y)) {
      pulp.start(-1, x, y, true)
      pulp.end(-1)
    }
    tapAt(point(0, x, y, bit), bit)
    return true
  }
  function cancel() {
    sound.stopWind?.()
    pulp.reset()
    tips.clear()
    pocketFinger = null
    encounter.quiet()

    reactUntil = lineUntil = 0
    caption = ''
    queued = null
    nextReply = -Infinity
    film.reset()
    hand = carry = null
    hushBeds()
    grid.clear()
  }
  function restoreHoop(count, code) {
    if (!hoop || stage || !Number.isInteger(count) || count < 1 || count > goal()) return false
    const points = decodeTrail(code, count)
    const safe = points && points.every(([x, y]) => hitTest(x, y))
    let last
    for (let i = 0; i < count; i++) {
      last = safe ? points[i] : [0, 0.04]
      damage(last[0], last[1], 1, 'tap', 0, 0, true, true)
    }
    grid.clear()
    snapIndex = item + count
    if (count === goal()) burst('敲开', [1, 0], last, true)
    return true
  }
  function burst(kind, dir = [1, 0], mid = [0, 0.04], restored = false) {
    if (stage === 2) return
    const split = kind === '双指拉爆' || kind === '拉爆'
    tear = {
      split,
      dir,
      mid: mid.slice(),
      t: clock(),
      seeds: Array.from({ length: 24 }, () => Math.random()),
    }
    if (restored) tear.t -= 1800
    if (item === 54 || item === 60 || item === 65 || item === 99) {
      const n = item === 99 ? 9 : item === 65 ? 8 : 4
      for (let i = 0; i < n; i++) if (!wear.sections.includes(i)) wear.sections.push(i)
    }
    for (const p of tips.values()) p.canTap = false
    carry = hand
    hand = null
    hushBeds()
    stage = 2
    wear.released = true
    wear.revision = (wear.revision || 0) + 1
    encounter.burst()
    // Rupture the loaded shell in a fast outward wave. A hard break can
    // start without a previous tap. Every ejected piece leaves a real gap.
    if (!wear.cells && preparedCells) wear.cells = preparedCells
    finishShell(wear, item, ...tear.mid)
    const [x, y] = tear.mid
    const distToHit = (c) => Math.hypot(c.x - x, c.y - y)
    const score = (c) =>
      (item === 45 && !recipe ? Math.abs(c.x - x) * 0.76 + Math.abs(c.y - y) * 0.44 : distToHit(c)) -
      0.042 * Math.min(2, c.v / c.t) -
      0.042 * c.r
    const candidates = wear.cells
      .filter((c) => !c.chipped && onToy(item, c.x, c.y))
      .sort((a, b) => score(a) - score(b))
    const time = clock() - (restored ? 1100 : 0)
    const count = dry() ? 34 : fruit ? 19 : character ? 15 : crispy ? 26 : 18
    const front = candidates
      .slice(0, count + (wear.chips.length < 5 ? 8 : 0))
      .sort((a, b) => distToHit(a) - distToHit(b))
    const clusters = new Map()
    for (let j = 0; j < front.length; j++) {
      const q = front[j]
      const band = Math.min(3, Math.floor((4 * j) / front.length))
      const sector = Math.floor((Math.atan2(q.y - y, q.x - x) + Math.PI) * 1.27)
      const group = band * 10 + sector
      const delay = band * 23 + (sector % 2) * 9
      const chip = detach(wear, item, q, time, 2.1, bagged(), tear.mid, delay)
      if (chip) {
        if (!dry()) {
          const d = Math.hypot(q.x - x, q.y - y) || 0.01
          const v = (0.016 + 0.074 * chip.seed) * material.jet
          chip.dx = clamp(chip.u + chip.dx * 0.66 + ((q.x - x) * v) / d, -0.407, 0.407) - chip.u
          chip.dy = clamp(chip.v + chip.dy * 0.66 + ((q.y - y) * v) / d, -0.407, 0.407) - chip.v
        }
        if (!clusters.has(group)) clusters.set(group, [chip.dx, chip.dy])
        chip.cluster = clusters.get(group)
      }
    }
    // The movable pastry filling grows in proportion to its exposed area.
    const filling =
      material.kind === 'crumb'
        ? {
            ...material,
            count: Math.min(30, Math.ceil(wear.chips.length * 0.34)),
            spread: 0.144,
            radius: 0.031,
          }
        : material
    // The bulk of the filling already sits on the table. Only the last pocket vents here.
    const residual =
      dry() || material.candies
        ? filling
        : { ...filling, count: Math.min(10, filling.count), spread: 0.109 }
    tear.pool = release(tear, item, amount(), residual, null, surprise, bagged())
    if (dry()) {
      pulp.flakeOrigins(tear.pool.mass)
      if (bagged()) for (const p of tear.pool.mass) contain(p)
    }
    fizz.burst(x, y, restored, split ? dir : null)
    if (restored) {
      for (let i = 0; i < 72; i++) stepPool(tear.pool, 1 / 60)
    }
    if (!restored) {
      if (!dry() || material.core === 'soda') core.emit(x, y, 0, 0, 4, true)
    }
    gesture = kind
    lastBit = -1
    wear.opened = true
    wear.dirty = true
    grid.press(tear.mid[0], tear.mid[1], 1.66)
    if (crispy && !strike) one('crunch', 1)
    if (fruit) {
      wear.crushed = fruit.map((_, i) => i)
      if (!strike && !dry()) one('squirt', 0.68)
    }
    if (!restored) {
      fx('jam', {
        mode: material.custom ? material.mode : 0,
        core: material.core,
        brittle: true,
        dry: dry(),
        split,
        amount: amount(),
        strand: strand(),
      })
      reply(true, true)
      shake('burst')
    }
    finish({
      item,
      recipe,
      kind,
      star: reveal,
      starAt,
      trace: hits.slice(0, 20).map((p) => p.map((v) => Math.round(clamp(v) * 100))),
    })
  }
  function tick(t, dt) {
    if (hand) evolve(t, dt)
    const age = tear ? Math.max(0, (t - tear.t) * 0.001) : 0
    wear.foamTime += dt
    wear.wave *= Math.exp(-dt * 2.85)
    wear.drift *= Math.exp(-dt * 2.35)
    wear.jump *= Math.exp(-dt * 5)
    if (!material.custom && [20, 44, 54, 57, 63, 68, 70, 76, 91, 94, 95].includes(item)) {
      const pressure = clamp(Math.max(wear.total / goal(), hand?.load || 0))
      const desired = tear ? 0.46 + 0.54 * clamp((age - 0.065) * 2.35) : pressure * 0.59
      wear.swell += (desired - wear.swell) * (1 - Math.exp(-dt * 10))
      if (item === 57) {
        wear.rollY += ((tear ? 0.19 : -0.173 + 0.33 * pressure) - wear.rollY) * (1 - Math.exp(-dt * 7))
        wear.roll += wear.rollSpeed * dt
        wear.rollSpeed *= Math.exp(-dt * 2.6)
        const wall = tear ? 0.302 : 0.115
        if (Math.abs(wear.roll) > wall) {
          wear.rollSpeed *= -0.58
          wear.roll = clamp(wear.roll, -wall, wall)
          if (Math.abs(wear.rollSpeed) > 0.16) sound.detail?.('rollDrop', 0.53)
        }
      }
    }
    if (pocketFinger)
      encounter.drag(pocketFinger.x, pocketFinger.y, clamp((t - pocketFinger.start) / 670))
    const motion = core.advance(dt)
    wear.vent = core.compression
    if (!recipe && (!material.custom || material.mode === 7) && (item === 20 || item === 57))
      wear.vent = 0.08 * wear.swell + (tear ? 0.51 * clamp((age - 0.04) * 3) : 0)
    const bubbling = fizz.advance(dt, stage === 2 && !hand)
    const playing = encounter.advance(dt, hand)
    if (queued && t >= queued.at) {
      caption = queued.caption
      queued = null
    }
    if (t >= lineUntil) caption = ''
    if (tear && tear.pool.bagged !== bagged()) {
      tear.pool.bagged = bagged()
      if (bagged()) for (const p of tear.pool.mass) contain(p)
    }
    const flowing = tear && stepPool(tear.pool, dt)
    if (tear?.pool.iceContact) {
      tear.pool.iceContact = false
      if (t - wear.pulseAt > 180) {
        wear.pulseAt = t
        sound.detail?.('clink', 0.39)
      }
    }
    if (tear)
      wear.collapse =
        (1 - Math.exp(-Math.max(0, tear.pool.age - 0.042) * 7.4)) *
        (0.79 + 0.21 * clamp(wear.after * 0.08)) *
        material.height
    if (pulse && stage < 2) {
      const elapsed = t - pulse.start
      const from = pulse.next
      while (pulse.times[pulse.next] <= elapsed) pulse.next++
      // Ignore stale accents when returning from the background. These only move springs.
      if (pulse.next > from && elapsed - pulse.times[pulse.next - 1] < 100) {
        const [u, v] = reactions[item - 27]
        grid.press(u, v, item === 28 ? 0.64 : 0.398)
      }
      if (pulse.next === pulse.times.length) pulse = null
    }
    const movingPulp = pulp.tick(dt, hand?.filmOnly ? null : hand)
    settleChips(wear, t, dt)
    const moving = bagged() && cloth.step(dt, hand?.filmOnly ? null : hand, stage)
    const spring = film.step(dt)
    const impact = wear.spent[wear.spent.length - 1]
    return (
      movingPulp ||
      (wear.breach && t - wear.breach.t < 1450) ||
      wear.wave > 0.002 ||
      wear.jump > 0.005 ||
      Math.abs(wear.rollSpeed) > 0.005 ||
      playing ||
      motion ||
      bubbling ||
      !!pocketFinger ||
      t < reactUntil ||
      t < lineUntil ||
      spring ||
      flowing ||
      moving ||
      !!hand ||
      (wear.chips.length > 0 && t - wear.chips[wear.chips.length - 1].t < 670) ||
      (wear.dust.length > 0 && t - wear.dust[wear.dust.length - 1].t < 610) ||
      (wear.shards.length > 0 && t - wear.shards[wear.shards.length - 1].t < 760) ||
      !!(wear.secret && t - wear.secret.t < 2350) ||
      !!(tear && t - tear.t < 1860) ||
      !!(impact && t - impact.t < 490)
    )
  }
  return {
    item,
    recipe,
    starAt,
    fruit,
    character,
    encounter,
    settings,
    zones,
    pulp,
    adjust,
    get fizz() {
      return fizz
    },
    get core() {
      return core
    },
    prepareShell,
    restoreHoop,
    get cracked() {
      return cracked()
    },
    get reacting() {
      return inReaction()
    },
    get shadowKey() {
      const alt = alternateShadows.includes(item) && (stage === 2 || inReaction())
      return toys[item].id + (alt ? '2Shadow' : 'Shadow')
    },
    get caption() {
      return caption
    },
    get bagged() {
      return bagged()
    },
    toggleWrap() {
      bagOverride = !bagged()
    },
    surprise,
    coating,
    film,
    crispy,
    wear,
    grid,
    bits,
    deform,
    locate,
    rebind() {},
    findBit,
    hitTest,
    down,
    move: worldMove,
    up,
    single,
    cancel,
    tick,
    title: recipe ? recipeName(recipe) : toys[item].title,
    skin: artName(item, recipe),
    base: toys[item].id,
    target: goal(),
    get col() {
      return tone()
    },
    soft: softSkin(),
    material,
    get crumb() {
      return dry()
    },
    get amount() {
      return amount()
    },
    get strand() {
      return strand()
    },
    get stage() {
      return stage
    },
    get hand() {
      return hand
    },
    get tear() {
      return tear
    },
    get lastBit() {
      return lastBit
    },
    get gesture() {
      return gesture
    },
    get reveal() {
      return reveal
    },
    // Preview the remaining breaks without spending them. Only the
    // rupture lights the last bar fully. A drag/cancel drops the preview.
    get meterBars() {
      if (stage === 2) return 17
      const base = Math.min(16, Math.ceil((17 * wear.total) / goal()))
      if (!hand?.press || hand.b || hand.filmOnly || hand.after) return base
      const load = hand.load
      if (base === 16) return base + (load > 0.66 ? 0.75 : load > 0.33 ? 0.5 : load > 0 ? 0.25 : 0)
      return base + Math.ceil((16 - base) * load)
    },
    get progress() {
      return stage === 2 ? 1 : clamp(wear.total / goal(), 0, 0.99)
    },
  }
}
