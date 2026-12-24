import { coreFor } from './coreMotion.js'
import { season } from './season.js'
import { characters } from './characters.js'
// Mechanical response and the exposed interior share the catalog's stable IDs.
// Coverage is the small amount of continuous liquid left between solid pieces.
const styles = {
  crumb: {
    count: 62,
    radius: 0.039,
    drag: 13,
    cover: 0,
    spread: 0.23,
    height: 0.79,
    hint: '推开酥屑',
  },
  mochi: {
    count: 18,
    radius: 0.055,
    drag: 11,
    cover: 0.31,
    spread: 0.193,
    height: 1,
    hint: '揉开三色糯米团',
  },
  wafer: {
    count: 39,
    radius: 0.047,
    drag: 12,
    cover: 0,
    spread: 0.23,
    height: 0.64,
    hint: '沿薄层掰开威化',
  },
  square: {
    count: 28,
    radius: 0.054,
    drag: 12,
    cover: 0,
    spread: 0.21,
    height: 0.69,
    hint: '再掰碎巧克力',
  },
  curl: {
    count: 66,
    radius: 0.043,
    drag: 11,
    cover: 0,
    spread: 0.245,
    height: 0.76,
    hint: '搓碎酥面',
  },
  ice: {
    count: 48,
    radius: 0.041,
    drag: 8,
    cover: 0.4,
    spread: 0.239,
    height: 0.81,
    hint: '拨开碎冰',
  },
  pulp: {
    count: 45,
    radius: 0.042,
    drag: 9,
    cover: 0.74,
    spread: 0.192,
    height: 1.15,
    hint: '再推推果肉',
  },
  fleshy: {
    count: 29,
    radius: 0.06,
    drag: 12,
    cover: 0.61,
    spread: 0.176,
    height: 1.09,
    hint: '再揉开果肉',
  },
  rice: {
    count: 82,
    radius: 0.027,
    drag: 10,
    cover: 0,
    spread: 0.217,
    height: 1.1,
    hint: '把鱼籽拌进米饭',
  },
  curd: {
    count: 19,
    radius: 0.063,
    drag: 9,
    cover: 0.24,
    spread: 0.173,
    height: 1,
    hint: '拨开布丁块',
  },
  drink: {
    count: 29,
    radius: 0.065,
    drag: 6.5,
    cover: 0.87,
    spread: 0.17,
    height: 0.93,
    hint: '把它推开',
  },
  foam: {
    count: 52,
    radius: 0.032,
    drag: 10,
    cover: 0.29,
    spread: 0.19,
    height: 0.94,
    hint: '搓出小泡泡',
  },
  cream: {
    count: 25,
    radius: 0.052,
    drag: 11,
    cover: 0.46,
    spread: 0.14,
    height: 1.08,
    hint: '揉开夹心',
  },
  cheese: {
    count: 27,
    radius: 0.046,
    drag: 13,
    cover: 0.51,
    spread: 0.158,
    height: 0.94,
    hint: '拉开芝士',
  },
}
const mapping = [
  'cream',
  'crumb',
  'crumb',
  'pulp',
  'cream',
  'fleshy',
  'pulp',
  'pulp',
  'pulp',
  'cream',
  'curd',
  'pulp',
  'pulp',
  'cheese',
  'fleshy',
  'curl',
  'pulp',
  'pulp',
  'pulp',
  'fleshy',
  'drink',
  'drink',
  'square',
  'ice',
  'rice',
  'foam',
  'crumb',
  ...characters.map((c) => c.fill),
  ...season.map((c) => c.fill),
]
export function texture(item, recipe) {
  const kind = recipe ? 'cream' : mapping[item]
  const thread = recipe ? [0.47, 0.76, 1.55][recipe.thread] : kind === 'cheese' ? 1.55 : 0
  const dry = styles[kind].cover === 0
  const material = { ...styles[kind], kind, dry, thread, core: coreFor(item, kind, recipe) }
  if (!recipe && item >= 27 && item < 43) {
    // Five illustrated candies sit among the smaller pearls. They keep their
    // own contact radius while the filling is stirred, split or bagged.
    Object.assign(material, {
      candies: true,
      cover: material.core === 'vent' ? 0 : 0.11,
      hint: '点开小糖果',
      count: kind === 'foam' ? 29 : 22,
      radius: 0.032,
      spread: 0.197,
      height: item === 27 ? 0.76 : 0.46,
    })
  }
  if (kind === 'drink' && material.core === 'soda') {
    // After venting, only a thin film remains between the bubbles.
    Object.assign(material, { cover: 0.58, radius: 0.048, spread: 0.235, hint: '逐颗戳破气泡' })
  }
  if (!recipe && item === 48) material.hint = '拨开贝肉，戳破海泡'
  if (!recipe && item === 46) material.hint = '推开奶盖，戳破茶泡'
  if (!recipe && item === 54) material.hint = '逐颗戳破苏打泡'
  if (!recipe && item === 55) material.hint = '拌开三色糖酥'
  if (!recipe && item === 56)
    Object.assign(material, { cover: 0.43, dry: false, thread: 0.96, hint: '把蜂蜜揉进脆块' })
  if (!recipe && item === 53) Object.assign(material, { thread: 0, hint: '拨开碎壳，挤出蟹黄' })
  if (!recipe) {
    if (item === 20) material.hint = '扫开桃汽，推起水浪'
    if (item === 45) material.hint = '再按两角，碾碎酥层'
    if (item === 54) material.hint = '推开冰块，让它们碰一碰'
    if (item >= 57) material.hint = season[item - 43].afterHint
    if ([52, 59, 61, 67].includes(item))
      Object.assign(material, {
        thread: item === 67 ? 1.72 : 1.22,
        cover: 0.53,
        dry: false,
        core: 'stretch',
      })
    if (item >= 69 && material.core === 'stretch') material.thread = kind === 'cheese' ? 1.68 : 1.17
    if (item === 64) Object.assign(material, { cover: 0.48, dry: false })
    if (item === 68) Object.assign(material, { count: 19, drag: 4.6, spread: 0.28, radius: 0.048 })
    if (item === 4) Object.assign(material, { drag: 17, spread: 0.155, cover: 0.92 })
  }
  return material
}
