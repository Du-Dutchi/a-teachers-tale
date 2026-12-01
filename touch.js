// On-screen controls for phones and tablets. They press the same keys as a keyboard
// (arrows, Space, Escape, M), so walking, talking, lessons and menus all work unchanged.
;(() => {
  'use strict'
  const pad = document.getElementById('pad')
  if (!pad) return
  const send = (type, key) => document.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }))
  const capture = (el, e) => { try { el.setPointerCapture(e.pointerId) } catch { /* not every pointer can be captured */ } }

  // Show the controls on touch screens, and as soon as anyone touches the screen.
  const showControls = () => {
    document.body.classList.add('touch')
    // the start screen talks about the on-screen controls instead of keys
    const sub = document.querySelector('.start-sub')
    const keys = document.querySelector('.start-keys')
    if (sub) sub.textContent = 'Tap to play'
    if (keys) keys.textContent = 'D-pad to walk · A to talk · B for the menu'
  }
  if (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) showControls()
  window.addEventListener('touchstart', showControls, { once: true, passive: true })

  // The D-pad reads the direction from where the thumb is relative to its centre,
  // so sliding a thumb round the pad changes direction without lifting it.
  const dpad = pad.querySelector('.dpad')
  const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }
  let held = null
  function hold(dir) {
    if (dir === held) return
    if (held) send('keyup', KEYS[held])
    held = dir
    if (dir) send('keydown', KEYS[dir])
    dpad.dataset.dir = dir || ''
  }
  function dirAt(e) {
    const r = dpad.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    if (Math.hypot(dx, dy) < r.width * 0.12) return held // the middle keeps the current direction
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
  }
  let dpadPointer = null
  dpad.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    dpadPointer = e.pointerId
    capture(dpad, e)
    hold(dirAt(e))
  })
  dpad.addEventListener('pointermove', (e) => { if (e.pointerId === dpadPointer) hold(dirAt(e)) })
  const letGo = (e) => {
    if (e.pointerId !== dpadPointer) return
    dpadPointer = null
    hold(null)
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) dpad.addEventListener(type, letGo)

  // The A, B and mute buttons: press on touch, release on lift.
  for (const button of pad.querySelectorAll('[data-key]')) {
    const key = button.dataset.key
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      capture(button, e)
      button.classList.add('down')
      send('keydown', key)
    })
    const release = () => {
      if (!button.classList.contains('down')) return
      button.classList.remove('down')
      send('keyup', key)
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release)
  }

  // A long press on the controls shouldn't bring up the phone's copy menu.
  pad.addEventListener('contextmenu', (e) => e.preventDefault())
  // If the page loses focus mid-press, let go of everything.
  window.addEventListener('blur', () => hold(null))
})()
