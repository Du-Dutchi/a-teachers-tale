// A test helper that plays the game with real key presses. Not part of the game:
// load it from the browser console to drive Daisy around while testing.
window.bot = (() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const send = (type, key) => document.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }))
  const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  const S = () => world.state
  const P = () => world.state.player
  const tap = async (key) => { send('keydown', key); await sleep(30); send('keyup', key); await sleep(50) }
  async function until(f, ms = 15000) {
    const t0 = Date.now()
    while (!f()) {
      if (Date.now() - t0 > ms) throw new Error('timed out waiting for ' + f)
      await sleep(25)
    }
  }
  const dialogOpen = () => !document.getElementById('dialogue').hidden
  const options = () => [...document.querySelectorAll('#dialogue .choices li')].map((l) => l.textContent)

  async function step(dir) {
    const p = P()
    send('keydown', KEY[dir])
    await until(() => p.moving || S().warp, 600).catch(() => {})
    send('keyup', KEY[dir])
    await until(() => !p.moving)
    await sleep(30)
    await until(() => !S().warp)
  }

  // Shortest route on this map; doors only as the destination.
  function route(tx, ty) {
    const p = P()
    const seen = new Map([[`${p.x},${p.y}`, null]])
    const q = [[p.x, p.y]]
    while (q.length) {
      const [x, y] = q.shift()
      if (x === tx && y === ty) {
        const dirs = []
        let k = `${x},${y}`
        while (seen.get(k)) { const [prev, d] = seen.get(k); dirs.unshift(d); k = prev }
        return dirs
      }
      for (const [d, [dx, dy]] of Object.entries(D)) {
        const nx = x + dx
        const ny = y + dy
        const k = `${nx},${ny}`
        const target = nx === tx && ny === ty
        if (seen.has(k) || (!target && (world.blocked(nx, ny) || world.doorAt(nx, ny)))) continue
        seen.set(k, [`${x},${y}`, d])
        q.push([nx, ny])
      }
    }
    return null
  }

  async function goTo(tx, ty) {
    const map = S().mapId
    for (let i = 0; i < 100; i++) {
      const p = P()
      if ((p.x === tx && p.y === ty) || S().mapId !== map) return
      const r = route(tx, ty)
      if (!r) throw new Error(`no route to ${tx},${ty} on ${map}`)
      await step(r[0])
    }
  }

  async function face(dir) {
    if (P().dir !== dir) await tap(KEY[dir])
    await sleep(150)
  }

  // Press through lines until a question shows its choices.
  async function toChoice() {
    for (let i = 0; i < 30; i++) {
      await until(dialogOpen)
      await sleep(60)
      if (options().length) return
      await tap(' ')
    }
    throw new Error('no choice appeared')
  }

  async function choose(label) {
    await toChoice()
    const i = options().findIndex((o) => o.startsWith(label))
    if (i < 0) throw new Error(`no option "${label}" in ${options().join(' / ')}`)
    for (let k = 0; k < i; k++) await tap('ArrowDown')
    await tap(' ')
  }

  // Read and close every line until Daisy is free again; returns what was said.
  async function finish() {
    const said = []
    for (let i = 0; i < 40 && S().busy; i++) {
      if (dialogOpen()) {
        await sleep(60)
        await tap(' ') // finish typing
        said.push(document.querySelector('#dialogue .text').textContent)
        await tap(' ') // next line
      } else await sleep(100)
    }
    return said
  }

  // Play a lesson with every key `offset` seconds late (0.08 = Good, no timing bonus).
  async function play(offset = 0.08) {
    await until(() => daisy.run)
    const r = daisy.run
    r.lesson.pattern.forEach((d, i) => {
      if (d === 'rest') return
      setTimeout(() => send('keydown', KEY[d]), (r.r0 + r.at[i] * r.beat + offset + daisy.calibration - daisy.heard()) * 1000)
    })
    await until(() => !document.getElementById('results').hidden, 60000)
    const coins = document.getElementById('r-coins').textContent
    await tap('Enter')
    return coins
  }

  async function teach(x, y, dir, offset) {
    await goTo(x, y)
    await face(dir)
    await tap(' ')
    await choose('Let’s begin')
    const coins = await play(offset)
    const said = await finish()
    return { coins, said }
  }

  async function use(x, y, dir) {
    await goTo(x, y)
    await face(dir)
    await tap(' ')
  }

  const status = () => {
    const s = S()
    const e = world.eddie
    return { map: s.mapId, at: [s.player.x, s.player.y], coins: s.coins, treats: s.items.treat, passed: [...s.passed], stars: [...s.stars], gates: [...s.gates], eddie: `${e.mode} on ${e.map} happy=${e.happy}` }
  }

  return { sleep, tap, until, step, goTo, face, toChoice, choose, finish, play, teach, use, status }
})()
