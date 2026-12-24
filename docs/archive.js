import { mergeLikes, validLike } from './likes.js'
import { validFeel } from './feel.js'
import { combineCollection } from './collection.js'
import {
  freshRecipe,
  options,
  placeable,
  dist,
  regular,
  firstItem,
  shuffle,
  secrets,
} from './catalog.js'
export function blank() {
  return {
    version: 1,
    bag: shuffle(regular.filter((id) => id !== firstItem)),
    last: firstItem,
    draw: 0,
    got: {},
    egg: 0,
    mine: [],
  }
}
const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max
export const validRecipe = (r) =>
  r &&
  regular.includes(r.shape) &&
  (r.feel === undefined || validFeel(r.feel)) &&
  Object.keys(freshRecipe()).every((k) =>
    k === 'bits'
      ? Array.isArray(r.bits) &&
        r.bits.length <= 16 &&
        r.bits.every(
          (b, i) =>
            Array.isArray(b) &&
            b.length === 3 &&
            b.slice(0, 2).every((x) => Number.isFinite(x) && Math.abs(x) < 0.5) &&
            int(b[2], options.bit.length - 1) &&
            (placeable(r.shape, b[0], b[1]) ||
              placeable(r.shape, b[0], b[1], 100) ||
              placeable(r.shape, b[0], b[1], 7) ||
              placeable(r.shape, b[0], b[1], 6) ||
              placeable(r.shape, b[0], b[1], 5) ||
              placeable(r.shape, b[0], b[1], 4) ||
              placeable(r.shape, b[0], b[1], true)) &&
            r.bits.slice(0, i).every(([x, y]) => dist(x, y, b[0], b[1]) >= 0.098),
        )
      : int(r[k], options[k].length - 1),
  )
export function valid(d) {
  return (
    d?.version === 1 &&
    regular.includes(d.last) &&
    (d.likes === undefined ||
      (Array.isArray(d.likes) && d.likes.every((v) => validLike(v, validRecipe)))) &&
    (d.unliked === undefined ||
      (Array.isArray(d.unliked) && d.unliked.every((k) => typeof k === 'string'))) &&
    (d.swatches === undefined ||
      (Array.isArray(d.swatches) &&
        d.swatches.length === 6 &&
        d.swatches.every((n) => n === -1 || int(n, 16777215)))) &&
    (d.carry === undefined || typeof d.carry === 'boolean') &&
    (!d.desk || (Array.isArray(d.desk) && d.desk.every((i) => int(i, 2)) && d.desk.length <= 3)) &&
    (d.dubbing === undefined || typeof d.dubbing === 'boolean') &&
    (d.muted === undefined || typeof d.muted === 'boolean') &&
    (d.speech === undefined || typeof d.speech === 'boolean') &&
    (d.haptics === undefined || typeof d.haptics === 'boolean') &&
    (d.wrapped === undefined || typeof d.wrapped === 'boolean') &&
    (d.pockets === undefined ||
      (Array.isArray(d.pockets) &&
        d.pockets.every((i) => int(i) && !!secrets[i]) &&
        new Set(d.pockets).size === d.pockets.length)) &&
    (d.found === undefined ||
      (Array.isArray(d.found) &&
        d.found.every((i) => int(i) && !!secrets[i]) &&
        new Set(d.found).size === d.found.length)) &&
    int(d.draw) &&
    int(d.egg) &&
    Array.isArray(d.bag) &&
    d.bag.every((i) => regular.includes(i) && i !== d.last) &&
    d.bag.length === new Set(d.bag).size &&
    d.got &&
    typeof d.got === 'object' &&
    !Array.isArray(d.got) &&
    Object.entries(d.got).every(
      ([id, v]) =>
        regular.some((i) => String(i) === id) &&
        int(v?.n) &&
        v.n > 0 &&
        int(v.starAt, 3) &&
        typeof v.star === 'boolean' &&
        ['双指捏爆', '双指拉爆', '拉爆', '敲开', '拧开', '揉开', '按爆'].includes(v.kind) &&
        Array.isArray(v.trace) &&
        v.trace.length <= 20 &&
        v.trace.every((p) => Array.isArray(p) && p.length === 2 && p.every((i) => int(i, 100))),
    ) &&
    Array.isArray(d.mine) &&
    d.mine.length <= 200 &&
    d.mine.every(validRecipe)
  )
}
// The two original award lists are the sole source of ownership. The optional
// ordering only interleaves them. Old archives preserve order within each list.
export function earnedKeys(data) {
  const earned = new Set([
    ...(data.found || []).map((i) => 2 * i),
    ...(data.pockets || []).map((i) => 2 * i + 1),
  ])
  const keys = []
  if (Array.isArray(data.keepsakeOrder))
    for (const key of data.keepsakeOrder) if (earned.delete(key)) keys.push(key)
  return [...keys, ...earned]
}
export function earnKeepsake(data, item, pocket) {
  const field = pocket ? 'pockets' : 'found'
  if (data[field]?.includes(item)) return false
  data.keepsakeOrder = [...earnedKeys(data), 2 * item + Number(pocket)]
  data[field] = [...(data[field] || []), item]
  return true
}
export function merge(prior, local) {
  const keys = [...new Set([...earnedKeys(prior), ...earnedKeys(local)])]
  if (keys.length) prior.keepsakeOrder = keys
  else delete prior.keepsakeOrder
  for (const id of Object.keys(local.got)) {
    const p = prior.got[id],
      q = local.got[id]
    prior.got[id] = { ...q, n: (p?.n || 0) + q.n, star: !!p?.star || q.star }
  }
  prior.egg += local.egg
  if (local.dubbing !== undefined) prior.dubbing = local.dubbing
  if (local.muted !== undefined) prior.muted = local.muted
  if (local.speech !== undefined) prior.speech = local.speech
  if (local.haptics !== undefined) prior.haptics = local.haptics
  if (local.wrapped !== undefined) prior.wrapped = local.wrapped
  if (local.desk) prior.desk = [...new Set([...(prior.desk || []), ...local.desk])]
  if (local.pockets) prior.pockets = [...new Set([...(prior.pockets || []), ...local.pockets])]
  if (local.found) prior.found = [...new Set([...(prior.found || []), ...local.found])]
  if (local.draw) {
    prior.draw += local.draw
    prior.last = local.last
    prior.bag = local.bag
  }
  mergeLikes(prior, local)
  combineCollection(prior, local)
  return prior
}
export function createArchive(sdk, changed, saveInterval = 3050) {
  let data = blank(),
    loaded = false,
    reading = false,
    writing = false,
    timer = null,
    dirty = false,
    stopped = false
  let lastRead = -Infinity,
    lastWrite = -Infinity,
    note = ''
  function queue() {
    if (!loaded || !dirty || writing || timer !== null || stopped) return
    timer = setTimeout(save, Math.max(0, saveInterval - (Date.now() - lastWrite)))
  }
  async function save() {
    timer = null
    if (stopped || !dirty || !loaded || writing) return
    // Deletion marks only reconcile edits made before the cloud read completes.
    delete data.unliked
    const body = JSON.stringify(data)
    if (!valid(data) || body.length > 490000) {
      note = '存档异常，本局暂存'
      changed()
      return
    }
    dirty = false
    writing = true
    lastWrite = Date.now()
    try {
      const res = await sdk.saveArchive(body)
      if (!res?.ok) throw res
      note = ''
    } catch (e) {
      dirty = true
      note = '暂存本局，稍后重试'
      console.warn('保存失败', e?.code, e?.logid)
    } finally {
      writing = false
      if (!stopped) {
        changed()
        if (!note || saveInterval > 0) queue()
      }
    }
  }
  async function read() {
    if (stopped || loaded || reading || Date.now() - lastRead < 3050) return
    reading = true
    lastRead = Date.now()
    try {
      const res = await sdk.loadArchive()
      if (stopped) return
      if (!res?.ok || typeof res.exist !== 'boolean') throw res
      if (res.exist) {
        const stored = JSON.parse(res.archive)
        if (!valid(stored)) throw Error('无效的存档')
        const before = JSON.stringify(stored.codes)
        data = merge(stored, data)
        if (data.mine.length && before !== JSON.stringify(data.codes)) dirty = true
      }
      loaded = true
      note = ''
      queue()
    } catch (e) {
      note = '未能读档，本局暂存'
      console.warn('读取失败', e?.code, e?.logid)
    } finally {
      reading = false
      if (!stopped) changed()
    }
  }
  return {
    get data() {
      return data
    },
    get note() {
      return note
    },
    get loaded() {
      return loaded
    },
    read,
    write() {
      dirty = true
      queue()
    },
    resume() {
      if (!loaded) read()
      else queue()
    },
    flush() {
      if (!loaded || !dirty || writing || stopped) return
      clearTimeout(timer)
      return save()
    },
    dispose() {
      stopped = true
      clearTimeout(timer)
    },
  }
}
