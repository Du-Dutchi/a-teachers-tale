// The world: walking, doors, talking, Eddie, the shop, and sending Daisy into lessons.
// What's in the world (maps, furniture, people, Eddie, the shop) comes from world-data.js.
;(() => {
  'use strict'

  const T = Art.T
  const VIEW_W = 256 // the classic 16-bit console screen
  const VIEW_H = 224
  const SPEED = 5.5 // tiles per second
  const EDDIE_RUN = 8 // Eddie's speed when he runs home
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' }
  const KEY_DIR = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }
  const CONFIRM = new Set([' ', 'Enter', 'z', 'e'])
  const dirOf = (dx, dy) => (dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : dy < 0 ? 'up' : null)

  const canvas = document.getElementById('screen')
  canvas.width = VIEW_W
  canvas.height = VIEW_H
  const g = canvas.getContext('2d')
  g.imageSmoothingEnabled = false

  const state = {
    mapId: null,
    player: { x: START.x, y: START.y, dir: START.dir, moving: null, step: 0, turnHold: 0 },
    coins: 0,
    items: { treat: 0, chocolate: 0 },
    passed: new Set(), // lesson ids passed at least once: each pupil's notebook
    tried: new Set(), // lesson ids started, for the practice chalkboard
    stars: new Set(), // star ids earned
    gates: new Set(), // gate ids paid for
    noticesRead: 0, // how many noticeboard notes Daisy has read
    best: {}, // lesson id -> { score, total, perfect }: the best Daisy has done, and any perfect lesson
    tea: { held: [], given: [] }, // golden tea set pieces Daisy is carrying, and ones Pauly has fitted
    busy: false, // a conversation, menu or lesson is running
    warp: null,
    time: 0,
    cam: null, // where the camera is, in pixels; it glides toward its target
  }
  const people = PEOPLE.map((p) => ({ dir: 'down', ...p }))
  const lessonById = (id) => LESSONS.find((l) => l.id === id)

  // ---------- maps ----------
  const map = () => MAPS[state.mapId]
  function tileIn(m, x, y) {
    const rows = m.tiles
    if (y < 0 || y >= rows.length || x < 0 || x >= rows[0].length) return null
    return rows[y][x]
  }
  const tileAt = (x, y) => tileIn(map(), x, y)
  const covers = (f, x, y) => x >= f.x && x < f.x + (f.w || 1) && y >= f.y && y < f.y + (f.h || 1)
  const isSolid = (f) => {
    if (f.gate && state.gates.has(f.gate)) return false // an opened gate lets Daisy through
    if (f.tall) return false // tall things (a torii) are walked under; only their `blocks` tiles stop you
    return (f.solid ?? Art.FURNITURE[f.kind]?.solid ?? true) !== false
  }
  const blockedBy = (f, x, y) => (f.blocks || []).some(([dx, dy]) => f.x + dx === x && f.y + dy === y)
  function furnitureAt(x, y) {
    const all = (map().furniture || []).filter((f) => covers(f, x, y))
    return all.find((f) => f.say || f.action) || all[all.length - 1] || null
  }
  const doorIn = (m, x, y) => (m.doors || []).find((d) => d.x === x && d.y === y)
  const doorAt = (x, y) => doorIn(map(), x, y)
  // Some people only turn up once Daisy has enough stars; Chapter 2's once she's sailed there.
  const present = (p) => (!p.chapter || state.voyaged) && (!p.stars || state.stars.size >= p.stars)
  const personAt = (x, y) => people.find((p) => p.map === state.mapId && present(p) && p.x === x && p.y === y)

  // Can anyone stand here (ignoring people)?
  function passable(m, x, y) {
    const t = tileIn(m, x, y)
    if (t === null) return false
    if (doorIn(m, x, y)) return true
    if (Art.SOLID_TILES.has(t)) return false
    return !(m.furniture || []).some((f) => (isSolid(f) && covers(f, x, y)) || blockedBy(f, x, y))
  }

  function blocked(x, y) {
    if (!passable(map(), x, y)) return true
    if (personAt(x, y)) return true
    if (villagerAt(x, y)) return true
    if (paulyAt(x, y)) return true
    // Eddie only gets in the way while he's lying on his mat.
    return eddie.mode === 'mat' && eddieHere() && eddie.x === x && eddie.y === y
  }

  // ---------- Eddie ----------
  const eddie = {
    map: EDDIE.home.map, x: EDDIE.home.x, y: EDDIE.home.y, dir: 'down',
    mode: 'mat', // 'mat' (at home), 'follow' (with Daisy) or 'home' (running back)
    moving: null, route: [], toDoor: false, happy: 0, step: 0,
  }
  const eddieHere = () => eddie.map === state.mapId
  const eddieWithDaisy = () => eddie.mode === 'follow' && eddieHere()
  const eddieUnderDaisy = () => eddieHere() && eddie.x === state.player.x && eddie.y === state.player.y

  function eddieToMat() {
    Object.assign(eddie, { map: EDDIE.home.map, x: EDDIE.home.x, y: EDDIE.home.y, dir: 'down', mode: 'mat', moving: null, route: [] })
  }

  function eddieStep(nx, ny, speed) {
    eddie.dir = dirOf(nx - eddie.x, ny - eddie.y) || eddie.dir
    eddie.moving = { fx: eddie.x, fy: eddie.y, t: 0, speed }
    eddie.x = nx
    eddie.y = ny
  }

  // The first door on the way home from a map (searching across maps), or null if already home.
  function nextDoorHome(fromMap) {
    if (fromMap === EDDIE.home.map) return null
    const queue = [[fromMap, null]]
    const seen = new Set([fromMap])
    while (queue.length) {
      const [id, first] = queue.shift()
      for (const d of MAPS[id].doors || []) {
        if (seen.has(d.to)) continue
        const via = first || d
        if (d.to === EDDIE.home.map) return via
        seen.add(d.to)
        queue.push([d.to, via])
      }
    }
    return null
  }

  // The shortest walk between two tiles on one map, as a list of [x, y] steps.
  function findPath(m, sx, sy, tx, ty) {
    const key = (x, y) => `${x},${y}`
    const from = new Map([[key(sx, sy), null]])
    const queue = [[sx, sy]]
    while (queue.length) {
      const [x, y] = queue.shift()
      if (x === tx && y === ty) {
        const steps = []
        let k = key(x, y)
        while (from.get(k)) {
          steps.unshift(k.split(',').map(Number))
          k = from.get(k)
        }
        return steps
      }
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = x + dx
        const ny = y + dy
        if (from.has(key(nx, ny)) || !passable(m, nx, ny)) continue
        from.set(key(nx, ny), key(x, y))
        queue.push([nx, ny])
      }
    }
    return null
  }

  function sendEddieHome() {
    const door = nextDoorHome(eddie.map)
    // across the sea there's no road home: he hops on the next boat and is on his mat when Daisy gets back
    if (!door && eddie.map !== EDDIE.home.map) return eddieToMat()
    const [gx, gy] = door ? [door.x, door.y] : [EDDIE.home.x, EDDIE.home.y]
    const route = findPath(MAPS[eddie.map], eddie.x, eddie.y, gx, gy)
    if (!route) return eddieToMat()
    Object.assign(eddie, { mode: 'home', route, toDoor: !!door })
  }

  function updateEddie(dt) {
    // Off chasing rabbits: he turns up on his mat once his wild time is over.
    if (eddie.mode === 'wild') {
      eddie.wildLeft -= dt
      if (eddie.wildLeft <= 0) {
        eddieToMat()
        toast(RABBIT.back)
        save()
      }
      return
    }
    // Daisy left while he was running home: he's made it back on his own.
    if (eddie.mode === 'home' && !eddieHere()) eddieToMat()
    if (eddie.moving) {
      eddie.moving.t += dt * eddie.moving.speed
      if (eddie.moving.t >= 1) {
        eddie.moving = null
        eddie.step++
      }
    }
    if (eddie.mode === 'home' && !eddie.moving) {
      if (eddie.route.length) {
        const [nx, ny] = eddie.route.shift()
        eddieStep(nx, ny, EDDIE_RUN)
      } else if (eddie.toDoor) {
        eddieToMat() // out of the door and home
      } else {
        eddie.mode = 'mat'
        eddie.dir = 'down'
      }
    }
  }

  const happyWalk = () => eddie.happy > 0 && eddieWithDaisy()

  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = (list) => list[Math.floor(Math.random() * list.length)]

  // ---------- village life ----------
  // Who's out today: rolled fresh each time Daisy arrives somewhere (see AMBIENT in world-data.js).
  let villagers = []
  const villagerTiles = (v) => (v.kind === 'picnic' ? [[v.x, v.y], [v.x + 1, v.y], [v.x, v.y + 1], [v.x + 1, v.y + 1]] : [[v.x, v.y]])
  const covering = (v, x, y) => villagerTiles(v).some(([a, b]) => a === x && b === y)
  const villagerAt = (x, y) => villagers.find((v) => covering(v, x, y))

  function rollVillagers(mapId) {
    villagers = []
    for (const def of AMBIENT) {
      if (def.map !== mapId || Math.random() >= def.chance) continue
      const v = { def, kind: def.kind, looks: def.looks, t: Math.random() * 10 }
      const spot = pick(def.spots)
      if (def.kind === 'walker') {
        const { x, y } = spot
        Object.assign(v, { x, y, dir: 'down', route: [], stuck: 0, wait: rand(0, 2), moving: null, step: 0, dog: { x, y, dir: 'down', moving: null, step: 0 } })
      } else {
        // sweepers face us as they work; kite flyers look up at their kites
        Object.assign(v, { x: spot.x, y: spot.y, dir: spot.dir || (def.kind === 'sweeper' ? 'down' : 'up') })
        if (def.kind === 'fisher' || def.kind === 'feeder') Object.assign(v, { bite: rand(5, 14), caught: -1 })
      }
      // Never on top of a pupil, another villager, or Daisy.
      const clash = villagerTiles(v).some(([x, y]) =>
        personAt(x, y) || (x === state.player.x && y === state.player.y) || villagers.some((o) => covering(o, x, y)))
      if (!clash) villagers.push(v)
    }
  }

  function freeForVillager(x, y, v) {
    const p = state.player
    if (!passable(map(), x, y) || doorAt(x, y) || personAt(x, y)) return false
    if ((p.x === x && p.y === y) || (p.moving && p.moving.fx === x && p.moving.fy === y)) return false
    if (eddieHere() && eddie.x === x && eddie.y === y) return false
    return !villagers.some((o) => o !== v && covering(o, x, y))
  }

  // Somewhere random a walker could stroll to: any open ground on the map, never a doorway.
  function planStroll(v) {
    const m = map()
    for (let k = 0; k < 12; k++) {
      const x = 1 + Math.floor(Math.random() * (m.tiles[0].length - 2))
      const y = 1 + Math.floor(Math.random() * (m.tiles.length - 2))
      if (!passable(m, x, y) || doorIn(m, x, y) || (x === v.x && y === v.y)) continue
      const route = findPath(m, v.x, v.y, x, y)
      if (route && route.length && !route.some(([a, b]) => doorIn(m, a, b))) {
        v.route = route
        return
      }
    }
    v.wait = rand(1, 2) // nowhere good this time; look again in a moment
  }

  // A dog walker roams the whole map: pick a random spot, find the way there, pause, sniff, repeat.
  function updateWalker(v, dt) {
    for (const o of [v, v.dog]) {
      if (!o.moving) continue
      o.moving.t += dt * 2.6
      if (o.moving.t >= 1) { o.moving = null; o.step++ }
    }
    if (v.moving) return
    if (v.wait > 0) { v.wait -= dt; return }
    if (!v.route.length) {
      planStroll(v)
      return
    }
    const [nx, ny] = v.route[0]
    const dx = nx - v.x
    const dy = ny - v.y
    v.dir = dirOf(dx, dy)
    if (!freeForVillager(nx, ny, v)) {
      // someone's in the way: wait a moment, and pick a new spot if it doesn't clear
      v.wait = 0.4
      if (++v.stuck > 4) { v.route = []; v.stuck = 0 }
      return
    }
    v.stuck = 0
    v.route.shift()
    if (!v.route.length) v.wait = rand(1.5, 4) // arrived: have a look around before the next stroll
    const d = v.dog
    if (d.x !== v.x || d.y !== v.y) {
      d.dir = dirOf(v.x - d.x, v.y - d.y) || d.dir
      d.moving = { fx: d.x, fy: d.y, t: 0 }
      d.x = v.x
      d.y = v.y
    }
    v.moving = { fx: v.x, fy: v.y, t: 0 }
    v.x = nx
    v.y = ny
    if (Math.random() < 0.08) v.wait = rand(0.6, 1.6) // a sniff stop
  }

  function updateVillagers(dt) {
    for (const v of villagers) {
      v.t += dt
      if (v.kind === 'walker') updateWalker(v, dt)
      if (v.kind === 'fisher' || v.kind === 'feeder') {
        if (v.caught >= 0) {
          v.caught += dt
          if (v.caught > 1.6) { v.caught = -1; v.bite = rand(8, 20) }
        } else if ((v.bite -= dt) <= 0) {
          v.caught = 0
          Lesson.effect('splash')
        }
      }
    }
  }

  async function talkToVillager(v) {
    const was = v.dir
    if (v.kind === 'walker' || v.kind === 'kite' || v.kind === 'sweeper') v.dir = OPPOSITE[state.player.dir]
    await talk(v.def.name, [pick(v.def.lines)])
    v.dir = was
  }

  // ---------- Pauly ----------
  // Daisy's husband, at home. Each time Daisy comes in he's busy with something new.
  const pauly = { activity: null, x: 0, y: 0, dir: 'down', t: 0 }
  const paulyHere = () => state.mapId === PAULY.map && pauly.activity
  const paulyAt = (x, y) => paulyHere() && pauly.x === x && pauly.y === y

  function rollPauly() {
    const names = Object.keys(PAULY.activities)
    let next = pick(names)
    if (names.length > 1 && next === pauly.activity) next = pick(names.filter((n) => n !== pauly.activity))
    const a = PAULY.activities[next]
    Object.assign(pauly, { activity: next, x: a.x, y: a.y, dir: a.dir, t: 0 })
  }

  async function talkToPauly() {
    const a = PAULY.activities[pauly.activity]
    const was = pauly.dir
    if (pauly.activity !== 'pc') pauly.dir = OPPOSITE[state.player.dir]
    const options = []
    const held = state.tea.held.length
    if (held) options.push(held > 1 ? `Give Pauly the golden pieces (${held})` : `Give Pauly the golden ${teaPart(state.tea.held[0]).name}`)
    if (state.tea.given.length) options.push('Look at the golden tea set')
    else options.push('Ask about the golden tea set')
    if (state.items.chocolate > 0) options.push(`${PAULY.ask} (${state.items.chocolate} left)`)
    options.push('See you later')
    const choice = options[await ask(PAULY.name, pick(a.lines), options)]
    if (choice.startsWith('Give Pauly the golden')) await givePieces()
    else if (choice === 'Look at the golden tea set') await TeaSet.open([...state.tea.given])
    else if (choice === 'Ask about the golden tea set') await talk(PAULY.name, TEA_SET.legend)
    else if (choice.startsWith(PAULY.ask)) {
      if (state.paulyHelp > 0) await talk(PAULY.name, PAULY.already)
      else {
        state.items.chocolate--
        state.paulyHelp = PAULY.lessons // lessons left with Pauly's help
        save()
        await talk(PAULY.name, PAULY.thanks)
      }
    }
    pauly.dir = was
  }

  // ---------- the magpie ----------
  // It waits, circles over Daisy (its shadow on the ground), then dives. Space while the spark
  // shows swats it away, stunned; otherwise it snatches coins. Only outdoors, never mid-conversation.
  const bird = { phase: 'away', timer: rand(...MAGPIE.firstWait), t: 0, x: 0, y: 0, alt: 0, flip: false }
  const outdoors = () => !map().indoor
  function daisyGround() {
    const pp = lerpPos(state.player)
    return { x: pp.x + 8, y: pp.y + 13 }
  }
  const diveProgress = () => bird.t / MAGPIE.dive
  const strikeWindow = () => bird.phase === 'dive' && !bird.missed && diveProgress() >= MAGPIE.window[0] && diveProgress() <= MAGPIE.window[1]

  function startCircle() {
    const d = daisyGround()
    const side = Math.random() < 0.5 ? -1 : 1
    Object.assign(bird, { phase: 'circle', t: 0, sx: d.x + side * 150, sy: d.y - 70, salt: 90, x: d.x + side * 150, y: d.y - 70, alt: 90 })
    Lesson.effect('caw')
    if (!state.birdIntro) {
      state.birdIntro = true
      save()
      run(talk, '', MAGPIE.intro)
    }
  }

  function flyOff(phase, next) {
    const side = bird.flip ? -1 : 1
    Object.assign(bird, { phase, t: 0, next, vx: phase === 'stunned' ? -side * 35 : side * 120, vy: -25, va: phase === 'stunned' ? 20 : 70 })
  }

  function strike() {
    state.swing = 0.25
    Lesson.effect('swish')
    if (strikeWindow()) {
      Lesson.effect('bonk')
      floater('Swatted!', '#ffe060')
      flyOff('stunned', MAGPIE.stunned)
    } else {
      bird.missed = true // too early: the swing whiffs and the magpie keeps coming
    }
  }

  function birdHits() {
    const taken = Math.min(MAGPIE.steal, state.coins)
    state.coins -= taken
    save()
    Lesson.effect('stolen')
    floater(taken ? `-${taken} coins` : 'Nothing to steal!', '#ff8080')
    bird.carrying = taken > 0
    flyOff('leave', rand(...MAGPIE.between))
  }

  function updateBird(dt) {
    const b = bird
    if (state.warp) return
    if (!outdoors()) {
      if (b.phase !== 'away') Object.assign(b, { phase: 'away', timer: rand(...MAGPIE.between) / 2 })
      return
    }
    if (state.busy) return // everything waits while Daisy talks or teaches
    b.t += dt
    const d = daisyGround()
    if (b.phase === 'away') {
      if ((b.timer -= dt) <= 0) startCircle()
    } else if (b.phase === 'circle') {
      const k = Math.min(1, b.t / 0.9) // glide in from where it appeared
      const a = b.t * 2.6
      b.x = b.sx + (d.x + Math.cos(a) * 30 - b.sx) * k
      b.y = b.sy + (d.y + Math.sin(a) * 12 - b.sy) * k
      b.alt = b.salt + (44 - b.salt) * k
      b.flip = k < 1 ? d.x < b.sx : Math.sin(a) > 0
      if (b.t >= MAGPIE.circle) {
        Object.assign(b, { phase: 'dive', t: 0, sx: b.x, sy: b.y, salt: b.alt, missed: false })
        Lesson.effect('caw')
      }
    } else if (b.phase === 'dive') {
      const e = Math.min(1, diveProgress()) ** 2 // speeding up as it dives
      b.x = b.sx + (d.x - b.sx) * e
      b.y = b.sy + (d.y - b.sy) * e
      b.alt = b.salt + (16 - b.salt) * e
      b.flip = d.x < b.sx
      if (diveProgress() >= 1) birdHits()
    } else {
      // flying off: stunned and tumbling, or away with its loot
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.alt += b.va * dt
      if (b.t > (b.phase === 'stunned' ? 2.4 : 1.6)) Object.assign(b, { phase: 'away', timer: b.next, carrying: false })
    }
  }

  // Words that float up over Daisy's head (or over someone else: pass their pixel position).
  const floaters = []
  function floater(text, color, at = lerpPos(state.player)) {
    floaters.push({ text, color, x: at.x + 8, y: at.y - 14, t: 0 })
  }

  // A small message along the bottom of the screen that fades by itself.
  const toastEl = document.getElementById('toast')
  let toastTimer = null
  function toast(text, seconds = 4.5) {
    toastEl.textContent = text
    toastEl.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), seconds * 1000)
  }

  // ---------- the white rabbit (the catch with Eddie) and the angry cat (his good side) ----------
  let rabbit = null // { x, y, moving, route, wait, leaving }
  let cat = null // { x, y, moving, phase: 'stalk' | 'flee', t }
  let rabbitTimer = null // seconds until a rabbit may turn up here
  let catTimer = null
  let chase = null // Eddie's chase: { t, sniff, nextSniff }

  const advance = (o, dt) => {
    if (!o.moving) return
    o.moving.t += dt * o.moving.speed
    if (o.moving.t >= 1) { o.moving = null; o.step = (o.step || 0) + 1 }
  }
  const stepTo = (o, nx, ny, speed) => {
    o.dir = dirOf(nx - o.x, ny - o.y) || o.dir
    o.moving = { fx: o.x, fy: o.y, t: 0, speed }
    o.x = nx
    o.y = ny
  }
  const offMap = (o) => {
    const m = map()
    return o.x < -1 || o.y < -1 || o.x > m.tiles[0].length || o.y > m.tiles.length
  }
  // The straight way off the map from a spot, toward its nearest edge.
  function exitFrom(x, y) {
    const m = map()
    const W = m.tiles[0].length
    const H = m.tiles.length
    const options = [[x, [-1, 0]], [W - 1 - x, [1, 0]], [y, [0, -1]], [H - 1 - y, [0, 1]]]
    options.sort((a, b) => a[0] - b[0])
    return options[0][1]
  }
  // A random open spot (no doorways) at least `minDist` tiles from (fx, fy) that can be walked to from (sx, sy).
  function openSpotAway(fx, fy, minDist, sx, sy) {
    const m = map()
    for (let k = 0; k < 30; k++) {
      const x = 1 + Math.floor(Math.random() * (m.tiles[0].length - 2))
      const y = 1 + Math.floor(Math.random() * (m.tiles.length - 2))
      if (!passable(m, x, y) || doorIn(m, x, y) || Math.abs(x - fx) + Math.abs(y - fy) < minDist) continue
      const route = findPath(m, sx, sy, x, y)
      if (route && route.length) return { x, y, route }
    }
    return null
  }

  function rollCritters() {
    rabbit = null
    cat = null
    if (eddie.mode === 'chase' || eddie.mode === 'runoff') goWild('Daisy left') // Daisy left him chasing
    rabbitTimer = !map().indoor && Math.random() < RABBIT.chance ? rand(...RABBIT.appear) : null
    catTimer = !map().indoor && Math.random() < ANGRY_CAT.chance ? rand(...ANGRY_CAT.appear) : null
  }

  function spawnRabbit() {
    const spot = openSpotAway(eddie.x, eddie.y, 4, eddie.x, eddie.y)
    if (!spot) return
    rabbit = { x: spot.x, y: spot.y, dir: 'right', moving: null, step: 0, route: [], wait: 0.6, leaving: null }
    eddie.mode = 'chase'
    eddie.moving = null
    chase = { t: 0, sniff: 0.5, nextSniff: rand(2.5, 4) }
    Lesson.effect('bark')
    floater('Woof!', '#ffe060', lerpPos(eddie))
    toast(RABBIT.start)
  }

  // Close enough to grab his collar: within about a tile and a half of where he is right now,
  // even mid-stride, so catching a running dog isn't fiddly.
  const canCatchEddie = () => {
    if (eddie.mode !== 'chase' || !eddieHere()) return false
    const a = lerpPos(state.player)
    const b = lerpPos(eddie)
    return Math.hypot(a.x - b.x, a.y - b.y) <= T * 1.6
  }

  function catchEddie() {
    eddie.mode = 'follow'
    chase = null
    floater(RABBIT.caught, '#ffe060')
    Lesson.effect('boing')
    if (rabbit) rabbit.leaving = exitFrom(rabbit.x, rabbit.y) // the rabbit hops off home
    save()
  }

  function goWild(why) {
    Object.assign(eddie, { wildWhy: why, mode: 'wild', map: null, moving: null, wildLeft: RABBIT.wildFor })
    chase = null
    rabbit = null
    toast(RABBIT.wild)
    save()
  }

  function updateRabbit(dt) {
    advance(rabbit, dt)
    if (rabbit.leaving) {
      if (!rabbit.moving) {
        if (offMap(rabbit)) rabbit = null
        else stepTo(rabbit, rabbit.x + rabbit.leaving[0], rabbit.y + rabbit.leaving[1], 8)
      }
    } else if (!rabbit.moving) {
      if (rabbit.wait > 0) rabbit.wait -= dt
      else if (rabbit.route.length) {
        const [nx, ny] = rabbit.route.shift()
        stepTo(rabbit, nx, ny, RABBIT.hop)
        if (!rabbit.route.length) rabbit.wait = rand(0.3, 0.9)
      } else {
        // hop somewhere away from Eddie
        const spot = openSpotAway(eddie.x, eddie.y, 5, rabbit.x, rabbit.y)
        if (spot) rabbit.route = spot.route
        else rabbit.wait = 0.5
      }
    }

    if (eddie.mode === 'chase' && rabbit) {
      chase.t += dt
      if (chase.t > RABBIT.chase) {
        // too slow: off they both go
        eddie.mode = 'runoff'
        eddie.exit = exitFrom(eddie.x, eddie.y)
        rabbit.leaving = eddie.exit
        return
      }
      if (!eddie.moving) {
        if (chase.sniff > 0) chase.sniff -= dt // a quick sniff: Daisy's chance to catch up
        else if ((chase.nextSniff -= dt) <= 0) {
          chase.sniff = rand(1.0, 1.6)
          chase.nextSniff = rand(2.5, 4.5)
        } else {
          const route = findPath(map(), eddie.x, eddie.y, rabbit.x, rabbit.y)
          if (route && route.length) eddieStep(route[0][0], route[0][1], RABBIT.eddieSpeed)
        }
      }
    }
  }

  function spawnCat() {
    const p = state.player
    const spot = openSpotAway(p.x, p.y, 8, p.x, p.y)
    if (!spot) return
    cat = { x: spot.x, y: spot.y, dir: 'left', moving: null, step: 0, phase: 'stalk', t: 0 }
    Lesson.effect('hiss')
    floater('Hsss!', '#ff9090', lerpPos(cat))
    toast(ANGRY_CAT.start)
  }

  function catFlee() {
    cat.phase = 'flee'
    cat.exit = exitFrom(cat.x, cat.y)
  }

  function updateCat(dt) {
    const p = state.player
    advance(cat, dt)
    cat.t += dt
    if (cat.phase === 'flee') {
      if (!cat.moving) {
        if (offMap(cat)) cat = null
        else stepTo(cat, cat.x + cat.exit[0], cat.y + cat.exit[1], 7)
      }
      return
    }
    const near = Math.abs(cat.x - p.x) + Math.abs(cat.y - p.y)
    if (eddieWithDaisy() && near <= ANGRY_CAT.guard) {
      // Eddie to the rescue
      Lesson.effect('bark')
      floater('Woof! Woof!', '#ffe060', lerpPos(eddie))
      toast(ANGRY_CAT.scared, 3)
      catFlee()
      return
    }
    if (!cat.moving && Math.abs(cat.x - p.x) <= 1 && Math.abs(cat.y - p.y) <= 1) {
      const taken = Math.min(ANGRY_CAT.steal, state.coins)
      state.coins -= taken
      save()
      Lesson.effect('hiss')
      floater(taken ? `-${taken} coins` : 'Scratch!', '#ff8080')
      catFlee()
      return
    }
    if (cat.t > ANGRY_CAT.giveUp) return catFlee()
    if (!cat.moving) {
      const route = findPath(map(), cat.x, cat.y, p.x, p.y)
      if (route && route.length > 1) stepTo(cat, route[0][0], route[0][1], ANGRY_CAT.speed)
    }
  }

  function updateCritters(dt) {
    if (state.warp || state.busy) return
    if (eddie.mode === 'runoff') {
      if (!eddie.moving) {
        if (offMap(eddie)) goWild('ran off the map')
        else eddieStep(eddie.x + eddie.exit[0], eddie.y + eddie.exit[1], 8)
      }
    }
    if (rabbitTimer !== null && (rabbitTimer -= dt) <= 0) {
      rabbitTimer = null
      if (eddieWithDaisy() && !rabbit) spawnRabbit() // only an Eddie at Daisy's side spots rabbits
    }
    if (catTimer !== null && (catTimer -= dt) <= 0) {
      catTimer = null
      if (!cat) spawnCat()
    }
    if (rabbit) updateRabbit(dt)
    if (cat) updateCat(dt)
  }

  // ---------- input ----------
  const held = []
  document.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    const dir = KEY_DIR[key]
    if (dir || key === ' ') e.preventDefault()
    Lesson.wake() // browsers only allow sound after a key press
    // Space while the magpie dives is a swat, not a chat.
    if (CONFIRM.has(key) && !e.repeat && bird.phase === 'dive' && !dialogue) return strike()
    // Enter (or Space) next to a rabbit-chasing Eddie calls him back.
    if (CONFIRM.has(key) && !e.repeat && !dialogue && !state.busy && canCatchEddie()) return catchEddie()
    if (dir && !held.includes(dir)) {
      held.push(dir)
      // A quick tap on a new direction turns Daisy on the spot, like the old handheld games.
      const p = state.player
      if (!e.repeat && !p.moving && !state.busy && p.dir !== dir) {
        p.dir = dir
        p.turnHold = 0.09
      }
    }
    if (e.repeat) return
    // Space or Enter skips the rest of the voyage scene
    if (state.cutscene && CONFIRM.has(key)) { if (state.cutscene.t > 1) state.cutscene.t = Math.max(state.cutscene.t, state.cutscene.length - 0.5); return }
    if (dialogue) return dialogueKey(key, dir)
    if (state.busy || state.warp) return
    if (CONFIRM.has(key)) interact()
    else if (key === 'Escape') run(menu)
  })
  document.addEventListener('keyup', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    const i = held.indexOf(KEY_DIR[key])
    if (i >= 0) held.splice(i, 1)
  })
  window.addEventListener('blur', () => { held.length = 0 })

  // ---------- dialogue ----------
  const box = document.getElementById('dialogue')
  const whoEl = box.querySelector('.who')
  const textEl = box.querySelector('.text')
  const choicesEl = box.querySelector('.choices')
  let dialogue = null

  // "Daisy: Hello" is spoken by Daisy; a plain line is spoken by `who`.
  function parseLine(line, who) {
    const m = /^([A-Z][\w ]{0,15}): (.+)$/.exec(line)
    return m ? [m[1], m[2]] : [who, line]
  }

  function showLine() {
    const [who, text] = dialogue.lines[dialogue.i]
    box.hidden = false
    whoEl.textContent = who
    whoEl.hidden = !who
    textEl.textContent = ''
    choicesEl.innerHTML = ''
    box.classList.remove('done')
    dialogue.full = text
    dialogue.shown = 0
  }

  function finishTyping() {
    dialogue.shown = dialogue.full.length
    textEl.textContent = dialogue.full
    box.classList.add('done')
    if (dialogue.options) renderChoices()
  }

  function renderChoices() {
    choicesEl.innerHTML = ''
    dialogue.options.forEach((o, i) => {
      const li = document.createElement('li')
      li.textContent = o
      li.className = i === dialogue.sel ? 'sel' : ''
      li.onclick = () => { dialogue.sel = i; closeDialogue(i) }
      choicesEl.append(li)
    })
  }

  function closeDialogue(value) {
    const d = dialogue
    dialogue = null
    box.hidden = true
    d.resolve(value)
  }

  function dialogueKey(key, dir) {
    const d = dialogue
    if (d.shown < d.full.length) {
      if (CONFIRM.has(key)) finishTyping()
      return
    }
    if (d.options) {
      if (dir === 'up') d.sel = (d.sel + d.options.length - 1) % d.options.length
      else if (dir === 'down') d.sel = (d.sel + 1) % d.options.length
      else if (CONFIRM.has(key)) return closeDialogue(d.sel)
      else if (key === 'Escape') return closeDialogue(d.cancel)
      renderChoices()
      return
    }
    if (CONFIRM.has(key) || key === 'Escape') {
      d.i++
      if (d.i < d.lines.length) showLine()
      else closeDialogue()
    }
  }

  // Say some lines; resolves when the player has read them all.
  function talk(who, lines) {
    if (!lines || !lines.length) return Promise.resolve()
    return new Promise((resolve) => {
      dialogue = { lines: lines.map((l) => parseLine(l, who)), i: 0, resolve }
      showLine()
    })
  }

  // Ask a question; resolves with the index of the chosen option. Esc picks `cancel` (the last
  // one by default). The cursor starts on option `start`.
  function ask(who, question, options, cancel = options.length - 1, start = 0) {
    return new Promise((resolve) => {
      dialogue = { lines: [[who, question]], i: 0, options, sel: start, cancel, resolve }
      showLine()
    })
  }

  // ---------- lessons ----------
  function runLesson(lesson, practice, bonus = null, prefill = 0) {
    const best = state.best[lesson.id] || null
    return new Promise((resolve) => Lesson.start(lesson, { practice, bonus, prefill, best, onFinish: resolve }))
  }

  // "Best: 10/12", with a star for a perfect lesson.
  function bestText(lessonId) {
    const b = state.best[lessonId]
    return b ? `${b.score}/${b.total}${b.perfect ? ' ★' : ''}` : ''
  }

  // Keep the best score for a lesson, and note any perfect lesson (every note right, no help).
  function recordBest(lesson, result) {
    if (result.bestScore === null || result.bestScore === undefined || result.bestScore < 0) return false
    const total = lesson.pattern.length
    const prev = state.best[lesson.id] || { score: 0, total, perfect: false }
    const firstPerfect = result.perfect && !prev.perfect
    state.best[lesson.id] = { score: Math.max(prev.score, result.bestScore), total, perfect: prev.perfect || result.perfect }
    save()
    return firstPerfect
  }

  async function talkTo(person) {
    person.dir = OPPOSITE[state.player.dir]
    const lesson = person.lesson && lessonById(person.lesson)
    if (!lesson) return talk(person.name, person.lines || ['…'])

    const repeat = state.passed.has(lesson.id)
    const best = bestText(lesson.id)
    if (repeat) {
      await talk(person.name, person.after)
      const again = await ask('Daisy', `Go over it again with ${person.name}? Repeat lessons still pay.${best ? ` (Best: ${best})` : ''}`, ['Yes, once more', 'Not now'])
      if (again !== 0) return
    } else {
      await talk(person.name, person.before)
      const go = await ask('Daisy', `Ready for your lesson, ${person.name}?${best ? ` (Best: ${best})` : ''}`, ['Let’s begin', 'Not yet'])
      if (go !== 0) return
    }

    state.tried.add(lesson.id)
    // A happy Eddie at Daisy's side adds a coin to each passed lesson, while his good mood lasts.
    const bonus = eddie.happy > 0 && eddieWithDaisy() ? { coins: EDDIE.bonusCoins, uses: eddie.happy, label: 'from happy Eddie' } : null
    // Pauly's help (from a chocolate) fills in a couple of notes of the next real lesson.
    const result = await runLesson(lesson, false, bonus, state.paulyHelp > 0 ? PAULY.prefill : 0)
    state.coins += result.coins
    eddie.happy = Math.max(0, eddie.happy - result.bonusUsed)
    if (result.prefillUsed) state.paulyHelp = Math.max(0, state.paulyHelp - 1)
    const newPerfect = recordBest(lesson, result)
    if (result.pass && !repeat) {
      state.passed.add(lesson.id)
      save()
      await talk(person.name, person.passed)
    } else if (!result.pass && result.attempts > 0) {
      await talk(person.name, person.failed)
    }
    save()
    if (result.bonusUsed && eddie.happy === 0) await talk('', ['Eddie’s treat has worn off. He’s still a very good boy.'])
    await checkStars()
    if (newPerfect) await checkTeaParts()
  }

  // ---------- the golden tea set ----------
  // A part is found once every lesson in its village has had a perfect lesson.
  const teaPart = (id) => TEA_SET.parts.find((p) => p.id === id)
  async function checkTeaParts() {
    for (const part of TEA_SET.parts) {
      if (state.tea.held.includes(part.id) || state.tea.given.includes(part.id)) continue
      if (!part.lessons.every((id) => state.best[id] && state.best[id].perfect)) continue
      state.tea.held.push(part.id)
      save()
      Lesson.jingle()
      await talk('', [
        `✦ Every pupil in ${part.village} has had a perfect lesson! Daisy found a piece of the golden tea set: the ${part.name}!`,
        'Daisy: It’s beautiful. I’ll take it home to Pauly.',
      ])
    }
  }

  // Pauly fits the pieces Daisy brings him onto the set.
  async function givePieces() {
    const names = state.tea.held.map((id) => `the ${teaPart(id).name}`)
    state.tea.given.push(...state.tea.held)
    state.tea.held = []
    save()
    Lesson.jingle()
    const done = state.tea.given.length === TEA_SET.parts.length
    await talk(PAULY.name, [
      `Ooh! ${names.join(' and ').replace(/^t/, 'T')}! Let me fit ${names.length > 1 ? 'them' : 'it'} on… there.`,
      done ? 'Pauly: That’s every piece. The golden tea set is whole again! Shall we have a cup?' : `Pauly: That’s ${state.tea.given.length} of ${TEA_SET.parts.length} pieces. It’s starting to look like something!`,
    ])
    const look = await ask(PAULY.name, 'Want to see it?', ['Yes, show me', 'Later'])
    if (look === 0) await TeaSet.open([...state.tea.given])
    if (done) {
      await talk(PAULY.name, [
        'Pauly: And you know the rest of the story? Captain Marina’s boat at Costa Azul only sails for the keeper of the golden tea set.',
        'Pauly: That’s you now, love. Off you go across the sea! Eddie and I will keep the kettle warm.',
      ])
    }
  }

  // ---------- stars, the noticeboard, gates ----------
  async function checkStars() {
    for (const star of STARS) {
      if (state.stars.has(star.id) || !star.needs.every((id) => state.passed.has(id))) continue
      state.stars.add(star.id)
      save()
      Lesson.jingle()
      starsEl.classList.remove('new')
      void starsEl.offsetWidth
      starsEl.classList.add('new')
      await talk('', [`★ Daisy earned a star: ${star.title}!`, ...(star.lines || [])])
      if (NOTICES.some((n) => n.stars === state.stars.size)) await talk('Daisy', ['I wonder if there’s anything new on the noticeboard.'])
    }
  }

  async function noticeboard() {
    const shown = NOTICES.filter((n) => state.stars.size >= n.stars)
    state.noticesRead = shown.length
    save()
    await talk('Noticeboard', [...shown].reverse().map((n) => n.text))
  }

  async function starChart() {
    const list = STARS.map((s) => `${state.stars.has(s.id) ? '★' : '☆'} ${s.title}`).join('\n')
    await talk('Star chart', [`Daisy has ${state.stars.size} of ${STARS.length} stars.\n${list}`])
  }

  async function gate(f) {
    const info = GATES[f.gate]
    if (state.gates.has(f.gate)) return talk('', ['The gate stands open.'])
    const pick = await ask('', info.ask, [`Pay ${info.cost} coins (you have ${state.coins})`, 'Not now'])
    if (pick !== 0) return
    if (state.coins < info.cost) return talk('', [info.tooPoor])
    state.coins -= info.cost
    state.gates.add(f.gate)
    save()
    await talk('', [info.opened])
  }

  // ---------- the voyage across the sea ----------
  // The golden tea set, whole again, is the key to Captain Marina's boat. Sailing plays a short
  // scene at sea, then the chapter's title card over the place Daisy lands.
  const VOYAGE_SECONDS = 5.5
  const chapterEl = document.getElementById('chapter')

  function playVoyage(withEddie) {
    return new Promise((resolve) => { state.cutscene = { t: 0, length: VOYAGE_SECONDS, withEddie, done: resolve } })
  }

  function showChapter(title, sub) {
    if (!chapterEl) return Promise.resolve()
    chapterEl.querySelector('.ch-title').textContent = title
    chapterEl.querySelector('.ch-sub').textContent = sub
    chapterEl.hidden = false
    chapterEl.classList.remove('show')
    void chapterEl.offsetWidth
    chapterEl.classList.add('show')
    return new Promise((resolve) => setTimeout(() => { chapterEl.hidden = true; chapterEl.classList.remove('show'); resolve() }, 3200))
  }

  async function sail(f) {
    const trip = VOYAGES[f.voyage]
    const out = f.voyage === 'out'
    if (out) {
      const fitted = state.tea.given.length
      if (fitted < TEA_SET.parts.length) {
        await talk(CAPTAIN.name, [...CAPTAIN.locked, `(Pauly has fitted ${fitted} of the ${TEA_SET.parts.length} golden tea set pieces so far.)`])
        return
      }
      if (!state.voyaged) await talk(CAPTAIN.name, CAPTAIN.ready)
    } else {
      await talk(CAPTAIN.name, CAPTAIN.back)
    }
    const withEddie = eddieWithDaisy()
    const question = withEddie || !out ? trip.ask : `${trip.ask} ${CAPTAIN.noEddie}`
    if (await ask(CAPTAIN.name, question, ['All aboard!', 'Not yet']) !== 0) return

    const hudEl = document.getElementById('hud')
    hudEl.hidden = true
    await playVoyage(withEddie)
    // land: Daisy on the far pier, Eddie at her heels
    const first = out && !state.voyaged
    if (out) state.voyaged = true
    Object.assign(state.player, { x: trip.x, y: trip.y, dir: trip.dir, moving: null })
    if (withEddie) Object.assign(eddie, { map: trip.to, x: trip.x, y: trip.y, moving: null, mode: 'follow' })
    enterMap(trip.to, true)
    save()
    state.cutscene = null
    state.warp = { door: null, phase: 'in', t: 0 }
    Lesson.jingle()
    await showChapter(trip.title, trip.sub)
    hudEl.hidden = false
    showBanner(MAPS[trip.to].name)
    if (first) await talk('Daisy', ['What a voyage! Jade Harbour, across the sea… I wonder who needs a teacher here.'])
  }

  // The notebook: a page per village with each pupil's best score, then the tea set.
  async function notebook() {
    const pages = []
    for (const part of [...TEA_SET.parts, ...CHAPTER_TWO]) {
      const pupils = people.filter((p) => p.lesson && present(p) && part.lessons.includes(p.lesson))
      if (!pupils.length) continue
      const found = part.id && (state.tea.given.includes(part.id) || state.tea.held.includes(part.id))
      const lines = pupils.map((p) => {
        const l = lessonById(p.lesson)
        const best = bestText(l.id)
        return `${state.passed.has(l.id) ? '✓' : '·'} ${p.name}: ${Lesson.title(l)}${best ? `, best ${best}` : ''}`
      })
      pages.push(`${part.village}${found ? ' ✦' : ''}\n${lines.join('\n')}`)
    }
    const given = state.tea.given.map((id) => teaPart(id).name)
    const teaLine = given.length ? `Golden tea set: ${given.join(', ')} (${given.length} of ${TEA_SET.parts.length})` : `Golden tea set: no pieces yet (${TEA_SET.parts.length} to find)`
    pages.push(`Stars: ${state.stars.size} of ${STARS.length}. Coins: ${state.coins}.\n${teaLine}\n★ = a perfect lesson: every note right, no help.`)
    await talk('Notebook', pages)
  }

  // ---------- saving ----------
  // Progress saves to this browser on its own, every couple of seconds and after anything happens.
  const SAVE_KEY = 'daisy.save'
  let saving = true
  function save() {
    if (!saving || !state.mapId) return
    const p = state.player
    // If Daisy is on a doorway (or mid-door), save where that door leads instead.
    const door = state.warp ? state.warp.door : doorAt(p.x, p.y)
    const at = door ? { map: door.to, x: door.tx, y: door.ty, dir: door.face || p.dir } : { map: state.mapId, x: p.x, y: p.y, dir: p.dir }
    const data = {
      v: 1,
      at,
      coins: state.coins,
      items: state.items,
      passed: [...state.passed],
      tried: [...state.tried],
      stars: [...state.stars],
      gates: [...state.gates],
      noticesRead: state.noticesRead,
      birdIntro: !!state.birdIntro,
      paulyHelp: state.paulyHelp || 0,
      best: state.best,
      tea: state.tea,
      voyaged: !!state.voyaged,
      eddie: {
        following: eddie.mode === 'follow' || eddie.mode === 'chase', // caught mid-chase, he's still nearby
        happy: eddie.happy,
        wild: eddie.mode === 'wild' ? Math.max(1, Math.round(eddie.wildLeft)) : eddie.mode === 'runoff' ? RABBIT.wildFor : 0,
      },
    }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)) } catch { /* storage full or blocked: keep playing */ }
  }

  function load() {
    let d = null
    try { d = JSON.parse(localStorage.getItem(SAVE_KEY)) } catch { /* a broken save starts fresh */ }
    if (!d || d.v !== 1 || !d.at || !MAPS[d.at.map]) return null
    Object.assign(state.player, { x: d.at.x, y: d.at.y, dir: d.at.dir || 'down' })
    state.coins = d.coins || 0
    state.items = { treat: 0, chocolate: 0, ...(d.items || {}) }
    // older saves stored a yes/no; a yes becomes a full set of lessons
    state.paulyHelp = typeof d.paulyHelp === 'number' ? d.paulyHelp : d.paulyHelp ? PAULY.lessons : 0
    state.best = d.best || {}
    state.tea = { held: [], given: [], ...(d.tea || {}) }
    state.voyaged = !!d.voyaged
    state.passed = new Set(d.passed || [])
    state.tried = new Set(d.tried || [])
    state.stars = new Set(d.stars || [])
    state.gates = new Set(d.gates || [])
    state.noticesRead = d.noticesRead || 0
    state.birdIntro = !!d.birdIntro
    eddie.happy = (d.eddie && d.eddie.happy) || 0
    if (d.eddie && d.eddie.wild > 0) Object.assign(eddie, { mode: 'wild', map: null, wildLeft: d.eddie.wild })
    else if (d.eddie && d.eddie.following) Object.assign(eddie, { map: d.at.map, x: d.at.x, y: d.at.y, mode: 'follow' })
    return d.at.map
  }

  async function newGame() {
    const sure = await ask('Daisy', 'Start a new game? Your coins, stars and lessons will be wiped.', ['Keep playing', 'Yes, start over'], 0)
    if (sure !== 1) return
    saving = false
    try { localStorage.removeItem(SAVE_KEY) } catch { /* nothing saved to clear */ }
    location.reload()
  }

  setInterval(save, 2000)
  window.addEventListener('pagehide', save)

  async function talkToEddie() {
    const p = state.player
    eddie.dir = OPPOSITE[p.dir]
    const treats = state.items.treat
    const options = [eddie.mode === 'follow' ? 'Go home, Eddie' : 'Follow me, Eddie']
    if (treats > 0) options.push(`Give him a treat (${treats} left)`)
    options.push('Pat him', 'Never mind')
    const mood = eddie.happy > 0 ? 'Eddie wags his whole body at you.' : eddie.mode === 'mat' ? 'Eddie lifts his head from his mat.' : 'Eddie looks up at you, tail swishing.'
    const pick = options[await ask(EDDIE.name, mood, options)]
    if (pick.startsWith('Follow')) {
      eddie.mode = 'follow'
      await talk('', ['Eddie springs up, ready to go!'])
    } else if (pick.startsWith('Go home')) {
      await talk('', ['Eddie trots off toward home.'])
      sendEddieHome()
    } else if (pick.startsWith('Give')) {
      state.items.treat--
      const already = eddie.happy > 0
      eddie.happy = EDDIE.happyLessons
      await talk('', already
        ? ['Eddie gobbles it up. His good mood is topped up again.']
        : [
          'Eddie gobbles the treat and his tail goes wild!',
          `While he’s happy and with you, each passed lesson pays ${EDDIE.bonusCoins} extra coin, and you walk ${Math.round((EDDIE.speedBoost - 1) * 100)}% faster together. It lasts ${EDDIE.happyLessons} lessons.`,
        ])
    } else if (pick === 'Pat him') {
      await talk('', ['Eddie leans into your hand. His tail thumps the floor.'])
    }
  }

  async function shop(f) {
    const s = SHOPS[f.shop] || SHOPS.hazel
    await talk(s.keeper, s.greeting)
    for (let bought = false; ; bought = true) {
      const options = [...s.items.map((i) => `${i.name}: ${i.price} coins`), 'Nothing, thanks']
      // After a purchase the cursor rests on "Nothing, thanks", so tapping through never buys twice by accident.
      const choice = await ask(s.keeper, `You have ${state.coins} coins. ${bought ? 'Anything else?' : 'What would you like?'}`, options, options.length - 1, bought ? options.length - 1 : 0)
      const item = s.items[choice]
      if (!item) break
      if (state.coins < item.price) {
        await talk(s.keeper, [s.tooPoor])
        break
      }
      state.coins -= item.price
      state.items[item.id] = (state.items[item.id] || 0) + 1
      save()
      await talk(s.keeper, [item.bought])
    }
    await talk(s.keeper, [s.bye])
  }

  async function chalkboard() {
    const seen = LESSONS.filter((l) => state.tried.has(l.id))
    const options = [...seen.map((l) => `${l.pupil}: ${Lesson.title(l)}`), 'Calibrate timing', 'Leave']
    const question = seen.length
      ? 'Practise a lesson at half speed? No coins, just study.'
      : 'Nothing to practise yet. Lessons you teach show up here.'
    const pick = await ask('Chalkboard', question, options)
    if (pick < seen.length) await runLesson(seen[pick], true)
    else if (options[pick] === 'Calibrate timing') await new Promise((resolve) => Lesson.calibrate(resolve))
  }

  async function menu() {
    const options = ['Back to the game', 'Notebook', 'Calibrate timing', Lesson.muted ? 'Turn sound on' : 'Turn sound off', 'Start a new game']
    const pick = options[await ask('Paused', `${MAPS[state.mapId].name}. Progress saves by itself.`, options, 0)]
    if (pick === 'Notebook') await notebook()
    else if (pick === 'Calibrate timing') await new Promise((resolve) => Lesson.calibrate(resolve))
    else if (pick.startsWith('Turn sound')) Lesson.toggleMute()
    else if (pick === 'Start a new game') await newGame()
  }

  // Run one conversation, menu or lesson at a time; Daisy can't walk while it runs.
  async function run(fn, ...args) {
    if (state.busy) return
    state.busy = true
    try {
      await fn(...args)
    } finally {
      state.busy = false
      save()
    }
  }

  function interact() {
    const p = state.player
    if (p.moving) return
    const [dx, dy] = DIRS[p.dir]
    const x = p.x + dx
    const y = p.y + dy
    const person = personAt(x, y)
    if (person) return run(talkTo, person)
    const villager = villagerAt(x, y)
    if (villager) return run(talkToVillager, villager)
    if (paulyAt(x, y)) return run(talkToPauly)
    if (eddieHere() && eddie.x === x && eddie.y === y && eddie.mode !== 'home' && !eddie.moving) return run(talkToEddie)
    const f = furnitureAt(x, y)
    if (f && f.action === 'chalkboard') return run(chalkboard)
    if (f && f.action === 'shop') return run(shop, f)
    if (f && f.action === 'notices') return run(noticeboard)
    if (f && f.action === 'stars') return run(starChart)
    if (f && f.gate) return run(gate, f)
    if (f && f.voyage) return run(sail, f)
    if (f && f.say) return run(talk, '', f.say)
  }

  // The pupil Daisy should visit next: the first one whose lesson isn't passed yet.
  const nextPupil = () => people.find((p) => p.lesson && present(p) && !state.passed.has(p.lesson))

  // ---------- update ----------
  function update(dt) {
    state.time += dt
    const p = state.player
    if (state.cutscene) {
      const c = state.cutscene
      c.t += dt
      if (c.t >= c.length && c.done) { const done = c.done; c.done = null; done() } // the screen stays black until Daisy lands
    }

    if (state.warp) {
      const w = state.warp
      w.t += dt * 5
      if (w.phase === 'out' && w.t >= 1) {
        p.x = w.door.tx
        p.y = w.door.ty
        p.dir = w.door.face || p.dir
        if (eddie.mode === 'follow') Object.assign(eddie, { map: w.door.to, x: p.x, y: p.y, moving: null })
        enterMap(w.door.to)
        w.phase = 'in'
        w.t = 0
      } else if (w.phase === 'in' && w.t >= 1) {
        state.warp = null
      }
    } else if (!state.busy && !p.moving) {
      if (p.turnHold > 0) p.turnHold -= dt
      else {
        const dir = held[held.length - 1]
        if (dir) {
          p.dir = dir
          const [dx, dy] = DIRS[dir]
          if (!blocked(p.x + dx, p.y + dy)) {
            const speed = SPEED * (happyWalk() ? EDDIE.speedBoost : 1)
            p.moving = { fx: p.x, fy: p.y, t: 0, speed }
            // Eddie steps into the tile Daisy just left.
            if (eddieWithDaisy() && !(eddie.x === p.x && eddie.y === p.y)) eddieStep(p.x, p.y, speed)
            p.x += dx
            p.y += dy
          }
        }
      }
    }

    if (p.moving) {
      p.moving.t += dt * p.moving.speed
      if (p.moving.t >= 1) {
        p.moving = null
        p.step++
        const door = doorAt(p.x, p.y)
        if (door) state.warp = { door, phase: 'out', t: 0 }
      }
    }

    updateEddie(dt)
    if (!state.busy) updateVillagers(dt)
    pauly.t += dt
    updateBird(dt)
    updateCritters(dt)
    if (state.swing > 0) state.swing -= dt
    for (let i = floaters.length - 1; i >= 0; i--) if ((floaters[i].t += dt) > 1.4) floaters.splice(i, 1)

    if (dialogue && dialogue.shown < dialogue.full.length) {
      dialogue.shown += dt * 55
      if (dialogue.shown >= dialogue.full.length) finishTyping()
      else textEl.textContent = dialogue.full.slice(0, Math.floor(dialogue.shown))
    }
  }

  // ---------- drawing ----------
  const lerpPos = (o) => {
    if (!o.moving) return { x: o.x * T, y: o.y * T }
    const k = Math.min(1, o.moving.t)
    return { x: (o.moving.fx + (o.x - o.moving.fx) * k) * T, y: (o.moving.fy + (o.y - o.moving.fy) * k) * T }
  }

  // Where the camera wants to be. During a lesson it pans so Daisy and her pupil
  // sit in the top half of the screen, above the lesson box.
  function cameraTarget() {
    const m = map()
    const W = m.tiles[0].length * T
    const H = m.tiles.length * T
    const pp = lerpPos(state.player)
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
    const x = W <= VIEW_W ? (W - VIEW_W) / 2 : clamp(pp.x + 8 - VIEW_W / 2, 0, W - VIEW_W)
    const y = Lesson.open
      ? pp.y + 8 - 62
      : H <= VIEW_H ? (H - VIEW_H) / 2 : clamp(pp.y + 8 - VIEW_H / 2, 0, H - VIEW_H)
    return { x, y }
  }

  // Eddie's tail: on the beat in a lesson (still on rests), wagging away when happy.
  function eddieWag() {
    if (Lesson.open) {
      const b = Lesson.beat()
      if (!b) return 0
      return b.rest ? 0 : b.index % 2 ? 1 : -1
    }
    if (eddie.mode === 'chase' || eddie.mode === 'runoff') return Math.sin(state.time * 20) > 0 ? 1 : -1
    if (eddie.happy > 0) return Math.sin(state.time * 16) > 0 ? 1 : -1
    if (eddie.mode === 'follow' && eddie.moving) return Math.sin(state.time * 10) > 0 ? 1 : -1
    return 0
  }

  // How each kind of villager is drawn: bodies go in `actors` (sorted by depth), kites in `sky`.
  function villagerDrawing(v, actors, sky) {
    const px = v.x * T
    const py = v.y * T
    const dot = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
    if (v.kind === 'picnic') {
      const style = v.def.style || 'blanket'
      actors.push({ y: py, z: 0, draw: () => { Art.sitting(g, v.looks[0], 'down', px, py + 3); Art.sitting(g, v.looks[1] || v.looks[0], 'down', px + 16, py + 3) } })
      if (style === 'blanket') actors.push({ y: py + T, z: 0, draw: () => Art.basket(g, px + 11, py + 18) })
      if (style === 'towel') actors.push({ y: py + 0.6, z: 0, draw: () => Art.umbrella(g, px + 8, py + 8, '#f05a5a') })
    } else if (v.kind === 'sweeper') {
      // sweeping petals in blossom towns, dust elsewhere
      const puff = map().theme === 'blossom' ? '#f8b0c8' : map().theme === 'desert' ? '#e8cc98' : '#c8a878'
      actors.push({ y: py, z: 0, draw: () => { Art.character(g, v.looks[0], v.dir, 0, px, py); Art.broom(g, px, py, Math.sin(v.t * 5), Math.sin(v.t * 5) > 0.6 ? puff : null) } })
    } else if (v.kind === 'feeder') {
      actors.push({
        y: py, z: 0,
        draw: () => {
          const s = v.dir === 'left' ? -1 : 1
          Art.sitting(g, v.looks[0], v.dir, px, py)
          // crumbs arc into the pond, and now and then a koi pops up for them
          const k = (v.t * 0.8) % 1
          dot('#f4e0b0', Math.round(px + 8 + s * (6 + k * 16)), Math.round(py + 2 - Math.sin(k * Math.PI) * 8 + k * 6))
          if (v.caught >= 0 && v.caught < 1.2) {
            const fx = px + 8 + s * 22
            const up = Math.round(Math.sin((v.caught / 1.2) * Math.PI) * 4)
            dot('#24161c', fx - 3, py + 5 - up, 7, 4)
            dot('#f08030', fx - 2, py + 6 - up, 5, 2)
            dot('#ffffff', fx, py + 6 - up)
            Art.splash(g, fx, py + 9, Math.min(1, v.caught / 0.4))
          }
        },
      })
    } else if (v.kind === 'musician') {
      const instrument = v.def.instrument || 'guitar'
      actors.push({
        y: py, z: 0,
        draw: () => {
          Art.sitting(g, v.looks[0], 'down', px, py)
          const beat = Math.floor(v.t * 4) % 2
          if (instrument === 'drum') Art.drum(g, px, py + 2, beat)
          else Art.guitar(g, px - 1, py + 1, beat)
        },
      })
      sky.push(() => { for (let i = 0; i < 3; i++) Art.note(g, px + 8 + (i - 1) * 5, py - 8, ((v.t * 0.5) + i / 3) % 1, ['#fff6c0', '#ffc0e0', '#c0e8ff'][i]) })
    } else if (v.kind === 'fisher') {
      actors.push({
        y: py, z: 0,
        draw: () => {
          const s = v.dir === 'left' ? -1 : 1
          Art.sitting(g, v.looks[0], v.dir, px, py)
          const hx = px + 8 + s * 4
          const hy = py + 4
          const tx = hx + s * 14
          const ty = hy - 12
          Art.line(g, hx, hy, tx, ty, '#8a5a30')
          const bx = px + 8 + s * 22
          const by = py + 8
          if (v.caught >= 0 && v.caught < 1.2) {
            // a fish leaps out on the line
            const k = v.caught / 1.2
            const fx = Math.round(bx - s * k * 14)
            const fy = Math.round(by - Math.sin(k * Math.PI) * 18)
            Art.line(g, tx, ty, fx, fy - 2, '#e8e8e8')
            Art.fish(g, fx, fy, s < 0)
            if (v.caught < 0.4) Art.splash(g, bx, by, v.caught / 0.4)
          } else {
            const bob = Math.round(Math.sin(v.t * 3))
            Art.line(g, tx, ty, bx, by - 2 + bob, '#e8e8e8')
            dot('#24161c', bx - 1, by - 2 + bob, 3, 3)
            dot('#e04848', bx, by - 1 + bob)
            dot('#a8c8f0', bx - 3, by + 2, 7, 1)
          }
        },
      })
    } else if (v.kind === 'kite') {
      actors.push({ y: py, z: 0, draw: () => Art.character(g, v.looks[0], v.dir, 0, px, py) })
      const side = v.x % 2 ? 1 : -1
      sky.push(() => {
        const kx = Math.round(px + 8 + side * 18 + Math.sin(v.t * 0.8) * 8)
        const ky = Math.round(py - 46 + Math.sin(v.t * 1.7) * 4)
        Art.line(g, px + 8 + side * 4, py - 2, kx, ky + 6, '#f8f8f8')
        Art.kite(g, kx, ky, v.t, v.def.colors)
      })
    } else if (v.kind === 'walker') {
      const at = lerpPos(v)
      const dp = lerpPos(v.dog)
      const walking = v.moving && v.moving.t < 0.5 ? 1 + (v.step % 2) : 0
      const dogStep = !!(v.dog.moving && v.dog.moving.t < 0.5 && v.dog.step % 2 === 0)
      const wag = v.wait > 0 ? (Math.sin(v.t * 14) > 0 ? 1 : -1) : 0
      actors.push({ y: dp.y, z: 0, draw: () => Art.dog(g, v.dog.dir, dogStep, wag, false, false, Math.round(dp.x), Math.round(dp.y), v.def.coat) })
      actors.push({ y: at.y, z: 0.5, draw: () => Art.character(g, v.looks[0], v.dir, walking, Math.round(at.x), Math.round(at.y)) })
    }
  }

  // Pauly at his desk, with his weights, or dancing to his boombox.
  function paulyDrawing(actors, sky) {
    const px = pauly.x * T
    const py = pauly.y * T
    const t = pauly.t
    if (pauly.activity === 'pc') {
      actors.push({ y: py, z: 0, draw: () => { Art.sitting(g, PAULY.look, pauly.dir, px, py - 2); if (pauly.dir === 'up') Art.chairBack(g, px, py) } })
      if (Math.floor(t * 6) % 2) sky.push(() => { g.fillStyle = '#f8d0b0'; g.fillRect(px + 5 + (Math.floor(t * 12) % 3) * 2, py - 3, 2, 1) }) // tap-tap-typing
    } else if (pauly.activity === 'weights') {
      // up, hold, down, rest
      const phase = (t * 0.7) % 1
      const lift = phase < 0.3 ? phase / 0.3 : phase < 0.5 ? 1 : phase < 0.8 ? 1 - (phase - 0.5) / 0.3 : 0
      actors.push({ y: py, z: 0, draw: () => { Art.character(g, PAULY.look, pauly.dir, 0, px, py); Art.barbell(g, px, py - 2, lift) } })
      if (phase > 0.3 && phase < 0.5) sky.push(() => { g.fillStyle = '#a8d8ff'; g.fillRect(px + 14, py - 12 + Math.round((phase - 0.3) * 20), 1, 2) })
    } else if (pauly.activity === 'dance') {
      // turn on every beat, with a little hop
      const beat = Math.floor(t * 2.2)
      const dir = ['down', 'left', 'up', 'right'][beat % 4]
      const hop = (t * 2.2) % 1 < 0.3 ? 2 : 0
      actors.push({ y: py, z: 0, draw: () => Art.character(g, PAULY.look, state.busy ? pauly.dir : dir, hop ? 1 + (beat % 2) : 0, px, py - hop) })
      actors.push({ y: py, z: 0, draw: () => Art.boombox(g, px + 18, py, t) })
      sky.push(() => { for (let i = 0; i < 2; i++) Art.note(g, px + 24 + i * 6, py - 2, ((t * 0.6) + i / 2) % 1, i ? '#ffc0e0' : '#c0e8ff') })
    }
  }

  function render(dt) {
    if (state.cutscene) {
      // the voyage: fade in from black, sail, fade out to black
      const c = state.cutscene
      Art.voyage(g, Math.min(c.t, c.length), c.withEddie)
      const fade = c.t < 0.5 ? 1 - c.t / 0.5 : c.t > c.length - 0.5 ? Math.min(1, (c.t - (c.length - 0.5)) / 0.5) : 0
      if (fade > 0) {
        g.fillStyle = `rgba(0,0,0,${fade})`
        g.fillRect(0, 0, VIEW_W, VIEW_H)
      }
      return
    }
    const m = map()
    const p = state.player
    const W = m.tiles[0].length * T
    const H = m.tiles.length * T
    const pp = lerpPos(p)
    const target = cameraTarget()
    if (!state.cam) state.cam = { ...target }
    // Glide while a lesson opens or closes; otherwise follow Daisy exactly.
    if (Lesson.open) state.camEase = true
    const k = state.camEase ? Math.min(1, dt * 6) : 1
    state.cam.x += (target.x - state.cam.x) * k
    state.cam.y += (target.y - state.cam.y) * k
    if (!Lesson.open && Math.abs(target.x - state.cam.x) < 0.5 && Math.abs(target.y - state.cam.y) < 0.5) state.camEase = false
    const cx = Math.round(state.cam.x)
    const cy = Math.round(state.cam.y)

    g.fillStyle = '#000'
    g.fillRect(0, 0, VIEW_W, VIEW_H)
    g.save()
    g.translate(-cx, -cy)
    if (m.indoor) Art.roomFrame(g, W, H)

    const x0 = Math.max(0, Math.floor(cx / T))
    const y0 = Math.max(0, Math.floor(cy / T))
    const x1 = Math.min(m.tiles[0].length - 1, Math.floor((cx + VIEW_W) / T))
    const y1 = Math.min(m.tiles.length - 1, Math.floor((cy + VIEW_H) / T))
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) Art.tile(g, m.tiles[y][x], x * T, y * T, x, y, tileAt, state.time, m.theme)
    }

    const furniture = m.furniture || []
    // Furniture that shows progress: the gate, the star chart and the noticeboard.
    for (const f of furniture) {
      if (f.gate) f.open = state.gates.has(f.gate)
      if (f.kind === 'starchart') Object.assign(f, { earned: state.stars.size, total: STARS.length })
      if (f.kind === 'desk') f.tea = state.tea.given.length // Pauly's golden tea set, as far as it's got
      if (f.kind === 'ship' || f.kind === 'windmill' || f.kind === 'windpump') f.time = state.time // bobbing, turning
      if (f.kind === 'noticeboard') {
        f.notes = NOTICES.filter((n) => state.stars.size >= n.stars).length
        f.fresh = f.notes > state.noticesRead
      }
    }
    // Flat things on the ground first: rugs, mats, an open gate, picnic blankets, a stall's back shelves.
    for (const f of furniture) if (!isSolid(f) && !f.tall) Art.furniture(g, f, f.x * T, f.y * T)
    for (const f of furniture) Art.furnitureBack(g, f, f.x * T, f.y * T)
    for (const v of villagers) if (v.kind === 'picnic') Art.blanket(g, v.x * T, v.y * T, v.def.style)

    // Then furniture and everyone else, back to front, so whoever is further down the screen
    // is drawn in front (Hazel stands behind her counter). Eddie goes just behind Daisy on a shared tile.
    const actors = furniture
      .filter((f) => isSolid(f) || f.tall)
      .map((f) => ({ y: (f.y + (f.h || 1) - 1) * T + 0.5, z: 0, draw: () => Art.furniture(g, f, f.x * T, f.y * T) }))
    for (const q of people) {
      if (q.map === state.mapId && present(q)) actors.push({ y: q.y * T, z: 0, draw: () => Art.character(g, q.look, q.dir, 0, q.x * T, q.y * T) })
    }
    const sky = [] // drawn last, over everything
    for (const v of villagers) villagerDrawing(v, actors, sky)
    if (paulyHere()) paulyDrawing(actors, sky)
    const walking = p.moving && p.moving.t < 0.5 ? 1 + (p.step % 2) : 0
    actors.push({ y: pp.y, z: 1, draw: () => Art.character(g, 'daisy', p.dir, walking, Math.round(pp.x), Math.round(pp.y)) })
    if (rabbit) {
      const rp = lerpPos(rabbit)
      const hopping = !!(rabbit.moving && rabbit.moving.t < 0.6)
      actors.push({ y: rp.y, z: 0, draw: () => Art.rabbit(g, Math.round(rp.x), Math.round(rp.y), rabbit && rabbit.dir === 'left', hopping) })
    }
    if (cat) {
      const cp = lerpPos(cat)
      const walking = !!(cat.moving && cat.moving.t < 0.5)
      const flip = cat.dir === 'left'
      actors.push({ y: cp.y, z: 0, draw: () => Art.cat(g, Math.round(cp.x), Math.round(cp.y), flip, walking) })
    }
    if (eddieHere()) {
      const ep = lerpPos(eddie)
      const ex = Math.round(ep.x)
      const ey = Math.round(ep.y)
      const sleeping = eddie.mode === 'mat' && !state.busy && Math.abs(p.x - eddie.x) + Math.abs(p.y - eddie.y) > 2
      const stepping = !!(eddie.moving && eddie.moving.t < 0.5 && eddie.step % 2 === 0)
      actors.push({
        y: ep.y, z: 0,
        draw: () => {
          Art.dog(g, eddie.dir, stepping, eddieWag(), eddie.happy > 0, sleeping, ex, ey)
          if (eddie.happy > 0 && !eddieUnderDaisy()) Art.heart(g, ex, ey, state.time)
          if (sleeping) Art.zzz(g, ex, ey, state.time)
        },
      })
    }
    actors.sort((a, b) => a.y - b.y || a.z - b.z)
    for (const a of actors) a.draw()

    for (const draw of sky) draw()
    const next = nextPupil()
    // A "!" over every pupil here who hasn't had their lesson yet.
    if (!state.busy) {
      for (const q of people) {
        if (q.map === state.mapId && q.lesson && present(q) && !state.passed.has(q.lesson)) Art.marker(g, q.x * T, q.y * T, state.time)
      }
    }

    // The magpie, the strike cue, Daisy's swat, and floating words.
    if (bird.phase !== 'away') Art.magpie(g, bird.x, bird.y, bird.alt, bird.flip, state.time, bird.phase === 'stunned')
    if (bird.carrying && bird.phase === 'leave') Art.coinBit(g, bird.x, bird.y - bird.alt + 4)
    if (strikeWindow()) Art.spark(g, Math.round(pp.x), Math.round(pp.y), state.time)
    if (state.swing > 0) Art.swing(g, Math.round(pp.x), Math.round(pp.y), 1 - state.swing / 0.25)
    g.font = '800 9px Nunito, "Segoe UI", system-ui, sans-serif'
    g.textAlign = 'center'
    for (const f of floaters) {
      const y = Math.round(f.y - f.t * 14)
      g.globalAlpha = Math.max(0, 1 - f.t / 1.4)
      g.fillStyle = '#000'
      g.fillText(f.text, Math.round(f.x) + 1, y + 1)
      g.fillStyle = f.color
      g.fillText(f.text, Math.round(f.x), y)
      g.globalAlpha = 1
    }

    g.restore()

    if (state.warp) {
      const w = state.warp
      g.fillStyle = `rgba(0,0,0,${w.phase === 'out' ? Math.min(1, w.t) : Math.max(0, 1 - w.t)})`
      g.fillRect(0, 0, VIEW_W, VIEW_H)
    }
  }

  // ---------- HUD ----------
  const coinsEl = document.getElementById('coins')
  const goalEl = document.getElementById('goal')
  const treatsEl = document.getElementById('treats')
  const happyEl = document.getElementById('happy')
  const starsEl = document.getElementById('stars')
  const chocEl = document.getElementById('chocolate')
  const helpEl = document.getElementById('help')
  const pieceEl = document.getElementById('piece')
  let hudKey = ''
  function hud() {
    const next = nextPupil()
    // once the road to a pupil is open, the hint stops asking Daisy to pay for it
    const hint = next && (next.gate && state.gates.has(next.gate) && next.hintOpen ? next.hintOpen : next.hint)
    const allPieces = state.tea.given.length === TEA_SET.parts.length
    const goal = state.tea.held.length
      ? 'Take the golden tea set piece home to Pauly'
      : next
        ? hint || `Teach ${next.name}`
        : !allPieces ? 'Give every pupil a perfect lesson to find the golden tea set'
          : !state.voyaged ? 'The golden tea set is whole! Take it to the boat at Costa Azul’s pier'
            : 'Every pupil in both chapters taught! Thanks for playing.'
    const key = `${state.coins}|${goal}|${state.items.treat}|${state.items.chocolate}|${eddie.happy}|${state.stars.size}|${state.paulyHelp}|${state.tea.held.length}`
    if (key === hudKey) return
    hudKey = key
    pieceEl.hidden = !state.tea.held.length
    pieceEl.querySelector('span').textContent = state.tea.held.length
    coinsEl.textContent = `${state.coins}`
    starsEl.querySelector('span').textContent = state.stars.size
    goalEl.textContent = goal
    treatsEl.hidden = !state.items.treat
    treatsEl.querySelector('span').textContent = state.items.treat
    chocEl.hidden = !state.items.chocolate
    chocEl.querySelector('span').textContent = state.items.chocolate
    helpEl.hidden = !state.paulyHelp
    helpEl.querySelector('span').textContent = state.paulyHelp
    happyEl.hidden = !eddie.happy
    happyEl.querySelector('span').textContent = eddie.happy
  }

  // ---------- music ----------
  // Each region has its own tune; the voyage has a sea shanty; lessons are quiet so the rhythm is
  // clear; and while the magpie circles, dives or flies off with coins, or the cat stalks Daisy,
  // a creepy tune plays until they're gone.
  const lessonBox = document.getElementById('lesson-box')
  function soundtrack() {
    if (state.cutscene) return 'voyage'
    if (!lessonBox.hidden) return null
    const pounce = ['circle', 'dive', 'leave'].includes(bird.phase) || (cat && cat.phase === 'stalk')
    if (pounce) return 'danger'
    return Music.forMap(state.mapId, map().theme)
  }

  // ---------- main loop ----------
  let last = performance.now()
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    update(dt)
    render(dt)
    hud()
    Music.want(soundtrack(), Lesson.output)
    requestAnimationFrame(loop)
  }

  // Arriving somewhere: snap the camera and show the place name, like an old adventure game.
  const banner = document.getElementById('banner')
  let bannerTimer = null
  function showBanner(text) {
    banner.textContent = text
    banner.classList.remove('show')
    void banner.offsetWidth
    banner.classList.add('show')
    clearTimeout(bannerTimer)
    bannerTimer = setTimeout(() => banner.classList.remove('show'), 2200)
  }
  // `quiet` skips the place name (the voyage shows its chapter card first).
  function enterMap(id, quiet) {
    const changed = id !== state.mapId
    state.mapId = id
    state.cam = null
    if (!changed) return
    rollVillagers(id)
    if (id === PAULY.map) rollPauly() // he's onto something new every time Daisy comes home
    // a magpie mid-swoop loses track of Daisy when she goes somewhere new
    if (bird.phase !== 'away') Object.assign(bird, { phase: 'away', timer: rand(8, 14), carrying: false })
    rollCritters()
    if (!quiet) showBanner(MAPS[id].name)
  }

  // Pick up where the last session left off, or start a new game.
  // The start screen: one click (or key) lets the page hear the keyboard and play sound.
  const startEl = document.getElementById('start')
  if (startEl) {
    const begin = () => {
      startEl.hidden = true
      Lesson.wake()
      window.focus()
    }
    startEl.addEventListener('click', begin)
    document.addEventListener('keydown', () => { if (!startEl.hidden) begin() }, { once: true })
  }

  const resumed = load()
  if (resumed) {
    enterMap(resumed)
    requestAnimationFrame(loop)
    // a star or tea set piece earned just before the game was closed is still awarded
    run(async () => {
      await checkStars()
      await checkTeaParts()
    })
  } else {
    enterMap(START.map)
    requestAnimationFrame(loop)
    run(talk, 'Daisy', INTRO)
  }

  // For testing in the browser console.
  window.world = { state, people, eddie, bird, pauly, blocked, doorAt, save, rollVillagers, rollPauly, enterMap, spawnRabbit, spawnCat,
    get villagers() { return villagers }, get rabbit() { return rabbit }, get cat() { return cat }, get chase() { return chase },
    stopCritters() { rabbitTimer = catTimer = null }, playVoyage, showChapter, sail, get cutscene() { return state.cutscene } }
})()
