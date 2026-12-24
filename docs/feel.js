import { fillingFor } from './centres.js'
import profiles from './profiles.js'
import { clamp, toys } from './catalog.js'
import { texture } from './texture.js'
export const flavors = [
  '原配',
  '纯脆',
  '橡皮泥',
  '稀泥',
  '弹弹果冻',
  '奶油泥',
  '拉丝糖',
  '汽泡冻',
  '莓奶昔',
  '雪糕',
  '厚冰沙',
  '清果汁',
]
export const shells = ['薄脆', '标准', '厚壳', '爆脆']
export const names = ['绵软', '软糯', '适中', '紧实', '硬弹']
export const fractureNames = ['粉碎', '细碎', '酥碎', '脆片', '硬块']
export const shellIndex = [0, 2, 1, 0]
export const dryMode = (i) => resolve(i, null, defaults(i), [1, 1, 1]).dry
export const defaults = (i) => ({
  flavor: 0,
  hard: profiles[i][0],
  thick: profiles[i][1],
  juice: 1,
  a: -1,
  b: -1,
  ratio: 2,
})
const limits = { flavor: 11, hard: 5, thick: 3, juice: 2, a: 16777215, b: 16777215, ratio: 4 }
export const validFeel = (f) =>
  !!f &&
  Object.keys(limits).every(
    (k) =>
      Number.isInteger(f[k]) &&
      f[k] <= limits[k] &&
      f[k] >= (k === 'a' || k === 'b' ? -1 : k === 'hard' ? 1 : 0),
  )
export const color = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255)
export const swatch = (n) => '#' + ('000000' + n.toString(16)).slice(-6)
export const keyOf = (f) =>
  Object.keys(limits)
    .map((k) => f[k])
    .join(',')
const modes = ['', 'crumb', 'fleshy', 'drink', 'curd', 'cream', 'cheese', 'foam']
const cores = ['', 'flake', 'flesh', 'nectar', 'custard', 'custard', 'stretch', 'soda']
export const jellyColors = [
  [1, 0.43, 0.56],
  [1, 0.62, 0.15],
  [0.67, 0.81, 0.19],
  [0.45, 0.88, 0.68],
  [1, 0.91, 0.77],
  [0.44, 0.84, 0.94],
  [0.69, 0.55, 0.94],
  [1, 0.195, 0.26],
  [1, 0.46, 0.09],
]
export function resolve(i, recipe, f, orig) {
  const base = texture(i, null)
  const centre = fillingFor(toys[i].id, f, recipe)
  const { mode, water, slush, bounce, solids, cohesion, type } = centre
  const dry = mode === 1
  if (f.flavor) {
    Object.assign(base, {
      kind: modes[mode],
      core: cores[mode],
      drag: [0, 13, 15, 6, 8, 11, 12, 8][mode],
      dry,
      candies: false,
      thread: mode === 6 ? 1.65 : 0,
      cover: [0, 0, 0.53, 0.86, 0.39, 0.51, 0.48, 0.24][mode],
      radius: [0, 0.031, 0.064, 0.039, 0.058, 0.051, 0.043, 0.038][mode],
      spread: [0, 0.23, 0.15, 0.29, 0.16, 0.19, 0.15, 0.22][mode],
      count: [0, 39, 16, 26, 16, 20, 19, 24][mode],
      hint: [
        '',
        '再碾一片，听听脆响',
        '把厚边推回来',
        '试试从中间划开',
        '按住一团再松开',
        '抹一条双色奶霜',
        '两指拉丝，再合起来',
        '戳破余下的小泡',
      ][mode],
    })
  } else {
    base.dry = dry
    if ([1, 26, 51, 53, 64, 80, 96].includes(i)) {
      base.core = 'custard'
      base.cover = 0.39
    }
    if (i === 53) base.kind = 'cream'
    if (i === 69) {
      base.core = 'flesh'
      base.thread = 0
    }
    if ([7, 21, 88].includes(i)) base.core = 'custard'
    if (!dry && mode === 2 && base.core === 'flake') base.core = 'flesh'
    if (dry && !['ice', 'soda', 'vent'].includes(base.core)) base.core = 'flake'
    if (recipe && !dry) base.thread = [0, 0.77, 1.55][recipe.thread]
  }
  if (!f.flavor && !dry) {
    if (!['soda', 'vent', 'pearl', 'foam'].includes(base.core)) base.core = cores[mode]
    if (['ice', 'frappe', 'shake', 'cream', 'yolk'].includes(type)) base.kind = 'cream'
    if (mode === 6 && !recipe) base.thread = type === 'mochi' ? 1.24 : 1.65
  }
  const natural = recipe ? orig : color(centre.primary)
  const auto = f.a < 0 && f.b < 0 && (!recipe || f.flavor) && centre.ratio > 0
  const a = f.a < 0 ? natural.slice() : color(f.a),
    b = f.b >= 0 ? color(f.b) : auto ? color(centre.accent) : a.slice()
  const mix = f.b >= 0 ? [0.1, 0.3, 0.5, 0.7, 0.9][f.ratio] : auto ? centre.ratio * 0.01 : 0
  const tone = a.map((v, j) => v * (1 - mix) + b[j] * mix)
  // Shell failure, internal elasticity and yield are intentionally independent.
  const soft = [0, 1.55, 1.26, 1, 0.755, 0.48][f.hard]
  // The dose sets the initial ejection. The packing radius also determines
  // how much filling remains to knead once the pressure has dissipated.
  const burst = f.thick === 3,
    volume = dry ? 1 : [0.56, 1.2, 1.76][f.juice]
  const packing = dry ? 1 : [0.987, 1.067, 1.144][f.juice]
  const shellDepth = [0.54, 1, 1.72, 0.35][f.thick]
  const thin = f.thick === 0
  const instant = burst || f.flavor === 1
  const depthGain =
    {
      ice: 0.79,
      shake: 1.27,
      frappe: 0.93,
      yolk: 1.24,
      mochi: 0.91,
      juice: 1.51,
      custard: 1.01,
      foam: 1.22,
      rice: 0.86,
      nectar: 1.41,
    }[type] ?? [0, 0.28, 1.17, 1.36, 0.83, 1.12, 0.97, 0.91][mode]
  const tapDose = 1
  const granules = Math.round(
    [0, 19, 16, 13, 10, 8][f.hard] * (dry && !f.flavor ? 1.54 - 0.58 * solids : 1),
  )
  const shatter = burst
    ? granules + 4
    : dry
      ? granules + (thin ? 3 : f.thick === 1 ? 0 : -3)
      : thin
        ? 6
        : f.thick === 1
          ? 4
          : 3
  const tail = ['', 'crackle', 'burstPulp', 'burstJuice', 'burstJelly', 'melt', 'stretchEnd', 'shush'][
    mode
  ]
  let feelHint = [
    '',
    '一按酥碎，落地还能再碾',
    '能推成团，松手留指印',
    '指间流开，松手摊平',
    '按下回弹，松手颤两下',
    '堆起软峰，慢慢塌下来',
    '双指拉长，细丝连着两端',
    '挤出小泡，再逐个戳破',
  ][mode]
  const paste = mode === 3 ? 1 - water : 0
  if (f.flavor === 3)
    feelHint = [
      '',
      '薄浆流开，很快回平',
      '果浆顺着手指流',
      '稠浆能堆起，也能抹开',
      '细冰沙，揉压会化开',
      '粗冰沙，压散还留小粒',
    ][f.hard]
  if (f.flavor >= 8)
    feelHint = ['草莓与奶昔一起翻卷', '挖出厚勺，松手留痕', '碎冰裹着咖啡奶霜', '飞溅开，落地摊薄'][
      f.flavor - 8
    ]
  if (f.flavor) base.hint = feelHint
  return Object.assign(base, centre, {
    paste,
    profile: profiles[i],
    a,
    b,
    mix,
    tone,
    soft,
    custom: !!f.flavor,
    burst,
    instant,
    shatter,
    shellDepth,
    tapDose,
    tail,
    feelHint,
    hard: f.hard,
    tearDistance:
      [0, 0.125, 0.213, 0.16, 0.203, 0.19, 0.296, 0.155][mode] *
      (0.82 + 0.06 * f.hard) *
      (burst ? 0.75 : 1),
    depth: soft * depthGain,
    hold: [1420, 1670, 1940, 1180][f.thick] + (f.hard - 3) * 55,
    resistance: [0.61, 1, 1.62, 0.37][f.thick] * (0.64 + 0.36 / soft),
    plastic: [0, 0.04, 1, 0.27, 0.054, 0.71, 0.42, 0.32][mode],
    bounce: bounce * (0.82 + 0.06 * f.hard),
    freq: [0, 33, 10, 8, 26, 13, 16, 19][mode] * (0.72 + f.hard * 0.095),
    rebound:
      mode === 3
        ? 0.006 + 0.065 * cohesion
        : mode === 5
          ? 0.028 + 0.081 * cohesion
          : mode === 4
            ? 0.078 + 0.16 * bounce
            : [0, 0.17, 0.054, 0, 0, 0, 0.125, 0.078][mode],
    stretch:
      mode === 6
        ? 3.72 + base.thread
        : mode === 5
          ? 1.61 + 1.12 * cohesion
          : mode === 3
            ? 1.23 + 0.68 * cohesion
            : [0, 1.29, 2.13, 0, 2.36, 0, 0, 1.72][mode],
    yieldRate:
      mode === 5
        ? 0.19 + 0.24 * solids
        : mode === 4
          ? 0.005 + 0.13 * (1 - bounce)
          : [0, 0.025, 0.51, 0.35, 0, 0, 0.069, 0.19][mode],
    dragLoss:
      mode === 3
        ? 0.68 + 0.21 * water - 0.04 * slush
        : mode === 5
          ? 0.81 - 0.38 * solids
          : mode === 4
            ? 0.59 + 0.35 * bounce
            : [0, 0.49, 0.49, 0, 0, 0, 0.76, 0.78][mode],
    glide: mode === 3 ? 0.72 + 0.55 * paste : [0, 0.32, 1.14, 0.7, 0.565, 0.91, 1.25, 0.79][mode],
    keys: i === 99 && !recipe && !f.flavor && f.a < 0 && f.b < 0,
    naturalColor: f.a < 0 && f.b < 0,
    volume,
    packing,
  })
}
export function makeZones(item, wear, m) {
  const [hard, shell, layers, , , , , points] = profiles[item]
  // A larger break changes the radius and impulse, not the number of taps.
  const count =
    item === 99 ? 12 : item === 65 ? 10 : clamp(layers + 2 + shell + Math.floor(hard / 2), 10, 15)
  const cells = points.map(([x, y], i) => ({
    i,
    x: x * 0.001,
    y: y * 0.001,
    depth: Math.floor(count / points.length) + (i < count % points.length ? 1 : 0),
    spent: 0,
  }))
  const keys = item === 99,
    orange = item === 65,
    ice = item === 54 || item === 60
  const at = (x, y) => {
    if (keys)
      return cells[clamp(Math.round(x / 0.211), -1, 1) + 3 * clamp(Math.round(y / 0.192), -1, 1) + 4]
    if (ice) return cells[Number(x > 0) + 2 * Number(y > 0)]
    if (orange) return cells[(Math.round((Math.atan2(y, x) * 4) / Math.PI) + 8) % 8]
    let near = cells[0],
      best = Infinity
    for (const c of cells) {
      const d = (x - c.x) ** 2 + (y - c.y) ** 2
      if (d < best) {
        near = c
        best = d
      }
    }
    return near
  }
  function position(c) {
    if (wear.body) return wear.body.follow(c)
    const k = 3 * (Math.round((c.x + 0.5) * 18) + 19 * Math.round((c.y + 0.5) * 18))
    return [c.x + wear.knots[k] * 0.76, c.y + wear.knots[k + 1] * 0.76 - wear.knots[k + 2] * 0.22]
  }
  // Section identity is for notes and fruit discoveries only. Pressure
  // accumulates across the entire toy, independently of where it was applied.
  let breaks = 0,
    charge = 0
  const left = () => count - breaks
  const full = (c) => c.spent >= c.depth
  const remaining = () => (left() ? cells.filter((c) => !full(c)) : [])
  function load(c, kind, force, dx, dy, h) {
    if (!left()) return 0
    const rub = kind === 'rub',
      pair = kind === 'pair'
    // A stretch stores tension. Spending the last break on either finger
    // before their separation is known used to suppress the seam impulse.
    if (pair) return 0
    const finish = kind === 'hold' || kind === 'rip'
    if (h && rub) {
      if ((h.broken && !h.cuts) || h.cuts >= 3) return 0
      // Sample length, not pointer events or the identity of the old patch.
      if (h.cuts && h.travel - h.lastCut < 0.128 - 1e-6) return 0
    }
    const tangent = Math.abs(dx * c.x + dy * c.y) / (Math.hypot(c.x, c.y) * Math.hypot(dx, dy) || 1)
    const grain =
      item === 45 || item === 58 || item === 79
        ? 0.61 + tangent
        : item === 50
          ? 0.56 + Math.abs(dy) * 32
          : 1
    let dose = rub ? (force * 0.54 * grain) / m.resistance : kind === 'tap' ? m.tapDose * force : 1
    if (rub)
      dose = m.burst || m.dry ? 1 : keys && m.shellDepth < 0.9 ? 0.55 : clamp(dose * 2.85, 0.27, 0.81)
    charge = Math.min(1, charge + dose)
    if (charge < 0.999) return 0
    const n = finish ? left() : 1
    breaks += n
    charge = 0
    const fresh = !full(c)
    if (finish) for (const cell of cells) cell.spent = cell.depth
    else c.spent = Math.min(c.depth, c.spent + n)
    if (h) {
      h.broken = true
      if (rub) {
        h.cuts = (h.cuts || 0) + 1
        h.lastCut = h.travel
      }
    }
    if (fresh && (keys || orange || ice) && full(c) && !wear.sections.includes(c.i))
      wear.sections.push(c.i)
    return n
  }
  return {
    cells,
    at,
    position,
    left,
    remaining,
    full,
    load,
    count,
    progress: () => breaks + charge,
    get charge() {
      return charge
    },
  }
}
