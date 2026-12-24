import profiles from '../profiles.js'
import { mixer } from './mixer.js'
import { isLiked, toggle, remove } from '../likes.js'
import { shellIndex } from '../feel.js'
export { mount } from './mount.js'
import { tableSecrets } from './table.js'
import { createSwipe } from './swipe.js'
import { createScroll } from './scroll.js'
import { collected } from '../progress.js'
import { saveDesign, findRecipe, alphabet } from '../collection.js'
import { candyNames } from '../characters.js'
import { decodeRecipe, codeLimit } from '../recipes.js'
import { drawCodes } from './codes.js'
import { drawAlbum, drawGrid } from './album.js'
import { drawStudio, gestureHint, pairHint } from './studio.js'
import {
  toys,
  options,
  regular,
  eggReady,
  freshRecipe,
  addBit,
  scatter,
  placeable,
  fittedBits,
  dist,
} from '../catalog.js'

function status(t, now) {
  const w = t.wear
  if (w.secret && now - w.secret.t > 320 && now - w.secret.t < 2100)
    return '发现彩蛋  ·  ' + w.secret.name
  if (t.stage !== 2) {
    const h = t.hand
    if (h?.filmOnly) return '沿袋边往里推'
    if (h?.b) return h.ripped ? '两边都能接着揉' : pairHint(h)
    const count = t.target - t.zones.left() + ' / ' + t.target
    if (t.material.instant) return (t.material.burst ? '爆脆连碎' : '一按即碎') + '  ' + count
    if (t.item === 99) return '果冻弹键  ' + count
    if (t.item === 65) return '橘瓣冻  ' + count
    if (t.item === 54 || t.item === 60) return '逐层碎冰  ' + count
    if (t.caption) return '「' + t.caption + '」'
    return (t.settings.flavor ? '捏碎进度' : t.material.profile[3]) + '  ·  ' + count
  }
  const { hand: h, wear, stage } = t
  if (t.material.custom && !h) return t.material.hint
  if (!t.recipe && stage === 2 && t.tear.pool.age < 0.76 && !h) {
    if (t.item === 57) return '推蓝珠，撞出水波'
    if (t.item === 20) return '桃汽涌出来啦'
    if (t.item === 45) return '酥层裂开啦'
    if (t.item === 54) return '四块冰都碎啦'
    return '捏爆啦'
  }
  if (!t.recipe && stage === 2 && !h && (t.item >= 57 || [20, 45, 54].includes(t.item)))
    return t.material.hint
  if (h?.filmOnly) return h.b ? '沿袋边往里挤' : '揉揉袋边，往里推'
  if (stage === 2 && t.item === 27 && !t.recipe && !h?.b && !h?.travel && wear.sweets < 5)
    return '壳碎啦！戳小篮球  ' + wear.sweets + ' / 5'
  if (t.caption) return '「' + t.caption + '」'
  if (stage === 2) {
    if (h?.b)
      return h.pinch ? '把两边揉成一团' : t.strand ? '慢慢拉，看看能拉多长' : '两指分开，摊开碎块'
    if (t.material.candies && !h?.travel && wear.sweets < 5)
      return '点开' + candyNames[t.item - 27] + '  ' + wear.sweets + ' / 5'
    if (t.material.candies && wear.sweets === 5 && !h?.travel) return '5 / 5  全点开啦！'
    if (t.fizz.remaining && !h?.travel) return '戳破浮起来的气泡  ·  ' + t.fizz.remaining
    if (t.tear.pool.reunited) return '合起来了，再拉开试试'
    if (t.tear.split) return '双指往回捏，把两边合起来'
    if (wear.after > 1) return '两指往外拉，试试再拉开'
    return (
      {
        按爆: '按爆啦',
        双指捏爆: '捏爆啦',
        双指拉爆: '拉开啦',
        拉爆: '撕开啦',
        拧开: '拧开啦',
        揉开: '揉开啦',
        敲开: '敲开啦',
      }[t.gesture] +
      '，' +
      t.material.hint
    )
  }
  return t.material.hint
}
export function createDetail(game, ui) {
  let page = 'play',
    draft = null,
    editToy = null,
    step = 0,
    kind = 3,
    painting = null,
    history = [],
    notice = '',
    shelf = 0,
    code = '',
    legacy = false,
    press = null
  const desk = tableSecrets(ui, game),
    mix = mixer(ui, game)
  let origin = 'play',
    slider = null
  const slide = createSwipe(game, ui, desk)
  const pointers = new Set()
  const scroll = createScroll()
  const listing = () => page === 'book' || page === 'molds'
  const getToy = () =>
    page === 'mix'
      ? mix.toy
      : page === 'play'
        ? game.current
        : page === 'edit' || page === 'trial'
          ? editToy
          : null
  function openRecipe(r) {
    if (!r) return
    game.open(r.shape, r, r.star)
    page = 'play'
  }
  function changeShape(id) {
    if (!regular.includes(id)) return
    if (draft.shape !== id) {
      history = []
      if (!game.archive.data.carry && draft.feel && !draft.feel.flavor) {
        draft.feel = { ...draft.feel, hard: profiles[id][0], thick: profiles[id][1] }
        draft.shell = shellIndex[draft.feel.thick]
      }
    }
    notice = ''
    draft.shape = id
    draft.bits = draft.bits.filter(([x, y]) => placeable(id, x, y))
    replaceDraft()
  }
  function cancel() {
    slide.reset()
    scroll.stop()
    if (painting && draft) {
      draft.bits = painting.before
      replaceDraft()
    }
    slider = null
    press = painting = null
    pointers.clear()
    getToy()?.cancel()
    game.sound.silence()
  }
  function replaceDraft() {
    editToy = game.create(draft.shape, draft, draft.star, draft.feel || null, true)
    page = 'edit'
  }
  function action(id) {
    cancel()
    if (page === 'edit' && id.startsWith('wrap-') && (draft.wrap === 2) !== (id === 'wrap-2')) {
      const sealing = id === 'wrap-2'
      game.sound.one(sealing ? 'bagSeal' : 'bagOpen', sealing ? 0.74 : 0.82)
    } else if (id !== 'wrap' && id !== 'mute') game.sound.fx('tap')
    const data = game.archive.data
    if (page === 'mix') {
      const result = mix.handle(id)
      if (result === 'close') page = origin
      if (result && typeof result === 'object') {
        draft.feel = result
        draft.juice = result.juice
        draft.shell = shellIndex[result.thick]
        replaceDraft()
      }
      return
    }
    if (id === 'tune') {
      origin = page
      mix.enter(getToy(), origin === 'edit')
      page = 'mix'
      return
    }
    if (id === 'like') {
      toggle(data, game.current)
      game.archive.write()
      return
    }
    if (id.startsWith('pickLike-') || id.startsWith('unlike-')) {
      const v = data.likes?.[+id.split('-')[1]]
      if (!v) return
      if (id.startsWith('unlike-')) {
        remove(data, v)
        game.archive.write()
      } else {
        game.favorite(v)
        page = 'play'
      }
      return
    }
    if (id === 'stamp') {
      page = 'book'
      shelf = 4
      game.viewKeepsakes()
      scroll.reset('book4')
      return
    }
    if (id.startsWith('shelf-')) {
      if (shelf === Number(id.slice(6))) scroll.reset(page + shelf)
      shelf = Number(id.slice(6))
      if (shelf === 4 && page === 'book') game.viewKeepsakes()
      return
    }
    switch (id) {
      case 'mute':
        game.toggleMute()
        if (!data.muted) game.sound.fx('tap')
        break
      case 'wrap':
        game.toggleWrap()
        break
      case 'speech':
        game.toggleSpeech()
        break
      case 'vibration':
        game.toggleHaptics()
        break
      case 'next':
        game.next()
        break
      case 'reset':
        game.restart()
        break
      case 'back':
      case 'cancel':
        page = 'play'
        draft = editToy = null
        break
      case 'resume':
        game.resume()
        break
      case 'molds':
        shelf = draft.shape >= 43 ? 8 : draft.shape >= 27 ? 5 : 0
        scroll.reset('molds' + shelf)
        page = 'molds'
        break
      case 'shapeNext':
      case 'shapePrev':
        changeShape(
          regular[
            (regular.indexOf(draft.shape) + (id === 'shapeNext' ? 1 : -1) + regular.length) %
              regular.length
          ],
        )
        break
      case 'legacy':
      case 'enterCode':
        legacy = id === 'legacy'
        code = notice = ''
        page = 'enter'
        break
      case 'playCode': {
        const r = legacy ? decodeRecipe(code) : findRecipe(data, code)
        if (r) openRecipe(r)
        else
          notice = legacy
            ? '请检查旧配方码'
            : code.length < 4
              ? '请输入完整的四位配方码'
              : '当前存档没有这份配方'
        break
      }
      case 'book':
        page = 'book'
        break
      case 'surprise': {
        const pool = regular.filter((i) => !data.got[i])
        if (eggReady(data) && !data.egg) pool.push(4)
        const choices = pool.length ? pool : regular
        game.open(choices[Math.floor(Math.random() * choices.length)])
        page = 'play'
        break
      }
      case 'album':
        shelf = 0
        page = 'book'
        break
      case 'own':
        openRecipe(findRecipe(data, code))
        break
      case 'egg':
        if (eggReady(data)) {
          game.open(4)
          page = 'play'
        }
        break
      case 'create': {
        draft =
          page === 'play' && game.current.recipe
            ? JSON.parse(JSON.stringify(game.current.recipe))
            : freshRecipe()
        if (page === 'play') {
          draft.feel = { ...game.current.settings }
          draft.shell = shellIndex[draft.feel.thick]
          draft.juice = draft.feel.juice
          if (game.current.bagged) draft.wrap = 2
        }
        draft.bits = fittedBits(draft)
        if (page === 'play' && regular.includes(game.current.item) && !game.current.recipe)
          draft.shape = game.current.item
        notice = ''
        step = 0
        kind = 3
        history = []
        replaceDraft()
        break
      }
      case 'try':
      case 'retry':
        replaceDraft()
        page = 'trial'
        break
      case 'edit':
        replaceDraft()
        break
      case 'save': {
        shelf = 7
        scroll.reset('book7')
        saveDesign(data, draft)
        game.archive.write()
        draft = editToy = null
        page = 'book'
        game.sound.fx('charm')
        break
      }
      default: {
        if (page === 'book' && id.startsWith('mine-')) {
          const key = id.slice(5)
          if (findRecipe(data, key)) {
            code = key
            notice = ''
            page = 'show'
          }
          return
        }
        if (page === 'book' && id.startsWith('play-')) {
          openRecipe(findRecipe(data, id.slice(5)))
          return
        }
        if (id.startsWith('digit-') && page === 'enter') {
          const key = id.slice(6)
          if (key === '清空') code = ''
          else if (key === '删除') code = code.slice(0, -1)
          else if (
            legacy
              ? /^\d$/.test(key) && code.length < codeLimit
              : key.length === 1 && alphabet.includes(key) && code.length < 4
          )
            code += key
          notice = ''
          break
        }
        if (page === 'molds' && id.startsWith('shape-')) {
          changeShape(Number(id.slice(6)))
          break
        }
        if (id.startsWith('open')) {
          const i = Number(id.slice(4))
          if (regular.includes(i)) {
            game.open(i, null, data.got[i]?.starAt)
            page = 'play'
          }
          break
        }
        if (page !== 'edit') return
        notice = ''
        if (id === 'settings' || id === 'filling' || id === 'decorate') {
          step = id === 'settings' ? 1 : id === 'filling' ? 2 : 0
          return
        }
        if (id === 'sprinkle' || id === 'erase') {
          const before = cloneBits()
          if (id === 'erase') draft.bits = []
          else {
            if (kind === 9) kind = 3
            scatter(draft, kind)
          }
          if (before.length !== draft.bits.length) remember(before)
          else if (id === 'sprinkle') notice = '放满啦，可以先擦掉几颗'
        } else if (id === 'undo') {
          if (history.length) draft.bits = history.pop()
          else notice = '还没有可撤回的操作'
        } else {
          const [key, n] = id.split('-')
          if (key === 'bit') {
            kind = Number(n)
            return
          } else {
            draft[key] = Number(n)
            if (draft.feel && key === 'juice') draft.feel.juice = +n
            if (key === 'shell') {
              // Three legacy recipe positions. Keep the fourth in feel.
              draft.shell = shellIndex[+n]
              draft.feel = { ...editToy.settings, thick: +n }
            }
            if (draft.feel && key === 'tint') {
              draft.feel.a = -1
              draft.feel.b = -1
            }
            if (key === 'shape')
              draft.bits = draft.bits.filter(([x, y]) => placeable(draft.shape, x, y))
          }
        }
        replaceDraft()
      }
    }
  }
  function cloneBits() {
    return draft.bits.map((b) => b.slice())
  }
  function remember(before) {
    history.push(before)
    if (history.length > 32) history.shift()
  }
  function brush(p, end = false) {
    const a = painting
    if (!a || !p.inside) return
    const bits = draft.bits
    if (a.drag >= 0) {
      const old = bits[a.drag]
      const next = { shape: draft.shape, bits: bits.filter((_, i) => i !== a.drag) }
      notice = addBit(next, p.u, p.v, old[2])
      if (!notice) bits[a.drag] = next.bits.pop()
    } else {
      const dx = p.u - a.u,
        dy = p.v - a.v
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.035))
      for (let k = 1; k <= n; k++) {
        const x = a.u + (dx * k) / n,
          y = a.v + (dy * k) / n
        if (a.kind === 9) {
          const i = bits.findIndex(([u, v]) => dist(u, v, x, y) < 0.071)
          if (i >= 0) bits.splice(i, 1)
        } else {
          const msg = addBit(draft, x, y, a.kind)
          if (!msg) {
            notice = ''
            game.sound.one('touch', 0.47, 1.3)
          } else if (a.before.length === bits.length) notice = msg
        }
      }
    }
    a.u = p.u
    a.v = p.v
    editToy.rebind()
    if (end) {
      if (JSON.stringify(a.before) !== JSON.stringify(bits)) {
        remember(a.before)
        notice = ''
      }
      painting = null
    }
  }
  function input(type, p, id) {
    if (page === 'mix' && !mix.testing) {
      if (slider === id) {
        if (type === 'move' || type === 'up') mix.rgb(p)
        if (type === 'cancel' || type === 'up') {
          slider = null
          mix.refresh()
        }
        return
      }
      if (type === 'down' && mix.rgb(p)) {
        slider = id
        return
      }
    }
    if (slide.handle(type, p, id)) return
    const t = getToy()
    if (listing()) {
      if (type === 'down') {
        if (scroll.busy || press) return
        if (scroll.start(id, p, game.clock())) {
          const cmd = ui.command(p)
          press = cmd ? { id, p, cmd } : null
          return true
        }
      } else if (scroll.track(type, id, p, game.clock())) {
        press = null
        return true
      }
    }
    if (painting) {
      if (painting.id !== id) return
      if (type === 'cancel' || !p.inside) {
        draft.bits = painting.before
        painting = null
        replaceDraft()
        return
      }
      brush(p, type === 'up')
      return
    }
    if (type === 'cancel' || (!p.inside && !pointers.has(id))) {
      if (press?.id === id) press = null
      if (pointers.delete(id)) t.up(id, true)
      return
    }
    if (type === 'down') {
      if (pointers.size >= 2 || pointers.has(id)) return
      const cmd = ui.command(p)
      if (cmd === 'next' && !pointers.size && page === 'play' && !game.replay) {
        slide.start(id, p, true)
        return
      }
      if (cmd) {
        if (!pointers.size) press = { id, p, cmd }
        return
      }
      press = null
      if (!t) return
      if (page === 'edit') {
        if (step === 0 && Math.abs(p.u) < 0.47 && Math.abs(p.v) < 0.47) {
          const drag = kind === 9 ? -1 : t.findBit(p.u, p.v, 0.053)
          painting = { id, drag, before: cloneBits(), kind, u: p.u, v: p.v }
          if (drag < 0) brush(p)
        }
        return
      }
      if (t.down(id, p.u, p.v, p.radius)) {
        if (page === 'play' && !t.hand?.filmOnly) game.recordTouch()
        pointers.add(id)
      } else if (!pointers.size && page === 'play') {
        slide.start(id, p, false)
      }
      return
    }
    if (press?.id === id) {
      const start = press
      if (
        page === 'edit' &&
        start.cmd.startsWith('bit-') &&
        type === 'move' &&
        Math.abs(p.u) < 0.42 &&
        Math.abs(p.v) < 0.39
      ) {
        kind = Number(start.cmd.slice(4))
        press = null
        painting = { id, drag: -1, before: cloneBits(), kind, u: p.u, v: p.v }
        brush(p)
        return
      }
      if (type !== 'up') return
      press = null
      if (dist(start.p.x, start.p.y, p.x, p.y) < 16 && ui.command(p) === start.cmd) action(start.cmd)
      return
    }
    if (!pointers.has(id)) return
    if (type === 'move') {
      const rim = t.hand?.filmOnly
      t.move(id, p.u, p.v)
      if (page === 'play' && rim && t.hand && !t.hand.filmOnly) game.recordTouch()
    }
    if (type === 'up') {
      pointers.delete(id)
      if (t.hand?.b) t.move(id, p.u, p.v)
      t.up(id)
    }
  }
  function draw(t = getToy()) {
    const h = ui.H,
      data = game.archive.data
    ui.begin(!t ? 2 : toys[t.item].color)
    if (page === 'mix') return mix.draw()
    if (page === 'molds') return drawGrid(ui, game, true, draft, shelf, scroll)
    if (['show', 'enter'].includes(page))
      return drawCodes(ui, page, code, notice, legacy, findRecipe(data, code), scroll)
    if (page === 'book') {
      drawAlbum(ui, game, shelf, scroll)
      return
    }
    if (page === 'edit' || page === 'trial') {
      drawStudio(ui, t, draft, step, kind, notice, page === 'trial')
      return
    }
    const done = t.stage === 2,
      liked = isLiked(data, t)
    ui.text(t.title, 160, 23, t.title.length > 6 ? 24 : 28, ui.ink, 'center', 800, 302)
    const likeX = 293
    ui.disk(likeX, 69, 20, '#72401d21')
    ui.disk(likeX, 67, 20, '#fffcf4')
    ui.heart(likeX, 68, 12, liked ? '#fe2c55' : ui.ink, !liked)
    ui.hit('like', likeX - 22, 45, 44, 44)
    const strip = (id, x, w, on, label) => {
      ui.hit(id, x, 49, w, 36)
      ui.rect(x, 51, w, 36, 18, '#72401d21')
      ui.rect(x, 49, w, 36, 18, on ? '#fffcf4' : '#ecdec9')
      const col = on ? ui.ink : '#775f51'
      ui.text(label, x + w * 0.635, 67, 14, col, 'center', 700, w - 31)
      const a = x + 15,
        y = 67,
        c = ui.c
      if (id === 'mute') {
        c.beginPath()
        c.moveTo(a - 8, y - 3)
        c.lineTo(a - 5, y - 3)
        c.lineTo(a, y - 8)
        c.lineTo(a, y + 8)
        c.lineTo(a - 5, y + 3)
        c.lineTo(a - 8, y + 3)
        c.closePath()
        c.fillStyle = col
        c.fill()
        if (on)
          for (const r of [4, 8]) {
            c.beginPath()
            c.arc(a, y, r, -0.82, 0.82)
            c.strokeStyle = col
            c.lineWidth = 1.8
            c.stroke()
          }
        else {
          ui.line(a + 3, y - 3, a + 8, y + 3, col)
          ui.line(a + 3, y + 3, a + 8, y - 3, col)
        }
      } else if (id === 'vibration') {
        ui.rect(a - 4, y - 7, 8, 14, 2, '#ffffff00', col, 1.8)
        if (on)
          for (const k of [-1, 1]) {
            ui.line(a + 7 * k, y - 4, a + 7 * k, y + 4, col, 1.8)
            ui.line(a + 10 * k, y - 2, a + 10 * k, y + 2, col, 1.5)
          }
        else ui.line(a - 8, y + 7, a + 8, y - 7, col, 2)
      } else {
        ui.rect(a - 7, y - 7, 14, 15, 2, '#ffffff00', col, 1.8)
        ui.line(a - 7, y - 3, a + 7, y - 3, col, 1.6)
        if (t.bagged) ui.line(a - 4, y + 2, a + 4, y + 2, col, 2)
      }
    }
    strip('wrap', 5, 74, true, t.bagged ? '拆袋' : '装袋')
    strip('mute', 85, 86, !data.muted, data.muted ? '已静音' : '声音开')
    strip('vibration', 177, 88, data.haptics !== false, data.haptics === false ? '震动关' : '震动开')
    const packaged = t.bagged || t.recipe?.wrap === 1
    const size = Math.min(packaged ? 330 : 369, (h - 265) / (packaged ? 0.98 : 0.78))
    const discovery = desk.draw()
    ui.subject(t, 95 + (h - 268) * 0.5, size)
    if (t.reveal) {
      ui.spark(34, 22, 11, '#ee9422')
      ui.spark(286, 22, 11, '#ee9422')
    }
    ui.text(status(t, game.clock()), 160, h - 159, 20, ui.ink, 'center', 700, 303)
    ui.meter(t, h - 132)
    let sub = done
      ? t.recipe
        ? '配方已保留'
        : '捏爆 ' + (t.item === 4 ? data.egg : data.got[t.item]?.n || 1) + ' 次，已记入「捏过的」'
      : t.material.instant
        ? '轻点碎开  ·  划动刮碎  ·  再碾碎片'
        : t.material.custom
          ? t.material.feelHint
          : gestureHint
    if (t.item === 27 && !t.recipe && !done && t.caption) {
      const hint =
        t.wear.ballAt != null && game.clock() - t.wear.ballAt < 1200 ? '我的球呢？' : '长按加力'
      sub = '捏碎进度  ' + Math.floor(t.wear.total) + ' / ' + t.target + '  ·  ' + hint
    }
    if (t.bagged && !done && !t.progress) sub = '揉袋边听脆响  ·  往里推，隔袋捏'
    if (done && t.material.candies && (t.caption || t.hand?.b || t.hand?.travel))
      sub =
        (t.wear.sweets < 5 ? '点开' + candyNames[t.item - 27] : '全点开啦') +
        '  ' +
        t.wear.sweets +
        ' / 5'
    if (
      done &&
      t.item === 27 &&
      !t.recipe &&
      t.caption &&
      !t.hand?.b &&
      !t.hand?.travel &&
      t.wear.sweets < 5
    )
      sub = '「' + t.caption + '」'
    const mark = t.wear.secret
    if (mark) sub = '彩蛋  ·  ' + mark.name + '   查看收藏'
    else if (!done && t.progress > 0.06 && t.progress < 0.75)
      sub = '彩蛋线索  ·  ' + t.material.profile[4]
    else if (!done && t.progress >= 0.75) sub = '轻点  ·  长按  ·  划动'
    ui.text(discovery || game.archive.note || sub, 160, h - 111, 14, ui.hot, 'center', 700, 308)
    if (mark) ui.hit('stamp', 20, h - 124, 280, 28)
    ui.button('album', '收藏册', 4, h - 91, 99, 48, 'light')
    ui.button('tune', '调手感', 110, h - 91, 100, 48, done ? 'selected' : 'bold')
    ui.button('reset', '再捏一次', 217, h - 91, 99, 48, done ? 'bold' : 'light')
    if (game.hasNewKeepsake) {
      ui.disk(93, h - 84, 5.5, '#fff8e6')
      ui.disk(93, h - 84, 3.8, '#fe2c55')
    }
    const label = game.replay
      ? '回去继续捏'
      : slide.error
        ? '加载失败，点一下重试'
        : slide.waiting
          ? '正在加载…'
          : '空白处上滑上一只 · 下滑下一只'
    ui.text(label, 160, h - 18, 15)
    ui.hit(game.replay ? 'resume' : 'next', 4, h - 38, 312, 38)
  }
  return {
    get toy() {
      return getToy()
    },
    input,
    slide,
    // Only upload the 780 x 1680 paper if a visible value changed.
    // Toy deformation, foam and film still render every animation frame.
    paperState() {
      if (page !== 'play' || desk.active) return null
      const t = game.current,
        data = game.archive.data
      return [
        t.item,
        t.title,
        t.recipe?.shell,
        t.recipe?.wrap,
        t.shadowKey,
        t.bagged,
        t.stage === 2,
        t.reveal,
        t.progress,
        t.meterBars,
        status(t, game.clock()),
        isLiked(data, t),
        t.settings.flavor,
        t.settings.thick,
        t.settings.hard,
        t.wear.secret?.name,
        t.caption,
        t.caption ? Math.floor(t.wear.total) : 0,
        t.wear.sweets,
        t.material.candies && !!(t.hand?.b || t.hand?.travel),
        t.wear.ballAt != null && game.clock() - t.wear.ballAt < 1200,
        t.character && t.wear.vent,
        game.archive.note,
        data.muted,
        data.haptics,
        data.got[t.item]?.n,
        data.egg,
        collected(data).length,
        data.desk?.join(','),
        game.hasNewKeepsake,
        game.replay,
        slide.waiting,
        slide.error,
      ].join('|')
    },
    get deskActive() {
      return page === 'play' && desk.active
    },
    get canPrime() {
      return page === 'play'
    },
    get listOffset() {
      return listing() ? scroll.position : null
    },
    stepList(dt) {
      return listing() && scroll.tick(dt)
    },
    get scrolling() {
      return listing() && (scroll.moving || scroll.busy)
    },
    wheel(p, delta) {
      return listing() && scroll.wheel(p, delta)
    },
    draw,
    cancel,
    unmount() {
      cancel()
      page = 'play'
      draft = editToy = null
    },
  }
}
