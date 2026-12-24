import { validRecipe } from './archive.js'
import { freshRecipe, toys } from './catalog.js'

// One header with mixed-radix choices and a count, then exact 0.001 positions.
// Keep the radices and order stable for codes copied between versions.
const fields = ['shape', 'tint', 'shell', 'rule', 'juice', 'thread', 'wrap', 'star']
const widths = [toys.length, 4, 3, 4, 3, 3, 3, 4]
const pad = (n, w) => ('0000000' + n).slice(-w)
const check = (s) =>
  String((10 - (s.split('').reduce((v, n, i) => v + Number(n) * (i % 2 ? 3 : 1), 0) % 10)) % 10)
export const codeLimit = 8 + 16 * 7
export function encodeRecipe(r) {
  if (!validRecipe(r)) throw Error('配方无效')
  let v = 0
  for (let i = 0; i < fields.length; i++) v = v * widths[i] + r[fields[i]]
  let s = pad(v * 17 + r.bits.length, 7)
  for (const [x, y, k] of r.bits) {
    const a = Math.round(x * 1000) + 500,
      b = Math.round(y * 1000) + 500
    s += pad((k * 1000 + a) * 1000 + b, 7)
  }
  return s + check(s)
}
export function decodeRecipe(code) {
  if (
    typeof code !== 'string' ||
    code.length < 8 ||
    code.length > codeLimit ||
    !/^[0-9]+$/.test(code) ||
    check(code.slice(0, -1)) !== code.slice(-1)
  )
    return null
  const r = freshRecipe()
  let v = Number(code.slice(0, 7))
  if (code.length !== 8 + (v % 17) * 7) return null
  v = Math.floor(v / 17)
  for (let i = fields.length - 1; i >= 0; i--) {
    r[fields[i]] = v % widths[i]
    v = Math.floor(v / widths[i])
  }
  if (v !== 0) return null
  for (let i = 7; i < code.length - 1; i += 7) {
    const n = Number(code.slice(i, i + 7))
    r.bits.push([
      ((Math.floor(n / 1000) % 1000) - 500) / 1000,
      ((n % 1000) - 500) / 1000,
      Math.floor(n / 1000000),
    ])
  }
  return validRecipe(r) ? r : null
}
export function fmtCode(s) {
  return s.replace(/(.{4})(?=.)/g, '$1 ')
}
