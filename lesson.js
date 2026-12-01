// The lesson mini-game: Daisy plays a pattern, the player answers on the same beat.
// The world calls Lesson.start(lesson, { practice, onFinish }) and gets the result back.
//
// Timing rule: every beat is scheduled on the Web Audio clock, and every key
// press is judged against that same clock. Nothing timing-related uses
// setTimeout, so a missed beat can never push the rest of the phrase late.
const Lesson = (() => {
  'use strict'

  // ---------- tuning ----------
  const WINDOW_PERFECT = 0.05 // seconds either side of the beat
  const WINDOW_GOOD = 0.12
  const COUNT_IN = 4
  const COINS_PER_PASS = 10
  const TIMING_BONUS = 2

  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
  const ARROW = { up: '▲', down: '▼', left: '◀', right: '▶', rest: '◡' }
  const PITCH = { down: 523.25, left: 587.33, up: 659.25, right: 783.99 }
  const SCORES = new Set(['perfect', 'good', 'early', 'late', 'rest', 'gift']) // judgements worth a point
  const TAG = { perfect: 'PERFECT', good: 'GOOD', early: 'EARLY', late: 'LATE', rest: 'SHH ✓', wrong: 'WRONG', miss: 'MISS', gift: 'PAULY ♥' }

  // The picture each subject grows, one piece per beat.
  const PICTURES = {
    counting: {
      title: 'Counting in threes',
      layout: 'tower',
      labels: (l) => l.pattern.map((_, i) => ((i + 1) % 3 === 0 ? String(i + 1) : '')),
      accent: (i) => (i + 1) % 3 === 0,
      sticker: () => '',
    },
    spelling: {
      title: 'Spelling a name',
      layout: 'cards',
      labels: (l) => l.pattern.map((_, i) => ((l.word || '')[i] || '').trim()),
      accent: () => false,
      sticker: () => '',
    },
    times: {
      title: 'Times tables',
      layout: 'crate',
      // apples in groups of `perRow`; each full group shows its running total
      labels: (l) => l.pattern.map((_, i) => ((i + 1) % (l.perRow || 2) === 0 ? String(i + 1) : '')),
      accent: () => false,
      sticker: () => '',
    },
    words: {
      title: 'New words',
      layout: 'wordcards',
      labels: (l) => l.pattern.map((_, i) => (l.words || [])[i] || ''),
      accent: () => false,
      sticker: () => '',
    },
    palette: {
      title: 'Colours',
      layout: 'palette',
      labels: (l) => l.pattern.map((_, i) => (l.words || [])[i] || ''),
      paint: (i, l) => (l.colors || [])[i] || '#ffffff',
      accent: () => false,
      sticker: () => '',
    },
    sky: {
      title: 'Stars',
      layout: 'sky',
      labels: (l) => l.pattern.map(() => ''),
      // spread the stars over the night sky like a constellation (the same every time)
      place: (i, n) => [6 + ((i * 37 + 11) % 88), 8 + ((i * 53 + (i % 3) * 17) % 76)],
      accent: () => false,
      sticker: () => '',
    },
    garden: {
      title: 'Flowers',
      layout: 'garden',
      labels: (l) => l.pattern.map((_, i) => (l.words || [])[i] || ''),
      paint: (i, l) => (l.colors || [])[i] || '#f070a0',
      accent: () => false,
      sticker: () => '',
    },
    clock: {
      title: 'Telling the time',
      layout: 'clock',
      labels: (l) => l.pattern.map((_, i) => String(i + 1)),
      // the hours sit round the face, one o'clock at the top right
      place: (i, n) => {
        const a = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2
        return [50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40]
      },
      accent: () => false,
      sticker: () => '',
    },
    shapes: {
      title: 'Shapes',
      layout: 'shapes',
      labels: (l) => l.pattern.map((_, i) => (l.words || [])[i] || ''),
      paint: (i, l) => (l.colors || [])[i] || '#e04848',
      shape: (i, l) => (l.shapes || [])[i] || 'circle',
      accent: () => false,
      sticker: () => '',
    },
    calendar: {
      title: 'Days of the week',
      layout: 'strip',
      labels: (l) => {
        const days = l.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
        const weekend = l.weekend || 'Wkend'
        let d = 0
        return l.pattern.map((p) => (p === 'rest' ? ((d = 0), weekend) : days[d++ % days.length]))
      },
      accent: () => false,
      sticker: (state) => ({ solid: '☀', wobbly: '☀', rest: '☾', ghost: '·', gap: '·' })[state] || '',
    },
  }

  const $ = (sel) => document.querySelector(sel)
  const el = (tag, cls, text) => {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  const layer = $('#lesson-box')
  let screen = null

  // A list of choices in the box, picked with up/down and Space or Enter (or a click).
  let menu = null
  function setMenu(list, options, pick) {
    menu = { list, options, sel: 0, pick }
    drawMenu()
  }
  function drawMenu() {
    menu.list.innerHTML = ''
    menu.options.forEach((o, i) => {
      const li = el('li', i === menu.sel ? 'sel' : '', o)
      li.onclick = () => { menu.sel = i; choose() }
      menu.list.append(li)
    })
  }
  function choose() {
    const m = menu
    menu = null
    m.list.innerHTML = ''
    m.pick(m.options[m.sel])
  }
  function menuKey(key) {
    if (!menu) return false
    const n = menu.options.length
    if (key === 'ArrowUp') menu.sel = (menu.sel + n - 1) % n
    else if (key === 'ArrowDown') menu.sel = (menu.sel + 1) % n
    else if (key === 'Enter' || key === ' ' || key === 'z' || key === 'Z') { choose(); return true }
    else return false
    drawMenu()
    return true
  }
  let session = null // one visit to the lesson layer: { lesson, practice, onFinish, coins, passed, attempts }

  function showScreen(id) {
    for (const s of layer.querySelectorAll('.lesson-screen')) s.hidden = s.id !== id
    screen = id
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
  }

  function open(s) {
    session = s
    layer.hidden = false
  }

  function close() {
    menu = null
    if (run) stopLesson()
    if (cal) stopCalibration()
    // Pauly's help only counts as used when Daisy finishes from the results screen (Continue),
    // not when she tries again or stops part-way through.
    const fromResults = screen === 'results'
    layer.hidden = true
    screen = null
    const s = session
    session = null
    if (s && s.onFinish) s.onFinish({ pass: s.passed, coins: s.coins, attempts: s.attempts, bonusUsed: s.bonusUsed || 0, prefillUsed: !!s.giftSlots && fromResults, bestScore: s.bestScore, perfect: !!s.perfect })
  }

  // ---------- calibration, saved between visits ----------
  // Browser storage can be blocked (a private window, some embedded viewers): then nothing is remembered.
  const stored = (k) => { try { return localStorage.getItem(k) } catch { return null } }
  const store = (k, v) => { try { localStorage.setItem(k, v) } catch { /* not remembered this time */ } }
  let calibration = Number(stored('daisy.calibration')) || 0 // seconds; positive = player hears/taps late
  const ms = (s) => `${s >= 0 ? '+' : '−'}${Math.round(Math.abs(s) * 1000)} ms`

  // ---------- sound ----------
  let ctx = null
  let master = null
  let muted = false

  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      master = ctx.createGain()
      master.gain.value = muted ? 0 : 1
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }

  // A separate volume node per lesson, so stopping a lesson silences its queued notes.
  function newBus() {
    const b = ctx.createGain()
    b.connect(master)
    return b
  }

  // The audio clock time that is coming out of the speakers at a given page time.
  // Using it for both visuals and judging keeps the pulse, the sound and the
  // judgement lined up even when the sound card adds delay.
  function heard(perfMs = performance.now()) {
    const ts = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null
    if (ts && ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (perfMs - ts.performanceTime) / 1000
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0)
  }

  function tone(bus, freq, when, { dur = 0.16, type = 'square', vol = 0.1, cutoff = 0 } = {}) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, when)
    g.gain.exponentialRampToValueAtTime(vol, when + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur)
    if (cutoff) {
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = cutoff
      o.connect(f)
      f.connect(g)
    } else {
      o.connect(g)
    }
    g.connect(bus)
    o.start(when)
    o.stop(when + dur + 0.05)
  }

  const sfx = {
    tick: (bus, t, accent) => tone(bus, accent ? 1760 : 1320, t, { type: 'triangle', dur: 0.05, vol: accent ? 0.25 : 0.15 }),
    softTick: (bus, t) => tone(bus, 1200, t, { type: 'triangle', dur: 0.03, vol: 0.05 }),
    note: (bus, dir, t, muffled) => tone(bus, PITCH[dir], t, { dur: 0.2, vol: muffled ? 0.07 : 0.1, cutoff: muffled ? 700 : 0 }),
    chime: (bus, t) => {
      tone(bus, 1567.98, t, { type: 'sine', dur: 0.25, vol: 0.08 })
      tone(bus, 2093, t + 0.05, { type: 'sine', dur: 0.3, vol: 0.06 })
    },
    bonk: (bus, t) => {
      tone(bus, 98, t, { type: 'sawtooth', dur: 0.22, vol: 0.18, cutoff: 500 })
      tone(bus, 92, t, { type: 'square', dur: 0.22, vol: 0.08, cutoff: 400 })
    },
  }

  // A little rising fanfare for earning a star.
  function jingle() {
    audio()
    const t = ctx.currentTime + 0.05
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(master, f, t + i * 0.11, { type: 'triangle', dur: 0.3, vol: 0.14 }))
    tone(master, 1567.98, t + 0.48, { type: 'sine', dur: 0.6, vol: 0.08 })
  }

  // Little sounds for things that happen in the world.
  function effect(name) {
    if (!ctx) return // sound starts with the first lesson or key press that opens it
    const t = ctx.currentTime + 0.01
    if (name === 'caw') {
      for (const k of [0, 0.22]) {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'sawtooth'
        o.frequency.setValueAtTime(1100, t + k)
        o.frequency.exponentialRampToValueAtTime(520, t + k + 0.16)
        g.gain.setValueAtTime(0.0001, t + k)
        g.gain.exponentialRampToValueAtTime(0.08, t + k + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + k + 0.18)
        o.connect(g)
        g.connect(master)
        o.start(t + k)
        o.stop(t + k + 0.2)
      }
    } else if (name === 'swish') {
      tone(master, 1800, t, { type: 'triangle', dur: 0.06, vol: 0.06 })
      tone(master, 1200, t + 0.03, { type: 'triangle', dur: 0.06, vol: 0.05 })
    } else if (name === 'bonk') {
      tone(master, 220, t, { type: 'square', dur: 0.08, vol: 0.12, cutoff: 900 })
      ;[1318.5, 1046.5, 880].forEach((f, i) => tone(master, f, t + 0.08 + i * 0.07, { type: 'sine', dur: 0.15, vol: 0.06 }))
    } else if (name === 'stolen') {
      ;[987.8, 783.99, 587.33].forEach((f, i) => tone(master, f, t + i * 0.09, { type: 'square', dur: 0.12, vol: 0.07, cutoff: 2000 }))
    } else if (name === 'bark') {
      for (const k of [0, 0.16]) {
        tone(master, 330, t + k, { type: 'square', dur: 0.08, vol: 0.1, cutoff: 1200 })
        tone(master, 250, t + k + 0.03, { type: 'square', dur: 0.06, vol: 0.08, cutoff: 900 })
      }
    } else if (name === 'hiss') {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      const f = ctx.createBiquadFilter()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(3200, t)
      o.frequency.linearRampToValueAtTime(2400, t + 0.4)
      f.type = 'highpass'
      f.frequency.value = 1800
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.05)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
      o.connect(f)
      f.connect(g)
      g.connect(master)
      o.start(t)
      o.stop(t + 0.5)
    } else if (name === 'boing') {
      tone(master, 520, t, { type: 'triangle', dur: 0.08, vol: 0.06 })
      tone(master, 780, t + 0.06, { type: 'triangle', dur: 0.08, vol: 0.05 })
    } else if (name === 'splash') {
      tone(master, 300, t, { type: 'triangle', dur: 0.12, vol: 0.05, cutoff: 800 })
    }
  }

  function toggleMute() {
    muted = !muted
    if (master) master.gain.value = muted ? 0 : 1
    $('#sound').textContent = muted ? 'Sound off' : 'Sound on'
  }

  // ---------- the lesson ----------
  let run = null // the attempt in progress

  // bonus (optional): { coins, uses, label } — extra coins on each pass, for up to `uses` passes.
  // prefill (optional): how many notes are already filled in (Pauly's help), the same ones on every try.
  // best (optional): the best score from earlier visits, { score, total, perfect }.
  function start(lesson, { practice = false, onFinish, bonus = null, prefill = 0, best = null } = {}) {
    open({ lesson, practice, onFinish, coins: 0, passed: false, attempts: 0, bonus: bonus && { ...bonus }, bonusUsed: 0, prefill, best, bestScore: null, perfect: false })
    startLesson()
  }

  // Where the beat is right now, for things in the world that move in time (Eddie's tail).
  function beat() {
    const r = run
    if (!r || r.finished || !ctx) return null
    const t = heard()
    const g = (t - r.t0) / r.beat
    if (g < 0 || g >= COUNT_IN * 2 + r.span * 2) return null
    const index = Math.floor(g)
    const slot = t < r.c2 ? slotAt(r, r.demo0, t) : slotAt(r, r.r0, t)
    return { index, pulse: Math.max(0, 1 - (g - index) * 3), rest: slot >= 0 && r.slots[slot].want === 'rest' }
  }

  function startLesson() {
    menu = null
    audio()
    const { lesson, practice } = session
    const N = lesson.pattern.length
    const beat = 60 / (lesson.bpm * (practice ? 0.5 : 1))
    // When each note falls, in beats from the start of the phrase. One per beat unless the
    // lesson gives `times` (an offbeat sits halfway between two beats, like 2.5).
    const at = lesson.times || lesson.pattern.map((_, i) => i)
    const span = Math.ceil(Math.max(...at) + 1) // the phrase's length in whole beats
    // Each note's window reaches halfway to its neighbours (half a beat at the ends).
    const lo = at.map((a, i) => (i ? (a - at[i - 1]) / 2 : 0.5))
    const hi = at.map((a, i) => (i < N - 1 ? (at[i + 1] - a) / 2 : 0.5))
    const bus = newBus()
    const t0 = ctx.currentTime + 0.8 // first count-in tick
    const demo0 = t0 + COUNT_IN * beat // the start of Daisy's phrase
    const c2 = demo0 + span * beat // second count-in
    const r0 = c2 + COUNT_IN * beat // the start of the player's phrase

    // Schedule every sound now, on the audio clock.
    for (let k = 0; k < COUNT_IN; k++) {
      sfx.tick(bus, t0 + k * beat, k === 0)
      sfx.tick(bus, c2 + k * beat, k === 0)
    }
    lesson.pattern.forEach((dir, i) => {
      if (dir === 'rest') sfx.softTick(bus, demo0 + at[i] * beat)
      else sfx.note(bus, dir, demo0 + at[i] * beat, false)
    })
    for (let k = 0; k < span; k++) sfx.softTick(bus, r0 + k * beat)

    // Pauly's help: a few random notes are already filled in, and play themselves. They're picked once
    // per visit, so "Try again" keeps the same notes filled in.
    if (session.prefill > 0 && !practice && !session.giftSlots) {
      const notes = lesson.pattern.map((d, i) => (d === 'rest' ? -1 : i)).filter((i) => i >= 0)
      const picked = new Set()
      while (picked.size < Math.min(session.prefill, notes.length)) picked.add(notes[Math.floor(Math.random() * notes.length)])
      session.giftSlots = [...picked]
    }
    const gifts = new Set(session.giftSlots || [])
    for (const i of gifts) sfx.note(bus, lesson.pattern[i], r0 + at[i] * beat, false)

    // Build the screen.
    const pic = PICTURES[lesson.subject]
    $('#l-title').textContent = `${lesson.pupil}: ${lesson.title || pic.title}`
    $('#l-mode').textContent = practice ? 'practice, half speed' : `pass ${lesson.passAt}/${N}`

    const track = $('#track')
    track.innerHTML = ''
    track.style.gridTemplateColumns = `repeat(${N}, minmax(0, 1fr))` // longer lessons get narrower boxes
    track.classList.toggle('long', N > 12)
    const boxes = lesson.pattern.map((dir, i) => {
      const off = at[i] % 1 !== 0
      const box = el('div', 'box' + (dir === 'rest' ? ' rest-slot' : '') + (off ? ' off' : '') + (gifts.has(i) ? ' gift-slot' : ''))
      box.append(el('div', 'arrow', ''), el('div', 'tag', gifts.has(i) ? '♥' : off ? '&' : ''))
      track.append(box)
      return box
    })

    const picture = $('#picture')
    picture.innerHTML = ''
    picture.className = 'picture ' + pic.layout
    const labels = pic.labels(lesson)
    if (lesson.perRow) picture.style.setProperty('--per-row', lesson.perRow)
    const pieces = lesson.pattern.map((_, i) => {
      const p = el('div', 'piece' + (pic.accent(i) ? ' accent' : ''))
      if (pic.paint) p.style.setProperty('--paint', pic.paint(i, lesson))
      if (pic.shape) p.dataset.shape = pic.shape(i, lesson)
      if (pic.place) {
        const [x, y] = pic.place(i, N)
        p.style.left = `${x}%`
        p.style.top = `${y}%`
      }
      p.append(el('span', 'label', labels[i]), el('span', 'sticker', ''))
      p.dataset.state = 'empty'
      picture.append(p)
      return p
    })

    run = {
      lesson, practice, bus, beat, N, at, lo, hi, span, t0, demo0, c2, r0, gifts,
      slots: lesson.pattern.map((want) => ({ want, j: null, dt: 0 })),
      boxes, pieces, pic, shown: -1, phase: null, finished: false,
    }
    $('#popup').className = 'popup'
    showScreen('lesson')
    requestAnimationFrame(frame)
  }

  function setPiece(i, state) {
    const p = run.pieces[i]
    p.dataset.state = state
    p.querySelector('.sticker').textContent = run.pic.sticker(state)
  }

  const SPEECH = {
    ready: (l) => l.intro,
    count: () => 'Listen first…',
    demo: () => 'Watch me!',
    count2: () => 'Your turn! Ready…',
    response: (l) => (l.guided ? 'Your turn! Follow the faint arrows.' : 'Your turn!'),
  }

  // The slot whose window holds time t, for a phrase starting at `start`; -1 if none.
  function slotAt(r, start, t) {
    const x = (t - start) / r.beat
    for (let i = 0; i < r.N; i++) if (x >= r.at[i] - r.lo[i] && x < r.at[i] + r.hi[i]) return i
    return -1
  }

  // The last slot Daisy has already played by time t.
  function lastPlayed(r, t) {
    let k = -1
    for (let i = 0; i < r.N; i++) if (r.demo0 + r.at[i] * r.beat <= t) k = i
    return k
  }

  function frame() {
    const r = run
    if (!r || r.finished) return
    const t = heard()
    const b = r.beat
    const N = r.N
    const g = (t - r.t0) / b // beats since the first tick
    const gi = Math.floor(g)
    const frac = g - gi

    // The visual pulse follows the beat you hear, so the game works with the sound off.
    const pulsing = g >= 0 && gi < COUNT_IN * 2 + r.span * 2
    $('#pulse').style.setProperty('--p', pulsing ? Math.max(0, 1 - frac * 3).toFixed(3) : 0)

    let phase
    let count = ''
    let current = -1
    if (g < 0) phase = 'ready'
    else if (gi < COUNT_IN) { phase = 'count'; count = gi + 1 }
    else if (gi < COUNT_IN + r.span) { phase = 'demo'; current = lastPlayed(r, t) }
    else if (gi < COUNT_IN * 2 + r.span) { phase = 'count2'; count = gi - COUNT_IN - r.span + 1 }
    else {
      phase = 'response'
      current = slotAt(r, r.r0, t) // the slot whose window is open
    }

    if (phase !== r.phase) {
      r.phase = phase
      const said = SPEECH[phase](r.lesson)
      $('#speech').textContent = said
      $('#speech').classList.toggle('long', said.length > 50) // long intros get a smaller font so they fit
      if (phase === 'count2') {
        // Hide the arrows: the player answers from memory (guided lessons show a faint hint).
        r.boxes.forEach((box) => { box.classList.add('recall'); box.classList.remove('demo-lit') })
      }
    }
    $('#count').textContent = count

    // Daisy's demonstration: light each slot and add a ghost piece on its beat.
    const demoUpTo = lastPlayed(r, t)
    while (r.shown < demoUpTo) {
      r.shown++
      const box = r.boxes[r.shown]
      box.querySelector('.arrow').textContent = ARROW[r.slots[r.shown].want]
      box.classList.add('demo-lit')
      setPiece(r.shown, 'ghost')
    }

    r.boxes.forEach((box, i) => {
      box.classList.toggle('current', i === current)
      box.classList.toggle('hint', r.lesson.guided && phase === 'response' && i === current)
    })

    // Close slots whose window has passed: a note slot with no key is a miss, a rest slot passes.
    if (phase === 'response') {
      const tt = t - calibration
      r.slots.forEach((s, i) => {
        if (s.j) return
        if (r.gifts.has(i)) { if (tt >= r.r0 + r.at[i] * b) judge(i, 'gift', 0) } // Pauly's notes fill in on their beat
        else if (tt > r.r0 + (r.at[i] + r.hi[i]) * b) judge(i, s.want === 'rest' ? 'rest' : 'miss', 0)
      })
      if (r.slots.every((s) => s.j)) {
        finishLesson()
        return
      }
    }
    requestAnimationFrame(frame)
  }

  function lessonKey(dir, e) {
    const r = run
    if (!r || r.finished) return
    const tt = heard(e.timeStamp || performance.now()) - calibration
    const i = slotAt(r, r.r0, tt) // each key belongs to the nearest slot
    if (i < 0) return
    const s = r.slots[i]
    if (s.j || r.gifts.has(i)) return // only the first key in a slot counts; Pauly's notes are already done
    const dt = tt - (r.r0 + r.at[i] * r.beat)
    const at = ctx.currentTime
    let j
    if (s.want === 'rest' || dir !== s.want) {
      j = 'wrong'
      sfx.bonk(r.bus, at)
    } else {
      const a = Math.abs(dt)
      j = a <= WINDOW_PERFECT ? 'perfect' : a <= WINDOW_GOOD ? 'good' : dt < 0 ? 'early' : 'late'
      sfx.note(r.bus, dir, at, j === 'early' || j === 'late')
      if (j === 'perfect') sfx.chime(r.bus, at + 0.02)
    }
    judge(i, j, dt)
  }

  function judge(i, j, dt) {
    const r = run
    const s = r.slots[i]
    s.j = j
    s.dt = dt
    const box = r.boxes[i]
    box.classList.remove('recall', 'demo-lit')
    box.classList.add(j)
    box.querySelector('.arrow').textContent = j === 'wrong' ? '✕' : ARROW[s.want]
    box.querySelector('.tag').textContent = TAG[j]

    if (j === 'rest') setPiece(i, 'rest')
    else if (SCORES.has(j)) {
      setPiece(i, 'solid')
      // A right answer sorts out any wobbly pieces before it.
      r.pieces.forEach((p, k) => { if (k < i && p.dataset.state === 'wobbly') setPiece(k, 'solid') })
    } else setPiece(i, j === 'wrong' ? 'wobbly' : 'gap')

    const pop = $('#popup')
    pop.className = 'popup'
    void pop.offsetWidth // restart the animation
    pop.className = 'popup pop ' + j
    pop.textContent = TAG[j]
  }

  function finishLesson() {
    const r = run
    r.finished = true
    // The picture is always finished at the end, mistakes and all.
    r.pieces.forEach((p, i) => {
      if (p.dataset.state === 'wobbly' || p.dataset.state === 'gap') setPiece(i, r.slots[i].want === 'rest' ? 'rest' : 'solid')
    })
    $('#speech').textContent = 'Well done. Let’s see how it went.'
    $('#speech').classList.remove('long')
    setTimeout(() => {
      if (run !== r) return
      stopLesson()
      showResults(r)
    }, 1200)
  }

  function stopLesson() {
    const r = run
    run = null
    if (!r) return
    // Let any last note ring out, then cut whatever is still queued.
    setTimeout(() => r.bus.disconnect(), r.finished ? 400 : 0)
  }

  // ---------- results ----------
  function showResults(r) {
    const { lesson, practice, slots, N } = r
    const n = (j) => slots.filter((s) => s.j === j).length
    const points = slots.filter((s) => SCORES.has(s.j)).length
    const perfects = n('perfect')
    const pass = points >= lesson.passAt
    const bonus = perfects >= lesson.perfectsForBonus
    const extra = session.bonus && session.bonus.uses > 0 && pass && !practice ? session.bonus.coins : 0
    if (extra) {
      session.bonus.uses--
      session.bonusUsed++
    }
    const coins = !practice && pass ? COINS_PER_PASS + (bonus ? TIMING_BONUS : 0) + extra : 0

    session.attempts++
    if (pass && !practice) session.passed = true
    session.coins += coins

    $('#r-title').textContent = pass ? 'Lesson passed!' : 'Not quite. Try again?'
    $('#r-sub').textContent = pass
      ? `${lesson.pupil} learned it.`
      : `${lesson.pupil} needs ${lesson.passAt - points} more right to pass.`

    const dots = $('#r-dots')
    dots.innerHTML = ''
    slots.forEach((s, i) => {
      const d = el('span', 'dot ' + s.j)
      const timing = SCORES.has(s.j) && s.j !== 'rest' ? ` (${ms(s.dt)})` : ''
      d.title = `Beat ${i + 1}: ${TAG[s.j]}${timing}`
      dots.append(d)
    })

    const played = slots.filter((s) => SCORES.has(s.j) && s.j !== 'rest' && s.j !== 'gift')
    const avg = played.length ? played.reduce((a, s) => a + s.dt, 0) / played.length : 0
    const tendency = !played.length ? '' : avg > 0.015 ? ` · you tend to play late (${ms(avg)})` : avg < -0.015 ? ` · you tend to play early (${ms(avg)})` : ' · right on the beat'
    const helped = n('gift') ? ` (Pauly filled in ${n('gift')})` : ''
    $('#r-stats').textContent =
      `Correct ${points}/${N}${helped} · Perfect ${perfects} · Early/late ${n('early') + n('late')} · Wrong ${n('wrong')} · Missed ${n('miss')}${tendency}`

    const parts = [`+${COINS_PER_PASS} for the lesson`]
    if (bonus) parts.push(`+${TIMING_BONUS} timing bonus`)
    if (extra) parts.push(`+${extra} ${session.bonus.label}`)
    $('#r-coins').textContent = practice
      ? 'Practice: no coins or stars.'
      : !pass
        ? 'No coins this time. Repeat lessons always pay when you pass.'
        : `${parts.join(', ')} = ${coins} coins` +
          (bonus ? '' : ` (the timing bonus needs ${lesson.perfectsForBonus} Perfects; you got ${perfects})`)

    // Best score: notes Daisy got right herself (Pauly's don't count). A perfect lesson is every
    // note right with no help, and it's what the golden tea set asks for.
    const gifts = n('gift')
    const own = points - gifts
    const before = Math.max(session.best ? session.best.score : -1, session.bestScore ?? -1)
    const perfectRun = !practice && gifts === 0 && points === N
    let bestLine = ''
    if (!practice) {
      session.bestScore = Math.max(session.bestScore ?? -1, own)
      if (perfectRun) session.perfect = true
      const best = Math.max(before, own)
      if (perfectRun) bestLine = `★ Perfect lesson! Every note right, all on your own. Best: ${N}/${N}`
      else if (own > before) bestLine = `New best: ${own}/${N}!`
      else bestLine = `Best: ${best}/${N}${session.best && session.best.perfect ? ' ★' : ''}`
      if (gifts && points === N) bestLine += ' (Pauly’s notes don’t count towards a perfect lesson)'
    }
    $('#r-best').textContent = bestLine
    $('#r-best').classList.toggle('perfect', perfectRun)

    showScreen('results')
    setMenu($('#r-choices'), ['Continue', 'Try again'], (o) => (o === 'Continue' ? close() : startLesson()))
  }

  // ---------- calibration ----------
  let cal = null
  const CAL_TAPS = 8
  const CAL_BEAT = 0.6 // 100 bpm

  function calibrate(onDone) {
    open({ onFinish: onDone ? () => onDone() : null, coins: 0, passed: false, attempts: 0 })
    startCalibration()
  }

  function startCalibration() {
    audio()
    const bus = newBus()
    const t0 = ctx.currentTime + 0.8
    const taps0 = t0 + COUNT_IN * CAL_BEAT
    for (let k = 0; k < COUNT_IN; k++) sfx.tick(bus, t0 + k * CAL_BEAT, k === 0)
    for (let k = 0; k < CAL_TAPS; k++) sfx.note(bus, 'up', taps0 + k * CAL_BEAT, false)
    cal = { bus, t0, taps0, offsets: new Array(CAL_TAPS).fill(null), done: false, result: null }
    $('#c-line').querySelectorAll('.mark').forEach((m) => m.remove())
    $('#c-result').textContent = ''
    $('#c-now').textContent = ms(calibration)
    $('#c-choices').innerHTML = ''
    menu = null
    showScreen('calibrate')
    requestAnimationFrame(calFrame)
  }

  function calFrame() {
    if (!cal || cal.done) return
    const t = heard()
    const g = (t - cal.t0) / CAL_BEAT
    const gi = Math.floor(g)
    const on = g >= 0 && gi < COUNT_IN + CAL_TAPS
    $('#c-pulse').style.setProperty('--p', on ? Math.max(0, 1 - (g - gi) * 3).toFixed(3) : 0)
    $('#c-count').textContent = g < 0 ? '' : gi < COUNT_IN ? gi + 1 : on ? '●' : ''
    if (t > cal.taps0 + (CAL_TAPS - 0.5) * CAL_BEAT) {
      cal.done = true
      finishCalibration()
      return
    }
    requestAnimationFrame(calFrame)
  }

  function calKey(e) {
    const t = heard(e.timeStamp || performance.now())
    const k = Math.round((t - cal.taps0) / CAL_BEAT)
    if (k < 0 || k >= CAL_TAPS || cal.offsets[k] !== null) return
    const off = t - (cal.taps0 + k * CAL_BEAT)
    cal.offsets[k] = off
    const mark = el('div', 'mark')
    mark.style.left = `${Math.max(0, Math.min(100, 50 + (off / 0.3) * 50))}%`
    mark.title = ms(off)
    $('#c-line').append(mark)
  }

  function finishCalibration() {
    const got = cal.offsets.filter((o) => o !== null).sort((a, b) => a - b)
    if (got.length < 5) {
      $('#c-result').textContent = `Only ${got.length} of ${CAL_TAPS} taps landed. Try again and press Space on each tick.`
    } else {
      const mid = got.length >> 1
      cal.result = got.length % 2 ? got[mid] : (got[mid - 1] + got[mid]) / 2 // the median ignores one stray tap
      const way = cal.result > 0.005 ? 'after' : cal.result < -0.005 ? 'before' : 'right on'
      $('#c-result').textContent = `Your taps land ${Math.round(Math.abs(cal.result) * 1000)} ms ${way} the beat. Save to use this in every lesson.`
    }
    const options = cal.result === null ? ['Try again', 'Reset to 0', 'Back'] : ['Save', 'Try again', 'Reset to 0', 'Back']
    setMenu($('#c-choices'), options, (o) => {
      if (o === 'Save') saveCalibration(cal.result)
      else if (o === 'Try again') { stopCalibration(); startCalibration() }
      else if (o === 'Reset to 0') saveCalibration(0)
      else close()
    })
  }

  function stopCalibration() {
    if (!cal) return
    cal.done = true
    cal.bus.disconnect()
    cal = null
  }

  function saveCalibration(value) {
    calibration = value
    store('daisy.calibration', String(value))
    close()
  }

  // ---------- controls ----------
  // Registered before the world's own key handler, so while a lesson is open the world never sees its keys.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      if (!e.repeat) toggleMute()
      e.stopImmediatePropagation()
      return
    }
    if (!session) return
    e.stopImmediatePropagation()
    if (e.repeat) return
    if (screen === 'lesson') {
      if (KEYS[e.key]) { e.preventDefault(); lessonKey(KEYS[e.key], e) }
      else if (e.key === 'Escape') close()
    } else if (screen === 'calibrate') {
      if (e.key === ' ' && cal && !cal.done) { e.preventDefault(); calKey(e) }
      else if (menuKey(e.key)) e.preventDefault()
      else if (e.key === 'Escape') close()
    } else if (screen === 'results') {
      if (menuKey(e.key)) e.preventDefault()
      else if (e.key === 'r' || e.key === 'R') startLesson()
      else if (e.key === 'Escape') close()
    }
  })

  // For testing in the browser console.
  window.daisy = { get run() { return run }, get cal() { return cal }, get calibration() { return calibration }, heard: () => heard() }

  return {
    start,
    beat,
    jingle,
    effect,
    wake: () => audio(), // sound can only start after the player presses a key
    calibrate,
    toggleMute,
    title: (lesson) => lesson.title || PICTURES[lesson.subject].title,
    get open() { return !!session },
    get muted() { return muted },
    get output() { return ctx ? { ctx, master } : null }, // for the background music (null until sound has started)
  }
})()
