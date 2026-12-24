import { freshRecipe, toys } from './catalog.js'

// Short names belong to the player's archive. Keep them out of the recipe
// itself, so cloning and editing never copies a different design's identity.
export const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const fields = Object.keys(freshRecipe()).concat('feel')
const identity = (r) => JSON.stringify(fields.map((k) => r[k]))
export function shortCode(s) {
  return (
    typeof s === 'string' &&
    s.length === 4 &&
    /[A-Z]/.test(s) &&
    /[2-9]/.test(s) &&
    [...s].every((c) => alphabet.includes(c))
  )
}
function allocate(key, used) {
  let n = 0
  for (const c of key) n = (n * 131 + c.charCodeAt(0)) & 1048575
  for (;;) {
    const code = [15, 10, 5, 0].map((shift) => alphabet[(n >> shift) & 31]).join('')
    if (shortCode(code) && !used.has(code)) return code
    n = (n + 7919) & 1048575
  }
}
export function findRecipe(data, code) {
  return data.mine[data.codes?.indexOf(code.toUpperCase()) ?? -1]
}
export function recent(data) {
  const old = [
    ...Object.keys(data.got).map(Number),
    ...(data.egg ? [4] : []),
    ...(data.found || []),
    ...(data.pockets || []),
  ]
  return [...new Set([...(Array.isArray(data.played) ? data.played : []), ...old])].filter((id) =>
    typeof id === 'string'
      ? shortCode(id) && !!findRecipe(data, id)
      : Number.isInteger(id) && !!toys[id],
  )
}
export function combineCollection(data, local) {
  const keys = (d) => d.mine.map(identity)
  const original = keys(data),
    added = keys(local)
  const items = new Map()
  for (const r of [...local.mine, ...data.mine]) items.set(identity(r), r)
  const keep = [...items.keys()].slice(0, 200)
  const used = new Set(),
    assigned = new Map()
  // Reserve existing names before assigning any new ones, even when a
  // just-created design arrived before the asynchronous cloud read.
  for (const [d, list] of [
    [data, original],
    [local, added],
  ]) {
    list.forEach((k, i) => {
      const code = d.codes?.[i]
      if (shortCode(code) && !assigned.has(k) && !used.has(code)) {
        assigned.set(k, code)
        used.add(code)
      }
    })
  }
  const codes = keep.map((k) => {
    if (!assigned.has(k)) assigned.set(k, allocate(k, used))
    used.add(assigned.get(k))
    return assigned.get(k)
  })
  const history = (d, list) =>
    recent(d).map((id) => (typeof id === 'string' ? assigned.get(list[d.codes.indexOf(id)]) : id))
  const played = [...history(local, added), ...history(data, original)]
  data.mine = keep.map((k) => items.get(k))
  data.codes = codes
  data.played = [...new Set(played.filter((id) => typeof id === 'number' || codes.includes(id)))]
}
export function saveDesign(data, r) {
  const copy = JSON.parse(JSON.stringify(r))
  combineCollection(data, { mine: [copy], got: {} })
  return data.codes[0]
}
export function recordTouch(data, item, recipe) {
  const id = recipe ? data.codes?.[data.mine.findIndex((r) => identity(r) === identity(recipe))] : item
  if (id == null || data.played?.[0] === id) return false
  data.played = [id, ...recent(data).filter((x) => x !== id)]
  return true
}
