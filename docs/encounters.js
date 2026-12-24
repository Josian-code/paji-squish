import { season } from './season.js'
import { clamp, dist } from './catalog.js'

// Only completed encounters have a display name and a portrait in the album.
export const encounters = {
  ...Object.fromEntries(season.map((t) => [t.id, [t.treasure, t.id + 'Prize']])),
  hoop: ['三分球回场', 'ball'],
  puddle: ['荷花露水', 'lotus'],
  bokchoi: ['包菜藏心', 'cabbage'],
  mikan: ['整颗大吉', 'orange'],
  giggle: ['喷火辣椒', 'pepper'],
  meadow: ['奶油脚印', 'hoof'],
  hiss: ['乱跑的毛线', 'yarn'],
  mochi: ['摇铃掉糖', 'rattle'],
  orbit: ['月亮躲猫猫', 'planet'],
  sodaPop: ['蝴蝶结魔术', 'bow'],
  cocoa: ['心心相印', 'heart'],
  polar: ['竹筒藏春', 'bamboo'],
  decree: ['金玉满堂', 'ingot'],
  puff: ['面包屑旅行', 'bread'],
  tide: ['铃里藏鱼', 'bell'],
  hop: ['蹦蹦胡萝卜', 'carrot'],
  paw: ['黑掌来访', 'blackpaw'],
  toast: ['黄油卷心', 'curl'],
  ring: ['糖霜手链', 'sugar'],
  peach: ['桃核开花', 'pit'],
  egg: ['金黄流心', 'lobe'],
  avo: ['小小果园', 'nut'],
  lemon: ['柠檬气泡水', 'slice'],
  lychee: ['冰里藏珠', 'frost'],
  tomato: ['飞跑的红心', 'redheart'],
  bun: ['奶黄开花', 'bunflower'],
  pudding: ['弹跳樱桃', 'cherry'],
  grape: ['金提爆珠', 'gold'],
  berry: ['心形草莓籽', 'seed'],
  chicken: ['芝士拔河', 'crumb'],
  durian: ['藏金开瓣', 'pods'],
  ramen: ['双料秘包', 'packet'],
  melon: ['弹跳瓜籽', 'pip'],
  kiwi: ['旋转糖星', 'kiwistar'],
  ruby: ['红宝石项链', 'gem'],
  mango: ['芒果拼方', 'cube'],
  soda: ['汽水火箭', 'tab'],
  dairy: ['奶滴碰一碰', 'drop'],
  cacao: ['藏心方砖', 'choc'],
  ice: ['六角冰花', 'snow'],
  sushi: ['鱼籽孵化了', 'roe'],
  soap: ['泡中泡', 'bubble'],
  waffle: ['藏蜜蜂巢', 'comb'],
}

const tau = Math.PI * 2
const lerp = (a, b, t) => a + (b - a) * t
const edge = (x, r) => clamp(x, r - 0.37, 0.37 - r)
const slot = (x, y) => [x > 0 ? -0.258 : 0.258, y < -0.08 ? 0.247 : -0.247]
const world = (p, bagged, film) => (bagged ? film.warp(p.x, p.y) : [p.x, p.y])

export function makeEncounter(id, { film, bagged, grid, audio, vibrate, collect, item, custom }) {
  if (!encounters[id]) return null
  const parts = [],
    flecks = [],
    taps = [],
    beats = []
  const special = season[item - 43]
  let elapsed = 0,
    idle = 0,
    shown = false,
    complete = false,
    pending = 0,
    prize = null,
    stroke = null,
    signal = 0,
    lastTime = -Infinity,
    broken = false,
    lastTap = null
  let pulls = 0,
    visit = false,
    knocks = [],
    tableAt = -Infinity,
    nextKnock = 0
  const [title] = encounters[id]
  function emit(x, y, r, color, count = 10, shape = 'pearl', up = 0.23) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + elapsed * 5
      const speed = 0.18 + Math.random() * 0.36
      flecks.push({
        x,
        y,
        r: r * (0.55 + Math.random() * 0.65),
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - up,
        life: 0.32 + Math.random() * 0.33,
        age: 0,
        color,
        shape,
        a,
      })
    }
    if (flecks.length > 62) flecks.splice(0, flecks.length - 62)
  }
  function add(shape, origin, x, y, r, color, delay = 0, duration = 0.42) {
    const p = {
      shape,
      color,
      x: origin.x,
      y: origin.y,
      r,
      scale: 0.05,
      angle: 0,
      z: 0,
      age: 0,
      pressed: 0,
      hits: 0,
    }
    parts.push(p)
    fly(p, x, y, duration, delay, true)
    return p
  }
  function fly(p, x, y, duration = 0.38, delay = 0, birth = false) {
    p.flight = {
      ox: p.x,
      oy: p.y,
      x: edge(x, p.r),
      y: edge(y, p.r),
      age: -delay,
      duration,
      birth,
      start: p.angle,
    }
  }
  function otherParts() {
    return parts.filter((q) => q.shape !== 'bonus' && q.shape !== 'bonusPip')
  }
  function remove(p) {
    const i = parts.indexOf(p)
    if (i >= 0) parts.splice(i, 1)
  }
  function sparkle(p, n = 8) {
    const dry = [
      'seed',
      'cube',
      'packet',
      'crystal',
      'choc',
      'butter',
      'crumb',
      'gem',
      'sachet',
    ].includes(p.shape)
    emit(p.x, p.y, Math.min(0.014, p.r * 0.21), p.color, n, dry ? 'chip' : 'pearl')
  }
  function bloom(p, shape, r, n, color, spread, phase = 0) {
    const cx = edge(p.x, spread + r + 0.008),
      cy = edge(p.y, spread + r + 0.008)
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + phase
      const q = add(
        shape,
        p,
        cx + spread * Math.cos(a),
        cy + spread * Math.sin(a),
        r,
        Array.isArray(color) ? color[i % color.length] : color,
        i * 0.045,
        0.33,
      )
      q.angle = q.flight.start = a
      q.slot = i
    }
  }
  function echoPoint(b) {
    grid.press(b.x, b.y, -1.33)
    emit(b.x, b.y, 0.006, 'mist', 4, 'flash', 0.05)
    audio('return', 0.45)
  }
  function show(p) {
    if (shown || visit) return
    knocks.length = 0
    nextKnock = 0
    shown = true
    const alternate =
      taps.length === 4 &&
      taps.slice(1).every((v, i) => Math.abs(v.x - taps[i].x) > 0.139 && v.x * taps[i].x < 0)
    beats.length = taps.length = 0
    pending = 0
    const [u, v] = slot(p.x, p.y)
    const y = id === 'paw' || id === 'sushi' ? 0.257 : id === 'grape' ? Math.sign(v) * 0.28 : v
    const x = id === 'grape' ? Math.sign(u) * 0.284 : u
    const sign = Math.sign(x)
    const spawn = (s, c, r = 0.082, dx = 0, dy = 0, delay = 0) => add(s, p, x + dx, y + dy, r, c, delay)
    const c = { x: x * 0.79, y: y * 0.83 }
    if (special) {
      const piece = spawn(special.part, special.tint, 0.087)
      if (id === 'crab') piece.angle = 0.49
      if (id === 'boba' || id === 'palmier' || id === 'honeycomb') piece.bob = true
    } else
      switch (id) {
        case 'hoop':
          spawn('ball', 'orange', 0.081)
          break
        case 'puddle':
          spawn('lotus', 'pink', 0.097)
          break
        case 'bokchoi':
          spawn('cabbage', 'leaf', 0.093)
          break
        case 'mikan':
          spawn('orange', 'orange', 0.084)
          break
        case 'giggle':
          spawn('pepper', 'red', 0.087)
          break
        case 'meadow':
          spawn('hoof', 'cocoa', 0.084)
          break
        case 'hiss': {
          const q = spawn('yarn', 'pink', 0.087)
          q.root = { x: x * 0.38, y: y * 0.31 }
          break
        }
        case 'mochi':
          spawn('rattle', 'blue', 0.094)
          break
        case 'orbit':
          spawn('planet', 'blue', 0.098)
          break
        case 'sodaPop':
          spawn('bow', 'pink', 0.102)
          break
        case 'cocoa':
          spawn('love', 'red', 0.064)
          spawn('love', 'red', 0.064, -sign * 0.166, 0.011, 0.15)
          break
        case 'polar':
          spawn('bamboo', 'lime', 0.097)
          break
        case 'decree':
          spawn('ingot', 'gold', 0.095)
          break
        case 'puff':
          spawn('bread', 'butter', 0.085)
          break
        case 'tide':
          spawn('bell', 'honey', 0.081)
          break
        case 'hop':
          spawn('carrot', 'orange', 0.088)
          break
        case 'paw': {
          const paw = spawn('paw', 'black', 0.104)
          paw.x = 0.49 * sign
          paw.y = y - 0.048
          fly(paw, x, y, 0.5, 0, true)
          paw.pads = 0
          break
        }
        case 'toast':
          spawn('curl', 'butter', 0.091)
          break
        case 'ring':
          bloom(c, 'sugar', 0.042, 6, ['pink', 'honey', 'lime', 'blue', 'red', 'milk'], 0.105)
          break
        case 'peach':
          spawn('pit', 'brown', 0.073)
          break
        case 'egg':
          bloom(c, 'yolk', 0.056, 2, 'honey', 0.084)
          break
        case 'avo':
          spawn('nut', 'chestnut')
          break
        case 'lemon':
          spawn('slice', 'lemon', 0.092)
          break
        case 'lychee':
          spawn('frost', 'ice', 0.089)
          break
        case 'tomato':
          spawn('runner', 'red', 0.074)
          break
        case 'bun':
          spawn('bud', 'butter', 0.092)
          break
        case 'pudding':
          spawn('cherry', 'ruby', 0.08)
          break
        case 'grape':
          spawn('gold', 'gold', 0.082)
          break
        case 'berry':
          bloom(c, 'seed', 0.046, 3, 'butter', 0.092, -1.57)
          break
        case 'chicken': {
          const nugget = spawn('crumb', 'crust', 0.072)
          nugget.root = { x: x * 0.44, y: y * 0.42 }
          break
        }
        case 'durian':
          spawn('husk', 'olive', 0.096)
          break
        case 'ramen': {
          const dir = y < 0 ? 1 : -1
          spawn('packet', 'red', 0.088, -0.015 * sign, -0.018 * dir).angle = -0.23
          spawn('sachet', 'leaf', 0.081, -0.011 * sign, 0.145 * dir, 0.11).angle = 0.19
          break
        }
        case 'melon':
          bloom(c, 'pip', 0.049, 3, 'black', 0.096, 0.62)
          break
        case 'kiwi':
          spawn('spinner', 'lime', 0.092)
          break
        case 'ruby':
          for (let j = 0; j < 4; j++)
            spawn('gem', 'ruby', 0.043, -sign * 0.087 * j, 0.03 * Math.sin(j * 1.3), j * 0.065)
          break
        case 'mango':
          for (let j = 0; j < 4; j++)
            spawn('cube', 'mango', 0.05, -sign * 0.119 * (j % 2), Math.floor(j / 2) * 0.119, j * 0.05)
          break
        case 'soda':
          spawn('tab', 'silver', 0.084)
          break
        case 'dairy':
          spawn('drop', 'milk', 0.06)
          spawn('drop', 'milk', 0.053, -sign * 0.158, 0.039, 0.12)
          break
        case 'cacao':
          spawn('choc', 'cocoa', 0.093)
          break
        case 'ice':
          spawn('snow', 'ice', 0.103)
          break
        case 'sushi':
          spawn('roe', 'orange', 0.075)
          break
        case 'soap':
          spawn('bubble', 'foam', 0.109)
          break
        case 'waffle':
          spawn('comb', 'honey', 0.094)
          break
      }
    // Alternating left and right teases a second, tiny membrane out of the other side.
    if (alternate) add('bonus', p, -x, -y, 0.059, 'foam', 0.13, 0.53)
    for (const q of parts) {
      q.flight.start = q.angle
      if (id !== 'paw') {
        q.flight.ox = p.x
        q.flight.oy = p.y
      }
    }
    signal++
  }
  function replace(p, shape, color, r = p.r, dy = 0) {
    remove(p)
    return add(shape, p, p.x, p.y + dy, r, color, 0, 0.28)
  }
  function pop(p) {
    remove(p)
    sparkle(p)
  }
  function ripple(p) {
    for (const q of otherParts()) {
      q.burstIn = 0.047 + dist(p.x, p.y, q.x, q.y) * 1.16
    }
  }
  function record() {
    if (complete || !shown) return
    complete = true
    if (!custom) collect?.(item)
    signal++
  }
  function deliver() {
    if (parts.length) {
      if (!otherParts().length) record()
      return
    }
    if (visit) visit = false
    else record()
    signal++
  }
  function activate(p, dx = 0, dy = 0, pad = -1) {
    if (!parts.includes(p) || p.burstIn || p.retreat) return
    const s = p.shape,
      side = p.x < 0 ? 1 : -1
    p.hits++
    p.pressed = 0
    const flick = (u, v, d = 0.39) => fly(p, u, v, d)
    const scatter = (shape, r, count, color, radius = 0.109) => {
      pop(p)
      bloom(p, shape, r, count, color, radius, -1.57)
    }
    const chase = () => flick(side * 0.255, p.y > 0 ? -0.206 : 0.223, 0.5)
    const grow = (shape, col, r) => {
      sparkle(p)
      return replace(p, shape, col, r)
    }
    let cue = 'open'
    switch (s) {
      case 'bonus':
        scatter('bonusPip', 0.037, 3, 'blue', 0.077)
        cue = 'fizz'
        break
      case 'bonusPip':
        pop(p)
        cue = 'pop'
        break
      case 'ball':
        if (p.hits < 3) {
          flick(-p.x, p.hits === 1 ? 0.22 : -0.23, 0.56)
          cue = 'pad'
        } else scatter('sugarStar', 0.042, 3, 'gold', 0.098)
        break
      case 'lotus':
        scatter('bubble', 0.047, 5, 'blue')
        break
      case 'cabbage':
        if (p.hits < 3) {
          p.r *= 0.83
          p.angle += 1.8
          sparkle(p)
          p.jolt = 0.3
        } else grow('sprout', 'lime', 0.065)
        break
      case 'orange':
        scatter('section', 0.049, 5, 'orange', 0.108)
        break
      case 'pepper':
        scatter('ember', 0.045, 4, ['orange', 'red'])
        break
      case 'hoof':
        scatter('drop', 0.054, 2, 'milk', 0.091)
        break
      case 'yarn':
        if (Math.hypot(dx, dy) > 0.08 || p.hits > 1)
          grow('paw', Math.random() < 0.08 ? 'black' : 'fur', 0.106)
        else flick(-p.x, p.y)
        break
      case 'rattle':
        if (p.hits === 1 && Math.hypot(dx, dy) < 0.04) p.jolt = 0.37
        else scatter('sugar', 0.039, 6, ['blue', 'milk', 'pink'], 0.112)
        break
      case 'planet':
        p.spin = 0.62
        break
      case 'moon':
        if (p.hits === 1) chase()
        else pop(p)
        break
      case 'bow':
        scatter('heart', 0.054, 2, 'pink', 0.086)
        break
      case 'love': {
        const q = otherParts().find((o) => o !== p)
        pop(p)
        if (q) {
          pop(q)
          add('sugarStar', p, (p.x + q.x) / 2, (p.y + q.y) / 2, 0.097, 'gold')
        }
        cue = 'merge'
        break
      }
      case 'bamboo':
        scatter('sprout', 0.064, 2, 'lime', 0.087)
        break
      case 'ingot':
        scatter('pearl', 0.043, 5, 'gold')
        break
      case 'bread':
        scatter('crumbs', 0.049, 3, 'crust', 0.093)
        break
      case 'bell':
        if (p.hits === 1) {
          p.jolt = 0.37
          p.angle += 0.38
        } else grow('fish', 'orange', 0.08)
        break
      case 'carrot':
        if (p.hits < 3) chase()
        else grow('sprout', 'leaf', 0.082)
        break
      case 'paw': {
        const finger = pad < 0 ? [0, 1, 2, 3].find((i) => !(p.pads & (1 << i))) : pad
        p.pads |= 1 << finger
        p.jolt = 0.24
        if (p.pads === 15) p.retreat = 0.45
        cue = 'pad'
        break
      }
      case 'curl':
        scatter('pearl', 0.046, 3, 'honey', 0.088)
        break
      case 'sugar':
      case 'shard':
      case 'fizz':
        ripple(p)
        pop(p)
        break
      case 'pit':
        grow('flower', 'pink', 0.098)
        break
      case 'flower':
        scatter('petal', 0.038, 5, 'pink')
        break
      case 'egg': {
        const n = Math.random() < 0.11 ? 3 : 2
        scatter('yolk', 0.054, n, 'honey', 0.083)
        break
      }
      case 'yolk':
        if (otherParts().length === 1) grow('sugarStar', 'gold', 0.065)
        else pop(p)
        break
      case 'nut':
        grow('tree', 'leaf', 0.101)
        break
      case 'tree':
        scatter('sprout', 0.054, 2, 'lime', 0.086)
        break
      case 'slice':
        scatter('bubble', 0.044, 4, 'lemon', 0.105)
        cue = 'fizz'
        break
      case 'frost':
        scatter('crystal', 0.038, 4, 'ice', 0.115)
        add('pearlSkin', p, edge(p.x, 0.16), edge(p.y, 0.16), 0.062, 'milk')
        break
      case 'pearlSkin':
        grow('kernel', 'chestnut', 0.045)
        break
      case 'runner':
        if (p.hits < 3) {
          sparkle(p)
          chase()
        } else scatter('seed', 0.041, 3, 'butter')
        break
      case 'bud':
        emit(p.x, p.y, 0.028, 'mist', 10, 'steam', 0.36)
        scatter('pearl', 0.045, 4, ['honey', 'butter', 'pink', 'milk'], 0.097)
        cue = 'open'
        break
      case 'cherry':
        if (p.hits === 1) flick(p.x * 0.55, -p.y * 0.92, 0.59)
        else scatter('twin', 0.052, 2, 'ruby', 0.084)
        break
      case 'gold':
        scatter('pearl', 0.045, 4, ['gold', 'honey', 'gold', 'lemon'], 0.099)
        break
      case 'seed':
        if (id === 'berry' && otherParts().length === 1) grow('heart', 'red', 0.079)
        else pop(p)
        break
      case 'crumb':
        if (p.root && Math.hypot(dx, dy) < 0.089 && p.hits === 1) {
          flick(p.x, -p.y)
        } else {
          p.root = null
          scatter('cheese', 0.047, 3, 'butter')
        }
        break
      case 'husk':
        scatter('lobe', 0.057, 3, 'butter', 0.095)
        break
      case 'packet':
        scatter('oil', 0.044, 3, 'orange', 0.076)
        cue = 'oil'
        break
      case 'sachet':
        pop(p)
        emit(p.x, p.y, 0.012, 'crust', 24, 'chip')
        emit(p.x, p.y, 0.009, 'leaf', 13, 'chip')
        cue = 'powder'
        break
      case 'pip':
        if (p.hits === 1) {
          flick(-p.x * 0.9, -p.y * 0.86, 0.51)
        } else if (otherParts().length === 1) grow('shoot', 'leaf', 0.075)
        else pop(p)
        break
      case 'spinner':
        p.spin = 0.58
        break
      case 'gem':
        if (!p.free) {
          for (const q of otherParts()) {
            q.free = true
            flickGem(q)
          }
        } else pop(p)
        break
      case 'cube':
      case 'drop':
      case 'bubble':
        if (s === 'bubble' && id === 'soap' && p.r > 0.09) scatter('bubble', 0.046, 4, 'foam', 0.098)
        else if (s === 'cube' || s === 'drop' || (s === 'bubble' && id === 'soap')) {
          const other = otherParts()
            .filter((q) => q !== p)
            .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0]
          if (other) {
            pop(p)
            const form =
              otherParts().length > 1
                ? 'cube'
                : s === 'cube'
                  ? 'block'
                  : s === 'drop'
                    ? 'milkfoam'
                    : 'rainbow'
            const large = replace(other, form, other.color, otherParts().length > 1 ? 0.062 : 0.095)
            if (s === 'bubble' && otherParts().length > 1) large.shape = 'bubble'
            large.x = p.x
            large.y = p.y
            fly(large, other.x, other.y, 0.26, 0, true)
            cue = 'merge'
          } else pop(p)
        } else pop(p)
        break
      case 'tab':
        pop(p)
        for (let j = 0; j < 5; j++) {
          const q = add(
            'fizz',
            p,
            p.x + side * 0.085 * (j % 2),
            p.y + (p.y < 0 ? 1 : -1) * 0.09 * j,
            0.046,
            'pink',
            j * 0.058,
            0.5,
          )
          q.bob = true
        }
        cue = 'fizz'
        break
      case 'choc':
        scatter('square', 0.056, 4, ['cocoa', 'cocoa', 'milk', 'cocoa'], 0.091)
        break
      case 'snow':
        scatter('shard', 0.039, 6, 'ice', 0.119)
        break
      case 'roe':
        grow('fish', 'orange', 0.072)
        break
      case 'fish':
        if (p.hits === 1) {
          chase()
          p.angle = side > 0 ? 0 : Math.PI
        } else scatter('fizz', 0.037, 3, 'foam', 0.093)
        break
      case 'comb':
        scatter('nectar', 0.049, 3, 'honey', 0.094)
        break
      case 'sugarStar':
      case 'cheese':
      case 'heart':
      case 'shoot':
        if (special && s === special.part) {
          if (id === 'boba') scatter('drop', 0.054, 2, 'milk', 0.095)
          else if (id === 'macaron') scatter('love', 0.055, 2, 'pink', 0.101)
          else if (id === 'croissant') scatter('crumbs', 0.046, 3, 'butter')
          else scatter('nectar', 0.047, 5, 'honey')
        } else pop(p)
        break
      default:
        pop(p)
        cue = 'pop'
    }
    function flickGem(q) {
      const j = parts.indexOf(q)
      fly(
        q,
        (j - 1.5) * 0.141,
        p.y > 0 ? -0.25 + 0.045 * Math.sin(j * 2) : 0.25 - 0.045 * Math.sin(j * 2),
      )
    }
    grid.press(p.x, p.y, 0.31)
    vibrate('pearl')
    audio(cue, 0.8)
    signal++
    deliver()
  }
  function tap(x, y, now) {
    knocks.length = 0
    nextKnock = 0
    if (parts.length || shown || visit) return
    if (now - lastTime > 560) taps.length = 0
    lastTime = now
    lastTap = { x, y, now }
    taps.push(lastTap)
    idle = 0
    beats.length = 0
    pending = 0
    if (broken && taps.length === 3) show(lastTap)
    else if (!broken && taps.length === 4) show(lastTap)
    else if (!broken && taps.length === 3) pending = 1
  }
  // Empty table taps are acknowledged on lift, never on a drag or a bag weld.
  function knock(x, y, now) {
    if (bagged() || parts.length || beats.length || pending || nextKnock) return
    if (now - tableAt > 610) knocks.length = 0
    tableAt = now
    taps.length = 0
    const side = x > 0 ? 'rightwood' : 'leftwood'
    audio(side, 0.52)
    knocks.push({ x, y, side, now })
    if (knocks.length === 3) nextKnock = elapsed + 0.42
  }
  function answerTable() {
    const k = knocks.shift()
    audio(k.side, 0.34)
    if (knocks.length) {
      nextKnock = elapsed + clamp((knocks[0].now - k.now) / 1000, 0.13, 0.32)
      return
    }
    nextKnock = 0
    visit = true
    const x = k.x < 0 ? -0.265 : 0.265,
      y = id === 'paw' || k.y > 0 ? 0.256 : -0.256
    const p = add(
      'paw',
      { x: Math.sign(x) * 0.489, y },
      x,
      y,
      0.101,
      Math.random() < 0.08 ? 'black' : 'fur',
      0.05,
      0.52,
    )
    p.pads = 0
    p.guest = true
    signal++
  }
  function advance(dt, hand) {
    elapsed += dt
    idle += dt
    if (nextKnock && elapsed >= nextKnock && !hand) answerTable()
    if (!hand && pending && idle >= 0.45) {
      pending = 0
      let at = elapsed
      for (let i = 0; i < 3; i++) {
        if (i) at += clamp((taps[i].now - taps[i - 1].now) * 0.001, 0.126, 0.32)
        beats.push({ ...taps[i], at })
      }
      beats.push({ at: at + 0.14, show: true })
    }
    if (!hand && beats.length && beats[0].at <= elapsed) {
      const b = beats.shift()
      if (b.show) show(lastTap)
      else echoPoint(b)
    }
    for (const p of parts.slice()) {
      p.age += dt
      p.z = 0
      if (p.guest && p.age > 5 && !p.retreat && p !== prize) p.retreat = 0.46
      if (p.jolt > 0) p.jolt = Math.max(0, p.jolt - dt)
      if (p.burstIn && (p.burstIn -= dt) <= 0) {
        pop(p)
        audio('pop', 0.47)
        deliver()
        continue
      }
      if (p.retreat && (p.retreat -= dt) <= 0) {
        pop(p)
        deliver()
        continue
      }
      if (p.spin && (p.spin -= dt) <= 0) {
        pop(p)
        if (p.shape === 'planet') add('moon', p, -p.x, p.y, 0.067, 'milk')
        else bloom(p, 'wedge', 0.044, 4, 'lime', 0.101)
        audio('pop', 0.56)
        continue
      }
      if (p === prize) continue
      if (!p.flight && p.bob && p.age < 2.1) {
        p.y = Math.max(-0.302, p.y - 0.044 * dt)
        p.x += Math.cos(11 * p.age) * dt * 0.05
      }
      if (p.flight) {
        const f = p.flight
        const q = clamp((f.age += dt) / f.duration)
        const s = q * (2 - q)
        const jump = Math.sin(Math.PI * q)
        p.z = jump * 0.065
        p.x = lerp(f.ox, f.x, s)
        p.y = Math.max(p.r - 0.383, lerp(f.oy, f.y, s) - p.z)
        p.angle = f.start + jump * (p.x > f.ox ? 1 : -1) * 0.42
        p.scale = f.birth ? clamp(q * 3.4) * (1 + 0.13 * jump) : 1
        if (q >= 1) p.flight = null
      }
    }
    for (let i = flecks.length - 1; i >= 0; i--) {
      const f = flecks[i]
      if ((f.age += dt) > f.life) {
        flecks.splice(i, 1)
        continue
      }
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.vy += dt * (f.shape === 'steam' ? 0 : 1.13)
      if (Math.abs(f.x) > 0.36) {
        f.x = Math.sign(f.x) * 0.36
        f.vx *= -0.61
      }
      if (Math.abs(f.y) > 0.36) {
        f.y = Math.sign(f.y) * 0.36
        f.vy *= -0.54
      }
    }
    return !!(
      pending ||
      nextKnock ||
      visit ||
      beats.length ||
      flecks.length ||
      parts.some((p) => p.flight || p.retreat || p.spin || p.burstIn || p.jolt || p.age < 2.1)
    )
  }
  function find(x, y) {
    let nearest = null,
      best = 1
    for (const p of parts) {
      if (p.spin || p.retreat || p.burstIn || p.scale < 0.52 || p.flight?.age < 0.13) continue
      const [u, v] = world(p, bagged(), film)
      const d = dist(x, y, u, v) / Math.max(0.058, p.r * 1.08)
      if (d < best) {
        best = d
        nearest = p
      }
    }
    return nearest
  }
  function take(p, x, y) {
    if (!p) return
    prize = p
    p.flight = null
    p.scale = 1
    p.pressed = 0.4
    stroke = { x, y, ox: p.x, oy: p.y, prevX: x, prevY: y }
  }
  function drag(x, y, load) {
    if (!prize) return
    const p = prize
    p.pressed = 0.4 + load * 0.6
    if (p.shape === 'paw') return
    p.x = edge(stroke.ox + x - stroke.x, p.r)
    p.y = edge(stroke.oy + y - stroke.y, p.r)
    if (
      ['nectar', 'oil', 'curl', 'cheese'].includes(p.shape) &&
      dist(x, y, stroke.prevX, stroke.prevY) > 0.017
    ) {
      flecks.push({
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        r: p.r * 0.43,
        age: 0,
        life: 0.88,
        shape: 'trail',
        color: p.color,
        a: 0,
      })
      if (flecks.length > 62) flecks.shift()
      stroke.prevX = x
      stroke.prevY = y
    }
  }
  function release(cancel = false) {
    if (!prize) return
    const p = prize,
      s = stroke
    prize = stroke = null
    p.pressed = 0
    if (cancel) {
      p.x = s.ox
      p.y = s.oy
    } else
      activate(
        p,
        p.x - s.ox,
        p.y - s.oy,
        p.shape === 'paw' && s.y < p.y - 0.014 ? clamp(Math.floor((s.x - p.x) / 0.048 + 2), 0, 3) : -1,
      )
  }
  function gesture(h) {
    if (shown || broken || visit || h.filmOnly || h.after) return
    const { x, y } = h.a
    if (h.b) {
      if (h.peak > 0.36 && !h.pinch && ++pulls >= 2) show({ x, y })
    } else if (h.press && h.load >= 0.73 && h.bit < 0) {
      show({ x, y })
      if (parts.length && !['soap', 'paw', 'ring'].includes(id))
        add(
          'bonus',
          { x, y },
          x > 0 ? 0.23 : -0.23,
          y < -0.08 ? -0.232 : 0.232,
          0.074,
          'foam',
          0.16,
          0.57,
        )
    }
  }
  function quiet() {
    pulls = pending = nextKnock = 0
    if (visit) {
      visit = false
      parts.length = 0
      signal++
    }
    knocks.length = 0
    taps.length = beats.length = 0
    release(true)
  }
  return {
    parts,
    flecks,
    advance,
    tap,
    knock,
    gesture,
    find,
    take,
    drag,
    release,
    quiet,
    get held() {
      return prize
    },
    get signal() {
      return signal
    },
    get title() {
      return complete ? title : ''
    },
    burst() {
      broken = true
      quiet()
      for (const p of parts) if (p.root) p.root = null
    },
    rub(x, y, n) {
      if (
        !broken &&
        !shown &&
        n === 14 &&
        ['soap', 'soda', 'waffle', 'toast', 'dairy', 'chicken'].includes(id)
      )
        show({ x, y })
    },
  }
}
