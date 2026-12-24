import { keyOf, validFeel } from './feel.js'
import { toys } from './catalog.js'
export const snapshot = (t) => ({
  item: t.item,
  recipe: t.recipe ? JSON.parse(JSON.stringify(t.recipe)) : null,
  feel: { ...t.settings },
  bag: t.bagged,
  star: t.starAt,
})
export function identity(v) {
  const r = v.recipe
  return [
    v.item,
    keyOf(v.feel),
    0,
    r
      ? [r.shell, r.rule, r.thread, r.tint, r.wrap === 1 ? 1 : 0, r.star, JSON.stringify(r.bits)].join(
          '/',
        )
      : 0,
  ].join(':')
}
// Old saves included a wrapper bit. Accept their removal markers as well.
const canonical = (key) => key.replace(/^([^:]+:[^:]+:)[01]:/, (_, head) => head + '0:')
export function validLike(v, validRecipe) {
  return (
    !!v &&
    Number.isInteger(v.item) &&
    !!toys[v.item] &&
    validFeel(v.feel) &&
    typeof v.bag === 'boolean' &&
    Number.isInteger(v.star) &&
    v.star >= 0 &&
    v.star < 4 &&
    (!v.recipe || (v.recipe.shape === v.item && validRecipe(v.recipe)))
  )
}
export function isLiked(data, t) {
  const key = identity(snapshot(t))
  return data.likes?.some((v) => identity(v) === key) || false
}
export function remove(data, v) {
  const key = identity(v)
  data.likes = (data.likes || []).filter((r) => identity(r) !== key)
  data.unliked = [key, ...(data.unliked || []).filter((k) => k !== key)]
}
export function toggle(data, t) {
  const v = snapshot(t),
    key = identity(v)
  if (isLiked(data, t)) {
    remove(data, v)
    return false
  }
  data.unliked = (data.unliked || []).filter((k) => k !== key)
  data.likes = [v, ...(data.likes || [])]
  return true
}
export function mergeLikes(prior, local) {
  const liked = new Map(),
    removed = new Set((local.unliked || []).map(canonical))
  for (const entry of [...(local.likes || []), ...(prior.likes || [])]) {
    const key = identity(entry)
    if (!removed.has(key) && !liked.has(key)) liked.set(key, entry)
  }
  if (prior.likes || local.likes || removed.size) prior.likes = [...liked.values()]
  delete prior.unliked
  if (local.swatches) prior.swatches = [...local.swatches]
  if (local.carry !== undefined) prior.carry = local.carry
}
