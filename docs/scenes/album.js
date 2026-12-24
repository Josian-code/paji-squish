import { drawLikes } from './mixer.js'
import { glaze, jewel } from '../mask.js'
import { beadColor } from '../season.js'
import { earnedKeys } from '../archive.js'
import { recent, findRecipe } from '../collection.js'
import { drawKeepsakes } from './keepsakes.js'
import { createScroll, drawRows } from './scroll.js'
import {
  albumOrder,
  actionFor,
  toys,
  recipeName,
  regular,
  eggReady,
  shelves,
  toppings,
  fittedBits,
} from '../catalog.js'
import { thumbnail } from '../garnish.js'

const categories = [0, 1, 2, 3, 5, 8, 9, 10, 11, 12]
const sections = [
  [0, '全部图鉴'],
  [13, '收藏'],
  [6, '捏过的'],
  [7, '我做的'],
  [4, '小彩蛋'],
]
function filters(ui, shelf, y) {
  categories.forEach((key, i) =>
    ui.button(
      'shelf-' + key,
      key === 5 ? '表情' : key === 0 ? '全部' : shelves[key][0],
      5 + (i % 5) * 63,
      y + Math.floor(i / 5) * 40,
      58,
      36,
      shelf === key ? 'selected' : 'light',
    ),
  )
}
export function preview(ui, r, x, y, s) {
  ui.tile(r.shape, x - s / 2, y - s / 2, s)
  for (const [u, v, k] of fittedBits(r))
    thumbnail(ui.c, ui.images.garnishes, k, x + u * s, y + v * s, s * 0.143)
}
function card(ui, data, id, x, y, w, h, draft, mine) {
  const { c, images, ink, hot, rect, text, hit } = ui
  const r = typeof id === 'string' ? findRecipe(data, id) : null
  const g = r ? null : id === 4 ? (data.egg ? { n: data.egg } : null) : data.got[id]
  const chosen = draft?.shape === id
  const cx = x + w / 2
  rect(x, y + 2, w, h, 14, '#8f54211c')
  rect(x, y, w, h, 14, chosen ? '#ffe3ae' : '#fffdf6e8', chosen ? hot : '#ffffffcc', chosen ? 2 : 1)
  const space = h - (mine ? 48 : 24)
  const s = Math.min(space * 1.12, w - 3)
  const cy = y + space / 2 + 1
  if (r) preview(ui, r, cx, cy, s)
  else {
    ui.tile(id, cx - s / 2, cy - s / 2, s)
    if (id === 24 || id === 49 || id === 56)
      toppings[id].forEach(([u, v, k], i) => {
        const x = cx + u * s,
          y = cy + v * s
        if (id === 24) jewel(c, x, y, k, s * 0.038, 0)
        else glaze(c, x, y, s * 0.043, s * 0.043, 0, beadColor(id, i), 1)
      })
  }
  text(r ? recipeName(r) : toys[id].title, cx, y + space + 8, mine ? 14 : 12, ink, 'center', 700, w - 8)
  if (!mine && !draft && !g && (id >= 43 || [20, 18].includes(id))) {
    rect(x + 3, y + 3, 32, 16, 8, '#ffecd0')
    text(actionFor(id), x + 19, y + 11, 10, hot, 'center', 700, 29)
  }
  if (mine) {
    rect(cx - 48, y + h - 29, 96, 24, 12, '#ffe8bd')
    text('配方码  ' + id, cx, y + h - 17, 12.5, hot)
  } else if (!draft && g) {
    rect(x + 4, y + 4, 29, 16, 8, hot)
    text('×' + g.n, x + 18, y + 12, 10, '#fff', 'center', 700, 26)
    if (g.star) ui.spark(x + w - 13, y + 12, 7, '#ffad21')
  }
  hit(
    draft ? 'shape-' + id : r ? (mine ? 'mine-' : 'play-') + id : id === 4 ? 'egg' : 'open' + id,
    x,
    y,
    w,
    h,
  )
}
export function drawGrid(ui, game, editing = false, draft = null, shelf = 0, scroll = createScroll()) {
  const { H, button, text, ink, hot } = ui
  const data = game.archive.data
  if (editing) {
    if (!categories.includes(shelf)) shelf = 0
    text('选个造型', 6, 24, 23, ink, 'left')
    if (shelf !== 5) text('挑一款试试', 312, 25, 14, hot, 'right')
    filters(ui, shelf, 51)
    text('换造型后，超出轮廓的小料会移除', 160, H - 70, 12, hot)
    button('edit', '返回制作', 85, H - 51, 150, 43, 'bold')
  } else filters(ui, shelf, 96)
  if (shelf === 5)
    button(
      'speech',
      data.speech === false ? '回应关' : '实录开',
      editing ? 228 : 115,
      5,
      86,
      35,
      data.speech === false ? 'light' : 'selected',
    )
  const list =
    shelf === 0
      ? albumOrder(data, editing)
      : shelves[shelf][1].filter((id) => id !== 4 || (!editing && eggReady(data)))
  const top = editing ? 136 : 180
  const bottom = H - (editing ? 86 : 66)
  const pitch = Math.max(118, Math.min(144, (bottom - top) / 3.72))
  const initial = editing ? (Math.floor(list.indexOf(draft.shape) / 3) + 1) * pitch - (bottom - top) : 0
  drawRows(
    ui,
    scroll,
    (editing ? 'molds' : 'book') + shelf,
    top,
    bottom,
    list.length,
    3,
    pitch,
    (j, y) => card(ui, data, list[j], 5 + (j % 3) * 105, y, 100, pitch - 7, draft, false),
    initial,
  )
}
function personal(ui, data, mine, scroll) {
  const { H, button, text, hot, ink } = ui
  const items = mine ? data.codes || [] : recent(data)
  const columns = mine ? 2 : 3
  if (!items.length) {
    scroll.layout(mine ? 'book7' : 'book6', 136, H - 66, 0)
    const y = (H + 12) / 2
    ui.disk(160, y - 34, 49, '#fff8e9cc')
    if (mine) ui.spark(160, y - 34, 28, '#ec983f')
    else ui.heart(160, y - 34, 25, '#d16844')
    text(mine ? '还没有做过捏捏' : '还没有捏过的款式', 160, y + 42, 18, ink)
    text(
      mine ? '点下方做捏捏，保存后会有专属配方码' : '在全部图鉴里挑一只，捏一下就会留在这里',
      160,
      y + 70,
      12,
      hot,
    )
    if (!mine) button('shelf-0', '去挑一只', 92, y + 97, 136, 40, 'bold')
    return
  }
  text(mine ? '点作品查看配方码或重玩' : '最近捏过的排在前面', 6, 115, 13, hot, 'left')
  text(items.length + ' 款', 312, 115, 13, ink, 'right')
  const w = 316 / columns
  const pitch = mine ? 177 : 134
  drawRows(ui, scroll, mine ? 'book7' : 'book6', 136, H - 66, items.length, columns, pitch, (j, y) =>
    card(ui, data, items[j], 5 + (j % columns) * w, y, w - 6, pitch - 7, null, mine),
  )
}
export function drawAlbum(ui, game, shelf = 0, scroll = createScroll()) {
  const { H, button, text, ink } = ui
  const data = game.archive.data
  text('收藏册', 6, 24, 23, ink, 'left')
  button('enterCode', '输入配方码', 214, 5, 101, 35, 'light')
  const section = categories.includes(shelf) ? 0 : shelf
  sections.forEach(([id, label], i) =>
    button('shelf-' + id, label, 4 + i * 63, 48, 60, 36, section === id ? 'bold' : 'light'),
  )
  if (section === 0 && shelf !== 5 && !game.archive.note)
    text(Object.keys(data.got).length + (data.egg ? 1 : 0) + ' / ' + toys.length, 147, 24, 15, ui.hot)
  if (game.hasNewKeepsake) {
    ui.disk(309, 51, 5.5, '#fff8e6')
    ui.disk(309, 51, 3.8, '#ee6538')
  }
  if (shelf === 4) {
    const keys = [...earnedKeys(data), ...(data.desk || []).map((i) => -1 - i)]
    if (keys.length && !game.archive.note) text('已收藏 ' + keys.length + ' 件', 149, 24, 12, ui.hot)
    drawKeepsakes(ui, data, keys, scroll)
  } else if (shelf === 13) drawLikes(ui, game, scroll)
  else if (shelf === 6 || shelf === 7) personal(ui, data, shelf === 7, scroll)
  else drawGrid(ui, game, false, null, shelf, scroll)
  const complete = Object.keys(data.got).length + Number(data.egg > 0) === toys.length
  button('create', '做捏捏', 5, H - 56, 91, 47, 'light')
  button('surprise', complete ? '随机一只' : '抽未收集', 102, H - 56, 111, 47, 'selected')
  button('back', '继续捏', 219, H - 56, 96, 47, 'bold')
  if (game.archive.note && shelf !== 5) text(game.archive.note, 151, 24, 11, ui.hot, 'center', 700, 113)
}
