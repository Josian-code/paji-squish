import { recipeName, options } from '../catalog.js'
import { alphabet } from '../collection.js'
import { preview } from './album.js'
import { fmtCode } from '../recipes.js'
export function drawCodes(ui, mode, code, notice, legacy, recipe, scroll) {
  const { text, button, H, hot, ink } = ui
  const enter = mode === 'enter'
  text(enter ? (legacy ? '旧版数字码' : '输入配方码') : '我的配方码', 160, 55, 26)
  if (!enter) {
    if (recipe) {
      const size = Math.min(288, H - 385, H * 0.67 - 185)
      preview(ui, recipe, 160, 84 + size / 2, size)
      text(recipeName(recipe), 160, 92 + size, 18)
      text(
        [options.shell[recipe.shell], options.rule[recipe.rule], recipe.bits.length + ' 颗小料'].join(
          ' · ',
        ),
        160,
        119 + size,
        13,
        hot,
      )
    }
    const y = Math.min(H - 185, H * 0.67)
    tiles(ui, code, y)
    text(notice || '在本机收藏册输入这四位码即可重玩', 160, y + 49, 13, hot)
    button('book', '回收藏册', 5, H - 58, 151, 44)
    button('own', '开始捏', 164, H - 58, 151, 44, 'bold', 'paw')
    return
  }
  if (legacy) {
    const digits = code.match(/.{1,24}/g) || []
    ui.rect(5, 80, 310, 109, 18, '#ffffffd9')
    digits.forEach((s, i) =>
      text(fmtCode(s), 160, 134 + (i - (digits.length - 1) / 2) * 19, 14, ink, 'center', 700, 296),
    )
  } else tiles(ui, code, 123)
  text(
    notice || (legacy ? '按顺序输入旧版数字码' : '输入本机存档的四位字母数字组合'),
    160,
    204,
    13,
    hot,
  )
  const keys = legacy ? '1234567890' : alphabet
  const cols = legacy ? 5 : 8
  const pitch = 314 / cols
  const row = Math.min(62, (H - 343) / Math.ceil(keys.length / cols))
  const start = 228
  for (let i = 0; i < keys.length; i++)
    button(
      'digit-' + keys[i],
      keys[i],
      5 + (i % cols) * pitch,
      start + Math.floor(i / cols) * row,
      pitch - 4,
      row - 5,
    )
  const y = start + Math.ceil(keys.length / cols) * row + 4
  button('digit-清空', '清空', 5, y, 70, 34)
  button(legacy ? 'enterCode' : 'legacy', legacy ? '四位配方码' : '旧版数字码', 82, y, 156, 34)
  button('digit-删除', '删除', 245, y, 70, 34)
  button('playCode', '开始捏', 164, H - 58, 151, 44, 'bold')
  button('book', '返回', 5, H - 58, 151, 44)
}
function tiles(ui, code, y) {
  for (let i = 0; i < 4; i++) {
    const x = 61 + 66 * i
    ui.rect(x - 28, y - 32, 56, 64, 14, '#fffdf7', code.length === i ? ui.hot : '#fff9ed', 2)
    if (code[i]) ui.text(code[i], x, y, 30)
    else ui.line(x - 9, y + 15, x + 9, y + 15, '#d7b392')
  }
}
