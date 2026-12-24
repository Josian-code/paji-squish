import prior100 from './prior100.js'
import seasonSpans from './seasonSpans.js'
import { season, arrivals } from './season.js'
import { characters, castIds } from './characters.js'
import castSpans from './castSpans.js'
import prior070 from './spans070.js'
import prior06 from './spans06.js'
import prior05 from './spans05.js'
import previous from './spans04.js'
import sculpted from './sculptSpans.js'
import outlines from './hitMap.js'
import market from './marketSpans.js'
import moreSpans from './extraSpans.js'

export const toys = [
  { id: 'paw', title: '莓心猫爪', kind: '脆糖壳', taps: 16, color: 0 },
  { id: 'toast', title: '黄油吐司', kind: '慢回弹', taps: 15, color: 2 },
  { id: 'ring', title: '海盐甜圈', kind: '脆糖霜', taps: 14, color: 4 },
  { id: 'peach', title: '流心蜜桃', kind: '软糖芯', taps: 14, color: 0 },
  { id: 'egg', title: '流沙咸蛋', kind: '流沙夹心', taps: 14, color: 3 },
  {
    id: 'avo',
    title: '糯心牛油果',
    kind: '软糯果肉',
    taps: 15,
    color: 3,
    soft: true,
    jam: [0.54, 0.77, 0.2],
  },
  {
    id: 'lemon',
    title: '爆汁柠檬',
    kind: '弹脆果皮',
    taps: 14,
    color: 2,
    jam: [1, 0.71, 0.06],
  },
  {
    id: 'lychee',
    title: '冰酿荔枝',
    kind: '冰晶果壳',
    taps: 16,
    color: 0,
    jam: [0.97, 0.47, 0.54],
    fruit: [
      [-0.184, -0.071, 0.177],
      [0.175, -0.111, 0.174],
      [0.019, 0.171, 0.178],
    ],
  },
  {
    id: 'tomato',
    title: '沙瓤番茄',
    kind: '薄皮多汁',
    taps: 13,
    color: 0,
    jam: [0.88, 0.08, 0.15],
  },
  {
    id: 'bun',
    title: '流沙奶黄包',
    kind: '绵软面皮',
    taps: 15,
    color: 2,
    soft: true,
    jam: [1, 0.5, 0.03],
  },
  {
    id: 'pudding',
    title: '焦糖布丁',
    kind: '颤颤冻',
    taps: 13,
    color: 2,
    soft: true,
    jam: [0.69, 0.22, 0.06],
  },
  {
    id: 'grape',
    title: '脆啵青提',
    kind: '爆汁果冻',
    taps: 15,
    color: 3,
    jam: [0.57, 0.78, 0.17],
    fruit: [
      [-0.199, -0.157, 0.108],
      [0.182, -0.188, 0.108],
      [0.007, -0.165, 0.111],
      [-0.259, 0.009, 0.086],
      [0.259, -0.016, 0.088],
      [-0.085, 0.018, 0.105],
      [0.1, 0.003, 0.11],
      [-0.158, 0.173, 0.091],
      [0.148, 0.146, 0.093],
      [0.004, 0.157, 0.095],
      [0.024, 0.295, 0.075],
    ],
  },
  {
    id: 'berry',
    title: '糖壳草莓',
    kind: '冰糖脆壳',
    taps: 14,
    color: 0,
    jam: [0.9, 0.015, 0.18],
  },
  {
    id: 'chicken',
    title: '芝士炸鸡腿',
    kind: '金黄酥壳',
    taps: 16,
    color: 2,
    jam: [1, 0.7, 0.09],
  },
  {
    id: 'durian',
    title: '金枕榴莲',
    kind: '厚刺硬壳',
    taps: 17,
    color: 2,
    jam: [1, 0.73, 0.16],
  },
  {
    id: 'ramen',
    title: '溏心方便面',
    kind: '酥脆面饼',
    taps: 16,
    color: 2,
    jam: [1, 0.49, 0.03],
  },
  {
    id: 'melon',
    title: '冰镇西瓜',
    kind: '冰沙薄皮',
    taps: 14,
    color: 3,
    jam: [0.98, 0.12, 0.22],
  },
  {
    id: 'kiwi',
    title: '绿心猕猴桃',
    kind: '果冻籽',
    taps: 14,
    color: 3,
    jam: [0.58, 0.78, 0.1],
    soft: true,
  },
  {
    id: 'ruby',
    title: '爆籽石榴',
    kind: '玻璃果壳',
    taps: 16,
    color: 0,
    jam: [0.86, 0.04, 0.19],
  },
  {
    id: 'mango',
    title: '蜂蜜芒果',
    kind: '软糯果肉',
    taps: 15,
    color: 2,
    jam: [1, 0.65, 0.03],
    soft: true,
  },
  {
    id: 'soda',
    title: '白桃汽水',
    kind: '气泡夹心',
    taps: 14,
    color: 1,
    jam: [1, 0.53, 0.51],
  },
  {
    id: 'dairy',
    title: '牧场鲜奶',
    kind: '奶油夹层',
    taps: 15,
    color: 4,
    jam: [1, 0.91, 0.72],
    soft: true,
  },
  {
    id: 'cacao',
    title: '海盐巧克力',
    kind: '方格脆壳',
    taps: 17,
    color: 2,
    jam: [0.4, 0.13, 0.05],
  },
  {
    id: 'ice',
    title: '覆莓脆冰',
    kind: '冰晶薄壳',
    taps: 14,
    color: 1,
    jam: [0.93, 0.11, 0.35],
  },
  {
    id: 'sushi',
    title: '鱼籽寿司',
    kind: '鱼籽爆珠',
    taps: 16,
    color: 3,
    jam: [0.98, 0.46, 0.05],
  },
  {
    id: 'soap',
    title: '桂花香皂',
    kind: '细腻泡沫',
    taps: 16,
    color: 2,
    jam: [1, 0.84, 0.45],
    soft: true,
  },
  {
    id: 'waffle',
    title: '枫糖华夫',
    kind: '焦脆格纹',
    taps: 15,
    color: 2,
    jam: [0.85, 0.44, 0.05],
  },
  ...characters,
  ...season,
]
// The original egg keeps its archive ID even as we add new shapes.
export const firstItem = 99
export const regular = [
  firstItem,
  27,
  11,
  7,
  13,
  14,
  5,
  6,
  8,
  9,
  10,
  12,
  0,
  1,
  2,
  3,
  15,
  16,
  17,
  18,
  19,
  20,
  21,
  22,
  23,
  24,
  25,
  26,
  ...castIds.filter((id) => id !== 27),
  ...arrivals.filter((id) => id !== firstItem),
]
export const shelves = [
  ['精选', [20, 45, 46, 52, 44, 18, 54, 57, 58, 60, 62, 67]],
  ['鲜果', [85, 86, 87, 88, 11, 7, 65, 16, 17, 18, 19, 14, 5, 6, 8, 12, 3, 43]],
  ['小吃', [77, 78, 79, 80, 81, 82, 83, 84, 15, 13, 24, 66, 67, 9, 10, 26, 1, 2, 22, 23, 4]],
  ['冰饮', [95, 94, 98, 91, 20, 21, 23, 44, 46, 54, 57, 60, 68]],
  ['珍藏', []],
  ['表情馆', castIds],
  ['捏过的', []],
  ['我做的', []],
  [
    '新品',
    [
      99,
      69,
      95,
      70,
      71,
      72,
      77,
      78,
      94,
      ...arrivals.slice(30, 34),
      ...arrivals.slice(36, 51),
      ...arrivals.slice(53, 56),
      ...arrivals.slice(14, 26),
      ...arrivals.slice(0, 14),
    ],
  ],
  ['烘焙', [45, 47, 50, 51, 55, 58, 64, 1, 2, 26]],
  ['茶点', [96, 97, 99, 52, 46, 59, 61, 62, 9, 10, 51, 55, 56]],
  ['脆巧', [50, 22, 12, 2, 23, 26, 47, 56, 0]],
  ['萌趣', [69, 70, 71, 72, 73, 74, 75, 76, 89, 90, 91, 92, 93, 48, 53, 54, 63, 68, 20, 24, 25, 44]],
]
// Reward, anchor, tolerance, visual and gesture. Item IDs remain stable across saves.
export const secrets = [
  ['四瓣梅花印', 0, 0.089, 0.1, 'paw', 'pearls'],
  ['蜂蜜漩涡', -0.036, -0.031, 0.102, 'swirl', 'smear'],
  ['彩糖雨', 0, -0.232, 0.11, 'rain', 'circle'],
  ['桃花心', 0, 0.046, 0.1, 'petals', 'stretch'],
  ['双黄蛋', 0, 0.043, 0.103, 'double', 'knock'],
  ['果核发芽', 0.002, 0.082, 0.123, 'sprout', 'hold'],
  ['柠檬汽泡', 0, 0, 0.115, 'lemon', 'pinch'],
  ['冰酪白心', 0.018, 0.171, 0.123, 'frost', 'surprise'],
  ['番茄籽瀑布', 0, -0.171, 0.094, 'seeds', 'tap'],
  ['金丝奶黄', 0, -0.017, 0.1, 'silk', 'twist'],
  ['樱桃分身', 0.065, -0.254, 0.077, 'cherry', 'tap'],
  ['红心青提', 0, 0.01, 0.116, 'ruby', 'surprise'],
  ['草莓糖晶', 0, 0.233, 0.09, 'crystal', 'knock'],
  ['芝士瀑布', -0.024, -0.02, 0.111, 'cheese', 'stretch'],
  ['第三瓣果肉', 0.004, 0.033, 0.108, 'lobe', 'hold'],
  ['流心蛋黄', 0.079, -0.065, 0.071, 'yolk', 'tap'],
  ['黑籽滑梯', 0, 0.084, 0.093, 'pips', 'down'],
  ['冰花白芯', 0.004, 0.012, 0.107, 'flake', 'smear'],
  ['红宝石串', -0.046, 0.017, 0.183, 'jewels', 'seeds'],
  ['蜂蜜方糖', 0, 0, 0.078, 'honey', 'tiles'],
  ['桃气喷泉', -0.012, -0.327, 0.065, 'soda', 'tap'],
  ['奶盖翻涌', 0, 0.016, 0.134, 'milk', 'down'],
  ['白巧夹层', 0, -0.084, 0.08, 'white', 'tiles'],
  ['再来一支', 0, 0.322, 0.074, 'stick', 'tap'],
  ['黄金鱼籽', 0, 0, 0.04, 'gold', 'pearls'],
  ['泡泡花', 0, 0, 0.115, 'foam', 'rub'],
  ['爱心黄油', 0.014, -0.024, 0.083, 'heart', 'tap'],
  ...characters.map((t) => t.secret),
  ...season.map((t) => t.secret),
]
export function albumOrder(data, editing = false) {
  return [...new Set([...shelves[0][1], ...regular, ...(!editing && eggReady(data) ? [4] : [])])]
}
export const eggReady = (d) => d.egg > 0 || Object.keys(d.got).length >= 4
export const options = {
  shape: [
    '猫爪',
    '吐司',
    '甜圈',
    '蜜桃',
    '咸蛋',
    '牛油果',
    '柠檬',
    '荔枝',
    '番茄',
    '奶黄包',
    '布丁',
    '青提',
    '草莓',
    '鸡腿',
    '榴莲',
    '方便面',
    '西瓜',
    '猕猴桃',
    '石榴',
    '芒果',
    '汽水',
    '鲜奶',
    '巧克力',
    '脆冰',
    '寿司',
    '香皂',
    '华夫',
    ...characters.map((t) => t.title),
    ...season.map((t) => t.title),
  ],
  tint: ['莓果', '葡萄', '奶霜', '青提'],
  shell: ['薄脆', '厚壳', '慢弹'],
  rule: ['慢慢点', '揉开', '拉爆', '捏爆'],
  juice: ['少浆', '标准', '满浆'],
  thread: ['短丝', '黏糯', '长丝'],
  wrap: ['裸捏', '瓷盘', '封袋'],
  star: ['左一', '左二', '右二', '右一'],
  bit: ['爆珠', '星糖', '脆片', '奶花', '树莓', '蓝莓', '巧克力', '薄荷', '柠檬'],
}
export const freshRecipe = () => ({
  shape: 0,
  tint: 1,
  shell: 0,
  rule: 0,
  juice: 1,
  thread: 1,
  wrap: 0,
  star: 2,
  bits: [],
})
export const recipeName = (r) =>
  (r.bits.length ? options.bit[r.bits[0][2]] : '手作') + options.shape[r.shape]
export const artName = (i) => toys[i].id
export const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x))
export const rnd = (n) => Math.floor(Math.random() * n)
export const dist = (x, y, a, b) => Math.hypot(x - a, y - b)
export const pads = [
  [-0.275, -0.144],
  [-0.102, -0.252],
  [0.107, -0.25],
  [0.277, -0.144],
]
export const toppings = [
  pads.map((p) => [...p, 0]),
  [],
  [],
  [
    [-0.182, -0.008, 0],
    [0, 0.115, 0],
    [0.174, -0.019, 0],
  ],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  ...Array.from({ length: toys.length - 15 }, () => []),
]
for (let j = 0; j < 5; j++)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.077 + 0.024 * (j % 2),
      y = (j - 2) * 0.071 - 0.046
    if ((x / 0.314) ** 2 + ((y + 0.046) / 0.187) ** 2 <= 1) toppings[24].push([x, y, 0])
  }
toppings[46] = [
  [0.15, 0.04],
  [0.014, 0.116],
  [-0.136, 0.132],
  [-0.033, 0.226],
  [0.103, 0.214],
  [-0.136, 0.265],
  [0.06, 0.3],
].map(([x, y]) => [x, y, 0])
for (const [r, n] of [
  [0.352, 9],
  [0.247, 6],
  [0.162, 4],
])
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * Math.PI) / n
    toppings[49].push([r * Math.cos(a), 0.12 - r * Math.sin(a), 0])
  }
for (let i = -2; i <= 2; i++)
  for (let j = -2; j <= 2; j++)
    if ((i || j) && Math.abs(i + j) <= 2) toppings[56].push([i * 0.122, (j + 0.5 * i) * 0.14, 0])
export function onToy(item, x, y, end = false, legacy = false) {
  if (
    !toys[item] ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    Math.abs(x) >= 0.5 ||
    Math.abs(y) >= 0.5
  )
    return false
  const key = toys[item].id + (end ? 2 : 0)
  const map =
    legacy === 100
      ? prior100[key]
      : legacy === 7
        ? prior070[key]
        : legacy === 6
          ? prior06[key]
          : legacy === 5
            ? prior05[key]
            : legacy === 4
              ? previous[key]
              : legacy
                ? outlines[key] || moreSpans[key] || market[key]
                : sculpted[key] || castSpans[key] || seasonSpans[key]
  if (!map) return false
  const row = map[Math.floor((y + 0.5) * 128)]
  const u = (x + 0.5) * 128
  for (let j = 0; j < row.length; j += 2) if (u >= row[j] && u < row[j + 1]) return true
  return false
}
export const placeable = (item, x, y, legacy = false) =>
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ].every(([a, b]) => onToy(item, x + a * 0.038, y + b * 0.038, false, legacy))
export function addBit(r, x, y, k) {
  if (r.bits.length >= 16) return '已经放满 16 颗啦'
  x = Math.round(x * 1000) / 1000
  y = Math.round(y * 1000) / 1000
  if (!placeable(r.shape, x, y)) return '往里面放一点'
  if (r.bits.some(([a, b]) => dist(a, b, x, y) < 0.098)) return '旁边再放一颗吧'
  r.bits.push([x === 0 ? 0 : x, y === 0 ? 0 : y, k])
  return ''
}
export function scatter(r, k) {
  const max = Math.min(16, r.bits.length + 6)
  for (let n = 0; r.bits.length < max && n < 240; n++)
    addBit(r, Math.random() * 0.66 - 0.33, Math.random() * 0.64 - 0.32, k)
}
export function shuffle(bag) {
  for (let i = bag.length - 1; i > 0; i--) {
    const j = rnd(i + 1)
    ;[bag[i], bag[j]] = [bag[j], bag[i]]
  }
  return bag
}
const drawHistory = new WeakMap()
const actions = {
  20: '喷汽',
  45: '掰酥',
  46: '推珠',
  52: '拉丝',
  44: '碎冰',
  18: '爆籽',
  54: '碎冰',
  24: '爆籽',
  13: '拉丝',
  48: '推珠',
  47: '掰酥',
  50: '掰酥',
  56: '拉丝',
}
export function actionFor(i) {
  if (actions[i]) return actions[i]
  if (i >= 57) return toys[i]?.kind
  if (i >= 27 && i < 43) return '点糖'
  if (toys[i]?.fruit) return '爆籽'
  return toys[i]?.crispy ? '掰酥' : '爆浆'
}
export function nextDraw(data, prev, prior = null) {
  if (!data.bag.length) {
    const bag = shuffle([...regular])
    if (bag[0] === prev) {
      let k = 1 + rnd(bag.length - 1)
      ;[bag[k], bag[0]] = [bag[0], bag[k]]
    }
    data.bag = bag
  }
  const history = drawHistory.get(data) || []
  const avoid = [actionFor(prev), ...(prior == null ? history.slice(-1) : [actionFor(prior)])]
  let slot = data.bag.findIndex((i) => i !== prev && !avoid.includes(actionFor(i)))
  if (slot < 0) slot = data.bag.findIndex((i) => i !== prev && actionFor(i) !== avoid[0])
  if (slot > 0) [data.bag[0], data.bag[slot]] = [data.bag[slot], data.bag[0]]
  drawHistory.set(data, [avoid[0]])
  data.draw++
  return (data.last = data.bag.shift())
}

// Only adapt displaced v0.7.0 decorations at presentation time. Leave their original code intact.
export function fittedBits(r) {
  if (r.shape < 27 || r.bits.every(([x, y]) => placeable(r.shape, x, y))) return r.bits
  const bits = r.bits.map(([x, y, k]) => (placeable(r.shape, x, y) ? [x, y, k] : null))
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) continue
    const [x, y, k] = r.bits[i]
    let best = Infinity
    for (let a = -18; a <= 18; a++)
      for (let b = -18; b <= 18; b++) {
        const u = a / 50,
          v = b / 50,
          d = dist(x, y, u, v)
        if (d >= best || !placeable(r.shape, u, v)) continue
        if (bits.some((p, j) => j !== i && p && dist(p[0], p[1], u, v) < 0.098)) continue
        best = d
        bits[i] = [u, v, k]
      }
    if (!bits[i]) bits[i] = r.bits[i].slice()
  }
  return bits
}
