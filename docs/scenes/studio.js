import { thumbnail } from '../garnish.js'
import { shells } from '../feel.js'
import { options } from '../catalog.js'

export const gestureHint = '轻点揉搓  ·  长按压爆  ·  双指拉、捏、拧'
export function pairHint(hand) {
  if (hand.ratio > 0.72) return hand.pinch ? '快捏爆啦' : '快拉断啦'
  if (Math.abs(hand.angle) > 0.4) return '继续拧，看看会怎样'
  return '往外拉、往中间捏，或转一转'
}

export function drawStudio(ui, t, r, step, kind, notice, trial) {
  const { H, ink, hot, text, button, hit, rect } = ui
  const footer = H - 84
  const cream = '#fffaf0'
  if (trial) {
    text('试捏', 9, 24, 23, ink, 'left')
    text(t.title, 311, 24, 16, hot, 'right', 700, 220)
    const y = footer - 60
    ui.subject(
      t,
      (y + 32) / 2,
      Math.min(t.bagged ? 330 : 365, (y - 70) / (r.wrap ? 0.98 : 0.84)),
      false,
    )
    const left = t.bits.length - t.wear.pop.length
    text(
      t.caption
        ? '「' + t.caption + '」'
        : t.stage === 2
          ? '捏爆啦，配方还在'
          : t.hand?.b
            ? pairHint(t.hand)
            : left
              ? '戳破小料  ' + t.wear.pop.length + ' / ' + t.bits.length + '  ·  双指拉开'
              : t.material.instant
                ? '轻点碎开，划动刮碎'
                : gestureHint,
      160,
      y + 4,
      15,
      ink,
    )
    ui.meter(t, y + 30)
    button('edit', '继续改', 7, footer, 81, 44)
    button('retry', '再试一次', 94, footer, 98, 44, 'selected')
    button('save', '保存作品', 198, footer, 115, 44, 'bold')
    return
  }

  text('做捏捏', 8, 24, 23, ink, 'left')
  text(options.shape[r.shape], 217, 24, 16, hot, 'right', 700, 125)
  button('molds', '换造型', 226, 6, 87, 36)
  const panel = footer - 194
  const tabs = panel - 48
  const size = Math.min(t.bagged ? 330 : 365, (tabs - 64) / (r.wrap ? 0.98 : 0.84))
  ui.subject(t, (tabs + 44) / 2, size, false)

  rect(6, tabs, 308, 40, 20, '#7741201c')
  const pages = [
    ['decorate', '小料点缀'],
    ['settings', '外皮手感'],
    ['filling', '夹心包装'],
  ]
  pages.forEach(([id, label], i) => {
    const x = 7 + i * 102
    if (i === step) rect(x + 2, tabs + 3, 98, 34, 17, ink)
    text(label, x + 51, tabs + 20, 15, i === step ? cream : ink)
    hit(id, x, tabs, 102, 40)
  })
  rect(6, panel, 308, 184, 16, '#fffaf0e8')
  function option(id, label, x, y, w, active = false, tone = ink) {
    rect(x, y, w, 34, 10, active ? '#ffdf80' : '#f3e4d1', active ? ink : null, 1.5)
    text(label, x + w / 2, y + 17, 14, tone, 'center', 700, w - 5)
    hit(id, x, y, w, 34)
  }
  if (step === 0) {
    const label = kind === 9 ? '在模型上划动，擦掉小料' : '轻点放置，划动撒料，按住拖移'
    text(notice || label, 16, panel + 16, 12, notice ? hot : ink, 'left', 700, 230)
    text(r.bits.length + ' / 16', 302, panel + 16, 13, hot, 'right')
    for (let i = 0; i < 10; i++) {
      const x = 12 + (i % 5) * 60,
        y = panel + 31 + Math.floor(i / 5) * 53
      const active = i === kind
      rect(x, y, 56, 49, 10, active ? '#ffdf80' : '#f6ebdc', active ? ink : null, 1.5)
      if (i === 9) {
        ui.line(x + 21, y + 20, x + 34, y + 9, '#f59595', 11)
        ui.line(x + 19, y + 22, x + 24, y + 18, '#ad635b', 11)
        ui.line(x + 16, y + 28, x + 39, y + 28, ink, 1.5)
      } else thumbnail(ui.c, ui.images.garnishes, i, x + 28, y + 16, 33)
      text(options.bit[i] || '橡皮', x + 28, y + 39, 11.5, ink)
      hit('bit-' + i, x, y, 56, 49)
    }
    option('sprinkle', '撒一把', 12, panel + 142, 96)
    option('undo', '撤回', 112, panel + 142, 96)
    option('erase', '清空', 212, panel + 142, 96, false, hot)
  } else {
    const customColor = t.settings.a >= 0 || t.settings.b >= 0
    const rows =
      step === 1
        ? [
            ['shell', '脆皮'],
            ['rule', '偏好'],
          ]
        : []
    if (step === 1 && !t.crumb && !t.material.custom) rows.push(['thread', '拉丝'])
    if (step === 2) {
      if (!t.crumb) rows.push(['tint', '馅色'], ['juice', '馅量'])
      rows.push(['wrap', '包装'])
      if (r.shape === 0) rows.push(['star', '藏星'])
    }
    const note = t.crumb
      ? '纯脆没有夹心，可在调手感里更换材质'
      : step === 1
        ? t.material.custom
          ? '拉丝效果随所选材质变化'
          : '软硬和材质可在下方调手感里调整'
        : customColor
          ? '已用自定色，选馅色会替换它'
          : t.material.label + ' · 在调手感里换夹心'
    const four = rows.length === 4
    if (!four) text(note, 160, panel + 21, 12, hot, 'center', 700, 287)
    const pitch = four ? 44 : 46
    const first = panel + (four ? 9 : 44 + (3 - rows.length) * 23)
    rows.forEach(([key, title], i) => {
      const y = first + i * pitch
      text(title, 16, y + 17, 14, ink, 'left')
      const list = key === 'shell' ? shells : options[key]
      const selected = key === 'shell' ? t.settings.thick : key === 'tint' && customColor ? -1 : r[key]
      const w = 254 / list.length
      list.forEach((v, j) => option(key + '-' + j, v, 57 + j * w, y, w - 5, j === selected))
    })
  }
  button('cancel', '取消', 7, footer, 55, 44)
  button('tune', '调手感', 68, footer, 77, 44)
  button('try', '试捏', 151, footer, 61, 44, 'selected')
  button('save', '保存作品', 218, footer, 95, 44, 'bold')
}
