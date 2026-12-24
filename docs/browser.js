// Only loaded by the browser edition. The optional station build uses its own SDK.
;(() => {
  const key = 'paji-squish:archive:1'
  const scene = new URLSearchParams(location.search).get('scene') === 'feed' ? 'feed' : 'detail'
  const safeArea = () => {
    const style = getComputedStyle(document.documentElement)
    const inset = (side) => (parseFloat(style.getPropertyValue('--safe-' + side)) || 0) + 8
    return {
      safeArea: {
        left: inset('left'),
        top: inset('top'),
        right: innerWidth - inset('right'),
        bottom: innerHeight - inset('bottom'),
      },
    }
  }
  const listeners = new Set()
  const current = () => ({ type: document.hidden ? 'hide' : 'show', visible: !document.hidden, scene })
  document.addEventListener('visibilitychange', () => {
    for (const fn of listeners) fn(current())
  })
  function buzz(ms, options) {
    if (!navigator.vibrate?.(ms)) options?.fail?.()
  }
  window.dy = {
    deferFeedReady: () => () => {
      document.documentElement.dataset.ready = scene
      document.querySelector('#loading')?.remove()
    },
    getSafeArea: safeArea,
    refreshSafeArea: safeArea,
    watchSafeArea(fn) {
      const resize = () => fn(safeArea())
      window.addEventListener('orientationchange', resize)
      return { unsubscribe: () => window.removeEventListener('orientationchange', resize) }
    },
    onLifecycleChange(fn) {
      listeners.add(fn)
      queueMicrotask(() => {
        if (listeners.has(fn)) fn(current())
      })
    },
    offLifecycleChange(fn) {
      listeners.delete(fn)
    },
    async loadArchive() {
      const archive = localStorage.getItem(key)
      return { ok: true, exist: archive !== null, archive }
    },
    async saveArchive(archive) {
      localStorage.setItem(key, archive)
      return { ok: true }
    },
    vibrateShort(options) {
      buzz(14, options)
    },
    vibrateLong(options) {
      buzz(42, options)
    },
  }
  const canvas = document.querySelector('#game')
  canvas.addEventListener('pointerdown', (e) => {
    if (canvas.hasPointerCapture(e.pointerId) || !e.buttons) return
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  const status = document.querySelector('#loading')
  const fail = () => {
    status.textContent = '载入未完成，请检查网络及浏览器的 WebGL 支持，再刷新试试。'
    status.setAttribute('role', 'alert')
  }
  if (location.protocol === 'file:') {
    status.textContent = '请在项目根目录运行 npm start，打开终端里显示的本地地址。'
  } else {
    window.addEventListener('error', fail, { once: true })
    window.addEventListener('unhandledrejection', fail, { once: true })
    // The in-game retry prompt must remain clickable if an asset cannot load.
    setTimeout(() => {
      if (status.isConnected && !status.hasAttribute('role')) status.remove()
    }, 12000)
  }
})()
