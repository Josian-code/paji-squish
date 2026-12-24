import recorded from './recorded.js'
import { rootFor } from './groups.js'
import { clamp, rnd } from './catalog.js'

// Short impacts keep their source between taps. Only the current toy's
// contact and final break are prepared, never the whole collection.
export function makeSound(host = dy) {
  const pool = [],
    shell = [{}, {}, {}],
    crumbs = [{}, {}],
    powder = [{}, {}, {}],
    contact = {},
    recent = {},
    delays = new Set()
  let dialogue = null
  const mainBreak = {},
    residue = {},
    charging = {}
  function schedulePart(track, key, gain, ms) {
    if (muted || blocked || !visible) return
    const timer = setTimeout(() => {
      delays.delete(timer)
      if (!muted && visible && !blocked) voice(key, gain, false, track)
    }, ms)
    delays.add(timer)
  }
  function speak(id, take, wait = 0) {
    if (!recorded.includes(id * 10 + take)) return
    if (muted || blocked || !visible) return
    const play = () => {
      if (muted || blocked || !visible) return
      try {
        const a = dialogue || (dialogue = new Audio())
        a.pause()
        a.src = rootFor(id) + 'assets/audio/line' + id + take + '.mp3'
        a.currentTime = 0
        a.volume = 0.79
        a.play()?.catch?.(() => {})
      } catch {}
    }
    if (!wait) return play()
    const timer = setTimeout(() => {
      delays.delete(timer)
      play()
    }, wait)
    delays.add(timer)
  }
  let current = 0,
    muted = false,
    blocked = false,
    visible = true
  let crumbIndex = 0,
    prepared = -1
  const itemSound = /^(echo|give|knead|ooze|pat|poke|pull|shatter|split|squish|tear|unfold)([0-9]+)$/
  function bind(lane, key) {
    const a = lane.audio || (lane.audio = new Audio())
    if (lane.key !== key) {
      const match = itemSound.exec(key)
      if (lane.key) a.pause()
      a.src = (match ? rootFor(+match[2]) : '') + 'assets/audio/' + key + '.mp3'
      lane.started = false
      lane.key = key
    }
    return a
  }
  function prepare(id) {
    if (prepared === id || blocked || muted || !visible) return
    try {
      for (let i = 0; i < 3; i++) bind(shell[i], 'snapCoat' + i)
      bind(crumbs[0], 'crackle')
      bind(crumbs[1], 'crackle')
      bind(contact, 'pat' + id)
      bind(mainBreak, 'shatter' + id)
      prepared = id
    } catch {}
  }
  function voice(key, v, loop = false, lane = null) {
    if (muted || blocked || !visible) return
    try {
      if (!lane) {
        if (key === 'crackle' && !loop) lane = crumbs[(crumbIndex ^= 1)]
        else if (key.startsWith('powder')) lane = powder[+key[6]]
        else {
          lane = pool[current] || (pool[current] = {})
          current = (current + 1) % 6
        }
      }
      const replay = lane.key === key
      const a = bind(lane, key)
      if (replay && lane.started) {
        a.pause()
        a.currentTime = 0
      }
      lane.started = true
      if (loop) a.loop = true
      a.volume = clamp(v * 0.9)
      a.play()?.catch?.(() => {})
      return a
    } catch {
      return null
    }
  }
  function one(key, v = 1, rate = 1, delay = 0) {
    if (muted || blocked || !visible) return
    // Pitch is baked into the three variants. Alternate adjacent taps.
    let i = rate < 0.92 ? 0 : rate > 1.1 ? 2 : rnd(3)
    if (recent[key] === i) i = (i + 1 + rnd(2)) % 3
    recent[key] = i
    if (!delay) {
      voice(key + i, v)
      return
    }
    const timer = setTimeout(() => {
      delays.delete(timer)
      voice(key + i, v)
    }, delay * 1000)
    delays.add(timer)
  }
  function fx(name) {
    one(name === 'charm' ? 'charm' : 'touch', 0.33)
  }
  // Bind the bank once. No global "current material" can leak across a trial or replay.
  function forItem(id) {
    let alt = rnd(2),
      cracked = 0,
      filled = 0,
      previous = ''
    const fracture = () => (cracked++ % 2 ? 'tear' : 'split')
    const centre = () => (filled++ % 2 ? 'squish' : 'ooze')
    const pet = () => ((alt ^= 1) ? 'pat' : 'poke')
    function note(event, level) {
      previous = event
      voice(event + id, level)
    }
    function contact(key, level = 1, rate = 1, delay = 0) {
      if (['bag', 'charm', 'seed', 'soda', 'fizz'].includes(key)) return one(key, level, rate, delay)
      // Fruit and decorative fillings have different membrane thicknesses.
      const event = ['squirt', 'snap', 'chip', 'crunch'].includes(key)
        ? fracture()
        : key === 'pop' || key === 'wet'
          ? centre()
          : pet()
      if (!delay) note(event, level)
      else {
        const t = setTimeout(() => {
          delays.delete(t)
          note(event, level)
        }, delay * 1000)
        delays.add(t)
      }
    }
    function trigger(name, p) {
      if (name === 'jam') {
        const carbon = p.core === 'soda'
        const ice = !p.mode && (id === 54 || id === 60 || p.core === 'ice')
        const tail = p.mode
          ? ['', 'crackle', 'burstPulp', 'burstJuice', 'burstJelly', 'melt', 'stretchEnd', 'shush'][
              p.mode
            ]
          : ice
            ? 'clink'
            : carbon
              ? 'stream'
              : p.dry
                ? 'crackle'
                : p.strand
                  ? 'stretchEnd'
                  : p.core === 'foam'
                    ? 'shush'
                    : 'melt'
        voice('shatter' + id, 0.84, false, mainBreak)
        schedulePart(residue, tail, carbon ? 0.74 : p.dry ? 0.64 : 0.47, carbon ? 125 : ice ? 170 : 216)
        if (ice && id === 54) schedulePart(residue, 'shush', 0.47, 805)
        if (p.split && !p.dry && p.strand) contact('pop', 0.57, 1, 0.37 * p.strand)
      } else if (name === 'split') note('split', 0.61)
      else if (name === 'relax') note(centre(), 0.14 + 0.23 * p)
      else if (name === 'charm') fx(name)
      else note(pet(), 0.4)
    }
    return {
      one: contact,
      fx: trigger,
      hushBeds,
      foley: (speed, pair, wet, soft, dry, bag, filmOnly, mode) =>
        foley(speed, pair, wet, soft, dry, bag, id, filmOnly, mode),
      strike(event, gain) {
        if (event === 'tap') note(pet(), gain)
        else if (event === 'split') note(fracture(), gain)
        else if (event === 'ooze') note(centre(), gain)
        else if (event === 'give' && previous === 'give') note(fracture(), gain)
        else note(event, gain)
      },
    }
  }
  // Two stable slots avoid allocating a map and key list on every move.
  const rubbing = {},
    filling = {}
  const timbres = ['', 'crackle', 'melt', 'stream', 'rollDrop', 'shush', 'stretchEnd', 'ventLong']
  function bed(lane, key, gain) {
    if (!key) {
      if (lane.active) lane.audio.pause()
      lane.active = false
      return
    }
    const level = Math.round(gain * 73) / 100
    if (!lane.active || lane.key !== key) {
      lane.active = !!voice(key, level / 0.9, true, lane)
    } else if (lane.level !== level) lane.audio.volume = level
    lane.level = level
  }
  function hushBeds() {
    bed(rubbing, null, 0)
    bed(filling, null, 0)
  }
  function foley(speed, pair, wet, soft, dry, bag, id, filmOnly, mode) {
    if (muted || blocked || !visible || filmOnly || speed < 0.04) return hushBeds()
    const amp = Math.min(0.6, Math.sqrt(speed) * 0.57) * (bag ? 0.79 : 1)
    bed(rubbing, (pair ? 'pull' : 'knead') + id, amp * (mode ? 0.49 : 1))
    bed(filling, timbres[mode], amp * (mode === 1 ? 0.91 : 0.52))
  }
  function silence() {
    for (const t of delays) clearTimeout(t)
    delays.clear()
    hushBeds()
    charging.audio?.pause()
    dialogue?.pause()
    mainBreak.audio?.pause()
    residue.audio?.pause()
    contact.audio?.pause()
    for (const bank of [shell, crumbs, powder, pool]) for (const lane of bank) lane.audio?.pause()
  }
  const interrupt = () => {
    blocked = true
    silence()
  }
  const resume = () => {
    blocked = false
  }
  host.onAudioInterruptionBegin?.(interrupt)
  host.onAudioInterruptionEnd?.(resume)
  return {
    fx,
    prepare,
    press(id, gain) {
      voice('pat' + id, gain, false, contact)
    },
    forItem,
    speak,
    wind() {
      voice('windup', 0.47, false, charging)
    },
    stopWind() {
      charging.audio?.pause()
    },
    detail(key, gain) {
      voice(key, gain)
    },
    coat(i, strength) {
      const key = 'snapCoat' + (i % 3)
      voice(key, strength, false, shell[i % 3])
    },
    air(long, gain) {
      voice(long ? 'ventLong' : 'ventShort', gain)
    },
    encounter(item, event, gain) {
      if (event === 'return' || event === 'open')
        voice((event === 'return' ? 'echo' : 'unfold') + item, gain)
      else one(event === 'pop' ? 'seed' : event, gain)
    },
    setMuted(v) {
      muted = !!v
      if (muted) silence()
    },
    setVisible(v) {
      visible = v
      if (!v) silence()
    },
    one,
    hushBeds,
    foley,
    silence,
    dispose() {
      visible = false
      silence()
      host.offAudioInterruptionBegin?.(interrupt)
      host.offAudioInterruptionEnd?.(resume)
    },
  }
}
