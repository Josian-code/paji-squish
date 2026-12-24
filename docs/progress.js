import { combineCollection } from './collection.js'
import { toys } from './catalog.js'

// The per-install counters grow monotonically. A retry, an old tab or a
// second phone can replay a snapshot without double counting any taps.
export const clone = (value) => JSON.parse(JSON.stringify(value))
const total = (credits, k) => Object.values(credits).reduce((sum, m) => sum + (m[k] || 0), 0)
export function accountForPlays(d, branch) {
  const credits = d.credits || (d.credits = {})
  const bump = (k, n) => {
    const diff = n - total(credits, k)
    if (diff <= 0) return
    const m = credits[branch] || (credits[branch] = {})
    m[k] = (m[k] || 0) + diff
  }
  for (const [key, record] of Object.entries(d.got)) bump(key, record.n)
  bump('4', d.egg)
  bump('draw', d.draw)
}
export function reconcile(remote, local) {
  const newer = (local.changed || 0) > (remote.changed || 0)
  const a = clone(newer ? local : remote),
    b = newer ? remote : local
  const credits = a.credits || (a.credits = {})
  for (const [id, counts] of Object.entries(b.credits || {})) {
    const here = credits[id] || (credits[id] = {})
    for (const [key, n] of Object.entries(counts)) here[key] = Math.max(here[key] || 0, n)
  }
  for (const [key, value] of Object.entries(b.got)) {
    if (!a.got[key]) a.got[key] = clone(value)
    a.got[key].star ||= value.star
  }
  for (const key of Object.keys(a.got))
    a.got[key].n = Math.max(a.got[key].n, total(credits, key), b.got[key]?.n || 0)
  a.egg = Math.max(a.egg, b.egg, total(credits, '4'))
  a.draw = Math.max(a.draw, b.draw, total(credits, 'draw'))
  for (const k of ['found', 'pockets', 'keepsakeOrder', 'desk']) {
    const ids = [...new Set([...(b[k] || []), ...(a[k] || [])])]
    if (ids.length) a[k] = ids
  }
  if (newer) {
    const names = clone(remote)
    combineCollection(names, a)
    Object.assign(a, { mine: names.mine, codes: names.codes, played: names.played })
  } else {
    const before = clone(a)
    combineCollection(a, b)
    combineCollection(a, before)
  }
  return a
}
export const collected = (d) =>
  [...Object.keys(d.got).map(Number), ...(d.egg ? [4] : [])].sort((a, b) => a - b)

export function checkedScore(row) {
  const arr = row.styles
  if (
    !Array.isArray(arr) ||
    !arr.length ||
    arr.length > toys.length ||
    row.slot !== 1 ||
    !/^p[a-z0-9]{8,30}$/.test(row.badge) ||
    !row._id ||
    row.score !== arr.length ||
    !(new Date(row.achieved?.$date ?? row.achieved).getTime() > 0)
  )
    return false
  if (arr.includes(4) && arr.length < 5) return false
  return (
    new Set(arr).size === arr.length &&
    arr.every((n) => Number.isInteger(n) && n >= 0 && n < toys.length)
  )
}
