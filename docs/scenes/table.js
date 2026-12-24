export const deskNames = ['流星糖', '猫爪印', '爱心泡泡']
export function deskMark(ui, id, x, y, scale, lit) {
  const c = ui.c
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.rotate(id === 1 ? 0.31 : -0.24)
  const ink = lit ? ['#eb9318', '#ae6141', '#da655b'][id] : '#a77043a3'
  if (id === 0) {
    ui.line(-17, 4, -6, 1, ink, 1.5)
    ui.line(-13, 7, -5, 4, ink, 1)
    ui.spark(1, 1, 11, '#9c623549')
    ui.spark(0, 0, 10, ink)
    ui.spark(-1, -2, 4, '#fff4cf')
    ui.spark(10, -8, 3, ink)
  } else if (id === 1) {
    ui.paw(0, 1.7, 10, '#85522543')
    ui.paw(0, 0, 10, ink)
    ui.disk(-2, 1, 1.6, '#fff2cf9f')
  } else {
    ui.disk(0, 0, 11, lit ? '#fa9b765a' : '#c4794533')
    ui.heart(0, 0, 7, ink)
    ui.disk(-4, -5, 1.9, '#fff9de')
    ui.disk(11, -9, 3, ink)
    ui.disk(10, -10, 1, '#fff8df')
  }
  c.restore()
}

export function tableSecrets(ui, game) {
  let until = 0
  function place() {
    const i = game.current.item % 3
    return [i, i === 1 ? 291 : 27, i === 2 ? ui.H - 204 : 112]
  }
  return {
    tap(p) {
      const [i, x, y] = place()
      if (!p.inside || Math.hypot(p.x - x, p.y - y) > 24) return false
      const data = game.archive.data
      if (!data.desk?.includes(i)) {
        data.desk = [...(data.desk || []), i]
        game.markDiscovery()
        game.archive.write()
      }
      until = game.clock() + 1450
      game.sound.one(['charm', 'touch', 'pop'][i], 0.62)
      return true
    },
    get active() {
      return until > 0
    },
    draw() {
      const [i, x, y] = place()
      const left = until - game.clock()
      if (left <= 0) until = 0
      const q = Math.max(0, 1 - left / 1450)
      const lit = game.archive.data.desk?.includes(i)
      if (until) {
        for (let j = 0; j < 7; j++) {
          const a = (j * 6.28) / 7 + q * 0.6,
            r = 13 + q * 48
          ui.spark(
            x + Math.cos(a) * r,
            y + Math.sin(a) * r - q * 15,
            5 * (1 - q),
            j % 2 ? '#fff9da' : '#e78622',
            a,
          )
        }
      }
      deskMark(ui, i, x, y, until ? 1 + 0.65 * Math.sin(Math.min(1, q * 3) * Math.PI) : 1, lit)
      return until
        ? '发现了' + deskNames[i] + '  ·  桌面彩蛋 ' + game.archive.data.desk.length + '/3'
        : ''
    },
  }
}
