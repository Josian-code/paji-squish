import { candyNames } from '../characters.js'
import { toys, dist } from '../catalog.js'

export function createFeed(game, ui, next = () => game.next()) {
  let down = null
  function input(type, p, id) {
    if (type === 'down') {
      if (!p.inside || down) {
        down = null
        return
      }
      down = { id, start: game.clock(), p }
      const t = game.current
      if (t.stage !== 2 && t.hitTest(p.u, p.v)) t.grid.press(p.u, p.v, 0.52)
      return
    }
    if (!down || down.id !== id) return
    if (!p.inside || type === 'cancel' || dist(p.x, p.y, down.p.x, down.p.y) > 10) {
      down = null
      return
    }
    if (type !== 'up') return
    const click = down
    down = null
    if (game.clock() - click.start > 450) return
    const t = game.current
    if (t.stage === 2) {
      if (ui.command(p) === 'next') next()
      else if (ui.command(p) === 'again') game.restart()
      else if (t.material.candies && t.wear.sweets < 5) t.single(p.u, p.v, p.radius)
      else if (
        t.fizz?.find(p.u, p.v) ||
        t.encounter?.find(p.u, p.v) ||
        t.findBit(p.u, p.v, p.radius) >= 0
      )
        t.single(p.u, p.v, p.radius)
      else if (t.hitTest(p.u, p.v)) t.single(p.u, p.v, p.radius)
      else if (t.bagged) t.single(p.u, p.v, p.radius)
    } else {
      const { u, v, radius } = click.p
      const onToy = t.hitTest(u, v) || t.findBit(u, v, radius) >= 0
      if (t.single(u, v, radius) && onToy) game.recordTouch()
    }
  }
  function draw() {
    const t = game.current,
      h = ui.H,
      done = t.stage === 2
    ui.begin(toys[t.item].color)
    ui.brand(34)
    ui.subtitle(t.title, 82)
    const packaged = t.bagged || t.recipe?.wrap === 1
    const size = Math.min(packaged ? 324 : 369, (h - 156) / (packaged ? 1 : 0.8))
    ui.subject(t, 94 + (h - 189) * 0.5, size)
    if (done) {
      const label = t.material.candies
        ? t.wear.sweets === 5
          ? '5 / 5  点点碎块'
          : '点开' + candyNames[t.item - 27] + '  ' + t.wear.sweets + ' / 5'
        : t.recipe
          ? '啪叽！点点碎块'
          : '捏爆啦，已记入「捏过的」'
      ui.text(label, 160, h - 80, 18)
      ui.button('again', '再捏一次', 7, h - 64, 146, 48, 'bold')
      ui.button('next', '换一只', 162, h - 64, 150, 48, 'light', 'paw')
    } else if (t.item === 99 && !t.recipe) {
      const count = t.target - t.zones.left()
      ui.text(
        count ? '果冻弹键  ' + count + ' / ' + t.target : '点点果冻，听听琴声',
        160,
        h - 76,
        22,
        ui.hot,
      )
      ui.text(
        count ? '再点 ' + t.zones.left() + ' 下就捏爆啦' : '每一格都有不同的声音',
        160,
        h - 44,
        17,
      )
      ui.meter(t, h - 17)
    } else if (t.item === 27 && !t.recipe) {
      ui.text(t.caption || '点篮球，听回应', 160, h - 76, 21, ui.ink)
      ui.text('捏碎进度  ' + Math.floor(t.wear.total) + ' / ' + t.target, 160, h - 44, 17, ui.hot)
      ui.meter(t, h - 17)
    } else if (t.fruit) {
      ui.text('捏碎进度  ' + Math.floor(t.wear.total) + ' / ' + t.target, 160, h - 76, 24, ui.hot)
      ui.text('轻点果肉，听听破壳的声音', 160, h - 44, 17)
      ui.meter(t, h - 17)
    } else {
      const left = t.bits.length - t.wear.pop.length
      const label = left
        ? (t.bits.some((b) => b[2]) ? '点小料  ' : '点爆珠  ') +
          t.wear.pop.length +
          ' / ' +
          t.bits.length
        : t.bits.length
          ? t.bits.some((b) => b[2])
            ? '小料全破啦'
            : '爆珠全破啦'
          : '轻点，慢慢捏'
      ui.text(t.caption || label, 160, h - 76, 24, ui.hot)
      ui.text(
        left
          ? '一颗一声，试试点破它'
          : t.wear.opened
            ? t.crumb
              ? '酥壳裂开了，继续点'
              : '夹心冒出来了，继续点'
            : '点点' + (t.item === 0 ? '大肉垫' : '外皮') + '，慢慢敲开',
        160,
        h - 44,
        17,
      )
      ui.meter(t, h - 17)
    }
  }
  return {
    get toy() {
      return game.current
    },
    input,
    draw,
    cancel() {
      down = null
      game.current.cancel()
    },
  }
}
