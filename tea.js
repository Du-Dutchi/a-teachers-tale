// The golden tea set viewer: a window with a 3D model of the parts Pauly has put together so
// far, which the player can turn around (drag, or the arrow keys / D-pad). Uses Three.js, loaded
// the first time the window opens.
const TeaSet = (() => {
  'use strict'
  const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'

  const box = document.getElementById('teaset')
  const canvas = document.getElementById('tea-canvas')
  const list = document.getElementById('tea-parts')
  const note = document.getElementById('tea-note')

  let loading = null
  function loadThree() {
    if (window.THREE) return Promise.resolve()
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const s = document.createElement('script')
        s.src = THREE_URL
        s.onload = resolve
        s.onerror = () => { loading = null; reject(new Error('could not load the 3D library')) }
        document.head.append(s)
      })
    }
    return loading
  }

  // ---------- the model ----------
  // Sizes are in teapot units: the body is about 1 wide and sits on y = 0.
  function buildModel(given) {
    const T3 = window.THREE
    const gold = new T3.MeshPhongMaterial({ color: 0xe0a828, specular: 0xfff0b0, shininess: 90, emissive: 0x2e1c00, side: T3.DoubleSide })
    const deep = new T3.MeshPhongMaterial({ color: 0xb88418, specular: 0xffe090, shininess: 70, emissive: 0x201200, side: T3.DoubleSide })
    const lathe = (pts, material) => new T3.Mesh(new T3.LatheGeometry(pts.map(([x, y]) => new T3.Vector2(x, y)), 64), material)
    const tube = (pts, radius, material) =>
      new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(([x, y, z]) => new T3.Vector3(x, y, z))), 48, radius, 16, false), material)
    const group = new T3.Group()
    const has = (id) => given.includes(id)

    if (has('body')) {
      // a round belly with a foot ring, open at the top until the lid arrives
      group.add(lathe([[0, 0.02], [0.42, 0.02], [0.46, 0.08], [0.62, 0.1], [0.86, 0.24], [1.0, 0.5], [0.98, 0.72], [0.86, 0.94], [0.66, 1.1], [0.52, 1.16], [0.52, 1.22], [0.46, 1.22]], gold))
      const band = new T3.Mesh(new T3.TorusGeometry(0.985, 0.03, 12, 96), deep)
      band.rotation.x = Math.PI / 2
      band.position.y = 0.58
      group.add(band)
    }
    if (has('spout')) {
      group.add(tube([[0.82, 0.42, 0], [1.18, 0.5, 0], [1.4, 0.8, 0], [1.62, 1.12, 0]], 0.1, gold))
      const tip = new T3.Mesh(new T3.TorusGeometry(0.1, 0.03, 10, 24), deep)
      tip.position.set(1.62, 1.12, 0)
      tip.rotation.set(Math.PI / 2, 0, -0.7)
      group.add(tip)
    }
    if (has('handle')) {
      group.add(tube([[-0.9, 0.98, 0], [-1.35, 1.06, 0], [-1.58, 0.72, 0], [-1.42, 0.36, 0], [-0.94, 0.3, 0]], 0.08, gold))
    }
    if (has('lid')) {
      group.add(lathe([[0, 1.5], [0.18, 1.46], [0.36, 1.38], [0.5, 1.28], [0.58, 1.22], [0.58, 1.19], [0.48, 1.19]], gold))
      const knob = new T3.Mesh(new T3.SphereGeometry(0.11, 24, 16), deep)
      knob.position.y = 1.58
      group.add(knob)
    }
    if (has('tray')) {
      const tray = new T3.Mesh(new T3.CylinderGeometry(2.1, 2.0, 0.06, 72), gold)
      tray.position.y = -0.04
      group.add(tray)
      const rim = new T3.Mesh(new T3.TorusGeometry(2.08, 0.05, 12, 96), deep)
      rim.rotation.x = Math.PI / 2
      group.add(rim)
      for (const [x, z, turn] of [[1.45, 0.95, 0.4], [-1.35, 1.05, 2.6]]) {
        const cup = lathe([[0, 0.02], [0.2, 0.02], [0.24, 0.06], [0.3, 0.3], [0.33, 0.4], [0.3, 0.4], [0.26, 0.1], [0, 0.1]], gold)
        cup.position.set(x, 0, z)
        const handle = new T3.Mesh(new T3.TorusGeometry(0.09, 0.025, 8, 24, Math.PI), deep)
        handle.position.set(0.32, 0.22, 0)
        handle.rotation.z = -Math.PI / 2
        cup.add(handle)
        cup.rotation.y = turn
        group.add(cup)
      }
    }
    group.position.y = -0.55
    return group
  }

  // ---------- the window ----------
  let view = null // { renderer, scene, camera, model, raf, ... } while it's open
  let resolveClose = null

  function draw(time) {
    if (!view) return
    const dt = Math.min(0.05, (time - (view.last || time)) / 1000)
    view.last = time
    // keys held turn the model; left alone for a moment, it turns slowly by itself
    const k = view.keys
    if (k.ArrowLeft) view.yaw -= dt * 2.2
    if (k.ArrowRight) view.yaw += dt * 2.2
    if (k.ArrowUp) view.pitch -= dt * 1.4
    if (k.ArrowDown) view.pitch += dt * 1.4
    view.pitch = Math.max(-0.25, Math.min(0.95, view.pitch))
    const busy = view.drag || k.ArrowLeft || k.ArrowRight || k.ArrowUp || k.ArrowDown
    view.idle = busy ? 0 : view.idle + dt
    if (view.idle > 1.5) view.yaw += dt * 0.5
    view.model.rotation.set(view.pitch, view.yaw, 0)
    fit()
    view.renderer.render(view.scene, view.camera)
    view.raf = requestAnimationFrame(draw)
  }

  function fit() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h || (w === view.w && h === view.h)) return
    view.w = w
    view.h = h
    view.renderer.setSize(w, h, false)
    view.camera.aspect = w / h
    view.camera.updateProjectionMatrix()
  }

  function renderList(given) {
    list.innerHTML = ''
    for (const part of TEA_SET.parts) {
      const li = document.createElement('li')
      const got = given.includes(part.id)
      li.className = got ? 'got' : ''
      li.textContent = got ? `✓ ${part.name}` : `? ${part.village}`
      list.append(li)
    }
  }

  // Open the window; resolves when the player closes it.
  async function open(given) {
    box.hidden = false
    renderList(given)
    note.textContent = 'Loading…'
    const closed = new Promise((resolve) => { resolveClose = resolve })
    try {
      await loadThree()
      if (box.hidden) return closed // closed while loading
      const T3 = window.THREE
      const renderer = new T3.WebGLRenderer({ canvas, antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
      const scene = new T3.Scene()
      const camera = new T3.PerspectiveCamera(34, 1, 0.1, 50)
      camera.position.set(0, 1.4, 6.4)
      camera.lookAt(0, 0.15, 0)
      scene.add(new T3.AmbientLight(0xfff4e0, 0.5))
      const key = new T3.DirectionalLight(0xffffff, 0.95)
      key.position.set(3, 5, 4)
      scene.add(key)
      const fill = new T3.DirectionalLight(0xffd8a0, 0.45)
      fill.position.set(-4, 2, -2)
      scene.add(fill)
      const rim = new T3.PointLight(0xfff0c0, 0.6)
      rim.position.set(0, 3, -4)
      scene.add(rim)
      const model = buildModel(given)
      scene.add(model)
      view = { renderer, scene, camera, model, yaw: 0.6, pitch: 0.3, idle: 0, keys: {}, drag: null }
      note.textContent = 'Drag to turn it, or use the arrow keys · Space or Esc to close'
      view.raf = requestAnimationFrame(draw)
    } catch {
      note.textContent = 'The 3D view needs an internet connection. Space or Esc to close.'
    }
    return closed
  }

  function close() {
    if (box.hidden) return
    box.hidden = true
    if (view) {
      cancelAnimationFrame(view.raf)
      view.scene.traverse((o) => { if (o.geometry) o.geometry.dispose() })
      view.renderer.dispose()
      view = null
    }
    const done = resolveClose
    resolveClose = null
    if (done) done()
  }

  // ---------- controls ----------
  canvas.addEventListener('pointerdown', (e) => {
    if (!view) return
    view.drag = { x: e.clientX, y: e.clientY }
    try { canvas.setPointerCapture(e.pointerId) } catch { /* fine without */ }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!view || !view.drag) return
    view.yaw += (e.clientX - view.drag.x) * 0.012
    view.pitch += (e.clientY - view.drag.y) * 0.008
    view.drag = { x: e.clientX, y: e.clientY }
  })
  const endDrag = () => { if (view) view.drag = null }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, endDrag)
  document.getElementById('tea-close').addEventListener('click', close)

  // While the window is open it takes every key, so the game behind it doesn't react
  // (the Space that closes it mustn't also start a new conversation).
  document.addEventListener('keydown', (e) => {
    if (box.hidden) return
    e.stopImmediatePropagation()
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); close(); return }
    if (view && e.key.startsWith('Arrow')) { e.preventDefault(); view.keys[e.key] = true }
  })
  document.addEventListener('keyup', (e) => { if (view) view.keys[e.key] = false })

  return { open, close, get isOpen() { return !box.hidden } }
})()
