// Background music: a little chiptune tracker, played live with the Web Audio API.
// Each region has its own looping tune, there's a sea shanty for the voyage, and an ominous
// tune takes over while the magpie or the angry cat are getting ready to pounce.
// Music stops during lessons, so it never gets in the way of the rhythm.
//
// How a tune is written: each track is a list of steps (bars split by | just for reading).
//   C5, F#4, Bb3  a note (letter, optional # or b, octave)
//   -             hold the note before it one more step
//   .             silence
// Drum tracks use k (kick), s (snare) and h (hi-hat).
// `steps` is how many steps make one beat (2 = eighth notes, 3 = triplets for a 6/8 lilt).
// Tracks: lead (a soft square wave), arp (a thin, quiet square), bass (triangle), drums (noise).
const SONGS = {
  // Daisy's cottage: a gentle kettle-on-the-stove lullaby
  home: {
    bpm: 80, steps: 2,
    lead: 'E5 - G5 - C6 - B5 A5 | G5 - - - E5 - - . | F5 - A5 - G5 - E5 C5 | D5 - - - - - . . | E5 - G5 - C6 - D6 E6 | D6 - C6 - A5 - - . | G5 - E5 - D5 - E5 D5 | C5 - - - - - . .',
    bass: 'C3 - G3 - C3 - G3 - | C3 - G3 - E3 - G3 - | F3 - C4 - F3 - C4 - | G3 - D4 - G3 - B3 - | C3 - G3 - A3 - E3 - | F3 - C4 - F3 - A3 - | G3 - D4 - G3 - B3 - | C3 - G3 - C3 - . .',
    drums: 'h . . . . . . .',
  },
  // Applecross: a bouncy village morning
  applecross: {
    bpm: 108, steps: 2,
    lead: 'G5 . B5 . D6 - B5 . | C6 . A5 . F#5 - D5 . | G5 . B5 . D6 - E6 . | D6 - - - - . . . | E6 . D6 . C6 . B5 . | A5 . B5 . C6 - A5 . | B5 . G5 . A5 . F#5 . | G5 - - - - . . .',
    bass: 'G2 . D3 . G2 . D3 . | D3 . A3 . D3 . F#3 . | G2 . D3 . C3 . G3 . | D3 . A3 . D3 . A3 . | C3 . G3 . C3 . G3 . | D3 . A3 . D3 . A3 . | G2 . D3 . D3 . A3 . | G2 . D3 . G2 . . .',
    drums: 'k . h . s . h . | k . h k s . h .',
  },
  // Fernhollow: a flowing brook, with a rippling arpeggio
  fernhollow: {
    bpm: 96, steps: 2,
    lead: 'A5 - - C6 Bb5 - A5 - | G5 - - - F5 - - . | A5 - C6 - D6 - C6 A5 | G5 - - - - - . . | Bb5 - A5 - G5 - F5 - | E5 - F5 - G5 - - . | A5 - G5 - F5 - E5 - | F5 - - - - - . .',
    arp: 'F4 A4 C5 A4 F4 A4 C5 A4 | C4 E4 G4 E4 C4 E4 G4 E4 | Bb3 D4 F4 D4 Bb3 D4 F4 D4 | C4 E4 G4 E4 C4 E4 G4 E4 | Bb3 D4 F4 D4 Bb3 D4 F4 D4 | C4 E4 G4 E4 C4 E4 G4 E4 | D4 F4 A4 F4 D4 F4 A4 F4 | F4 A4 C5 A4 F4 A4 C5 A4',
    bass: 'F2 - - - F3 - - - | C3 - - - C3 - - - | Bb2 - - - Bb2 - - - | C3 - - - C3 - - - | Bb2 - - - Bb2 - - - | C3 - - - C3 - - - | D3 - - - D3 - - - | F2 - - - F3 - - -',
    drums: 'h . . h . . h .',
  },
  // Sakurazaka: a plucked koto tune in a Japanese scale
  sakura: {
    bpm: 88, steps: 2,
    lead: 'A5 . B5 C6 . . E6 . | F6 - E6 - C6 - . . | B5 . C6 E6 . . B5 . | A5 - - - - - . . | E5 . F5 A5 . . B5 . | C6 - B5 - A5 - . . | F5 . E5 . C5 . B4 . | A4 - - - - - . .',
    bass: 'A2 - - - E3 - - - | F2 - - - C3 - - - | E2 - - - B2 - - - | A2 - - - E3 - - - | C3 - - - E3 - - - | F2 - - - C3 - - - | E2 - - - B2 - - - | A2 - - - E3 - - -',
    drums: 'k . . . . . h . | . . h . k . . .',
  },
  // Costa Azul: a sunny little tarantella, in a lilting 6/8
  costa: {
    bpm: 116, steps: 3,
    lead: 'E5 F5 G5 C6 - G5 | A5 G5 F5 E5 - . | D5 E5 F5 B5 - F5 | G5 F5 E5 D5 - . | E5 F5 G5 C6 - E6 | D6 C6 B5 A5 - . | G5 A5 B5 D6 - B5 | C6 - - . . .',
    bass: 'C3 . G3 C3 . G3 | F2 . C3 F2 . C3 | G2 . D3 G2 . D3 | G2 . D3 B2 . G2 | C3 . G3 C3 . G3 | F2 . C3 A2 . F2 | G2 . D3 G2 . B2 | C3 . G3 C3 . .',
    drums: 'k . h s . h',
  },
  // The Oasis of Zahra: a warm desert breeze, with a doum-tak drum
  zahra: {
    bpm: 92, steps: 2,
    lead: 'D5 - Eb5 F#5 - G5 A5 - | G5 F#5 Eb5 - D5 - - . | A5 - Bb5 A5 G5 F#5 G5 - | F#5 - Eb5 - D5 - - . | D6 - C6 Bb5 A5 - Bb5 A5 | G5 - F#5 G5 A5 - - . | G5 F#5 Eb5 F#5 G5 - F#5 Eb5 | D5 - - - - - . .',
    bass: 'D3 . . D3 . . A2 . | D3 . . D3 . . A2 . | G2 . . G2 . . D3 . | D3 . . D3 . . A2 . | G2 . . G2 . . D3 . | C3 . . C3 . . G2 . | G2 . . G2 . . A2 . | D3 . . D3 . . A2 .',
    drums: 'k . . s . s k .',
  },
  // Jade Harbour: a lantern-lit pentatonic melody
  jade: {
    bpm: 96, steps: 2,
    lead: 'E5 - G5 A5 G5 - E5 D5 | E5 - - - - - . . | G5 - A5 C6 D6 - C6 A5 | G5 - - - - - . . | C6 - A5 G5 E5 - G5 A5 | D5 - E5 G5 A5 - - . | G5 - E5 D5 C5 - D5 E5 | C5 - - - - - . .',
    arp: 'C5 . G4 . E5 . G4 . | A4 . E4 . C5 . E4 .',
    bass: 'C3 - G3 - C3 - G3 - | A2 - E3 - A2 - E3 - | F2 - C3 - F2 - C3 - | G2 - D3 - G2 - D3 - | A2 - E3 - A2 - E3 - | F2 - C3 - F2 - C3 - | G2 - D3 - G2 - D3 - | C3 - G3 - C3 - . .',
    drums: 'k . h . k h s .',
  },
  // Bloemendam: a barrel-organ windmill waltz, in 3/4
  dutch: {
    bpm: 132, steps: 2,
    lead: 'A5 - - - C6 - | Bb5 - A5 - G5 - | F5 - - - A5 - | G5 - - - - . | G5 - - - Bb5 - | A5 - G5 - F5 - | E5 - G5 - C6 - | A5 - - - - . | A5 - - - C6 - | D6 - C6 - Bb5 - | A5 - F5 - D5 - | C5 - - - - . | E5 - G5 - Bb5 - | A5 - G5 - E5 - | F5 - - - - - | F5 - - - . .',
    bass: 'F2 - A3 - C4 - | C3 - E3 - G3 - | F2 - A3 - C4 - | C3 - E3 - G3 - | C3 - E3 - G3 - | F2 - A3 - C4 - | C3 - E3 - G3 - | F2 - A3 - C4 - | F2 - A3 - C4 - | Bb2 - D3 - F3 - | F2 - A3 - C4 - | C3 - E3 - G3 - | C3 - E3 - G3 - | C3 - E3 - G3 - | F2 - A3 - C4 - | F2 - A3 - C4 -',
    drums: 'k . h . h .',
  },
  // Wattle Creek: a lazy billabong sunset, over a droning bass and clapsticks
  outback: {
    bpm: 90, steps: 2,
    lead: 'F#5 - A5 - B5 - A5 F#5 | E5 - - - D5 - - . | F#5 - A5 - D6 - B5 A5 | B5 - - - - - . . | D6 - B5 A5 F#5 - E5 - | F#5 - A5 - E5 - - . | D5 - E5 F#5 A5 - F#5 E5 | D5 - - - - - . .',
    bass: 'D2 - - - - - - - | D2 - - - A2 - - - | G2 - - - - - - - | A2 - - - - - - - | B2 - - - - - - - | A2 - - - - - - - | G2 - - - A2 - - - | D2 - - - - - - -',
    drums: 'h . . h . . h .',
  },
  // Mbuyu Village: a sunny, bouncy tune with a highlife guitar ripple
  savanna: {
    bpm: 112, steps: 2,
    lead: 'G5 . E5 G5 . A5 G5 . | E5 . D5 . C5 - - . | D5 . E5 G5 . A5 C6 . | A5 - G5 - - . . . | C6 . A5 C6 . D6 C6 . | A5 . G5 . E5 - - . | D5 . E5 . G5 . E5 D5 | C5 - - - - . . .',
    arp: 'C4 E4 G4 E4 C4 E4 G4 E4 | F3 A3 C4 A3 F3 A3 C4 A3 | G3 B3 D4 B3 G3 B3 D4 B3 | C4 E4 G4 E4 C4 E4 G4 E4',
    bass: 'C3 . . C3 . . G2 . | F2 . . F2 . . C3 . | G2 . . G2 . . D3 . | C3 . . C3 . . G2 .',
    drums: 'k h s h k k s h',
  },
  // The voyage: a bright sea shanty for the trip across the sea
  voyage: {
    bpm: 120, steps: 3,
    lead: 'A4 D5 F#5 A5 - F#5 | G5 - B5 A5 - F#5 | E5 F#5 G5 A5 - C#5 | D5 - - - . .',
    bass: 'D3 . A3 D3 . A3 | G2 . D3 G2 . D3 | A2 . E3 A2 . E3 | D3 . A3 D3 . .',
    drums: 'k . h s . h',
  },
  // Danger! The magpie or the cat is about to pounce: a creeping, ominous tune
  danger: {
    bpm: 128, steps: 2,
    lead: 'C4 . . Gb4 . . C4 . | Db4 . . G4 . . Db4 . | C4 . . Gb4 . . C4 . | B3 . C4 . Db4 . D4 .',
    arp: 'C6 Gb5 C6 Gb5 C6 Gb5 C6 Gb5 | Db6 G5 Db6 G5 Db6 G5 Db6 G5',
    bass: 'C2 C2 C2 C2 C2 C2 C2 C2 | Db2 Db2 Db2 Db2 Db2 Db2 Db2 Db2 | C2 C2 C2 C2 C2 C2 C2 C2 | B1 B1 B1 B1 C2 C2 Db2 D2',
    drums: 'k . . k s . . .',
  },
}

// Which tune plays where: some maps by name, then by the look of the place.
const MUSIC_FOR_MAP = { home: 'home', village: 'applecross', rosa: 'applecross', fernhollow: 'fernhollow', thistle: 'fernhollow', mill: 'fernhollow' }
const MUSIC_FOR_THEME = { meadow: 'applecross', blossom: 'sakura', seaside: 'costa', desert: 'zahra', jade: 'jade', dutch: 'dutch', outback: 'outback', savanna: 'savanna' }

const Music = (() => {
  'use strict'
  const LOUDEST = 0.7 // the whole soundtrack at full volume, still under the lesson sounds
  const VOLUME_KEY = 'daisy.music'
  let volume = 70 // 0 to 100, set with the slider in the corner and remembered
  try { const v = Number(localStorage.getItem(VOLUME_KEY)); if (localStorage.getItem(VOLUME_KEY) !== null && v >= 0 && v <= 100) volume = v } catch { /* storage blocked: use the default */ }
  const level = () => (volume / 100) * LOUDEST
  function setVolume(v) {
    volume = Math.max(0, Math.min(100, Math.round(v)))
    try { localStorage.setItem(VOLUME_KEY, String(volume)) } catch { /* fine without */ }
    if (out) out.gain.setTargetAtTime(Math.max(0.0001, level()), ctx.currentTime, 0.05)
  }
  const TRACKS = {
    lead: { wave: 'pulse25', vol: 0.05, gate: 0.85 },
    arp: { wave: 'pulse12', vol: 0.022, gate: 0.6 },
    bass: { wave: 'triangle', vol: 0.12, gate: 0.9 },
  }

  // ---------- reading tunes ----------
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  function freq(name) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(name)
    if (!m) return 0
    const midi = 12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
    return 440 * Math.pow(2, (midi - 69) / 12)
  }
  const tokens = (s) => s.replace(/\|/g, ' ').trim().split(/\s+/)
  const compiled = {}
  function compile(id) {
    if (compiled[id]) return compiled[id]
    const song = SONGS[id]
    const tracks = []
    for (const name of ['lead', 'arp', 'bass']) {
      if (!song[name]) continue
      const t = tokens(song[name])
      // each note lasts until the next step that isn't a "-"
      const notes = t.map((tok, i) => {
        if (tok === '.' || tok === '-') return null
        let len = 1
        while (t[(i + len) % t.length] === '-' && len < t.length) len++
        return { f: freq(tok), len }
      })
      tracks.push({ name, notes, ...TRACKS[name] })
    }
    const drums = song.drums ? tokens(song.drums) : []
    compiled[id] = { stepTime: 60 / song.bpm / song.steps, tracks, drums }
    return compiled[id]
  }

  // ---------- instruments ----------
  let ctx = null
  let out = null
  const waves = {}
  let noise = null
  function setup(audio) {
    if (ctx) return true
    if (!audio) return false
    ctx = audio.ctx
    out = ctx.createGain()
    out.gain.value = Math.max(0.0001, level())
    out.connect(audio.master)
    // narrow square waves, like an old console's pulse channels
    for (const [key, duty] of [['pulse25', 0.25], ['pulse12', 0.125]]) {
      const n = 32
      const real = new Float32Array(n)
      const imag = new Float32Array(n)
      for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty)
      waves[key] = ctx.createPeriodicWave(real, imag)
    }
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return true
  }

  function note(bus, track, f, when, dur) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    if (waves[track.wave]) o.setPeriodicWave(waves[track.wave])
    else o.type = track.wave
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, when)
    g.gain.exponentialRampToValueAtTime(track.vol, when + 0.01)
    g.gain.setValueAtTime(track.vol * 0.8, when + Math.max(0.02, dur * 0.5))
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur)
    o.connect(g)
    g.connect(bus)
    o.start(when)
    o.stop(when + dur + 0.02)
  }

  function drum(bus, kind, when) {
    if (kind === 'k') {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.setValueAtTime(140, when)
      o.frequency.exponentialRampToValueAtTime(42, when + 0.12)
      g.gain.setValueAtTime(0.22, when)
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14)
      o.connect(g)
      g.connect(bus)
      o.start(when)
      o.stop(when + 0.16)
      return
    }
    const src = ctx.createBufferSource()
    src.buffer = noise
    const f = ctx.createBiquadFilter()
    const g = ctx.createGain()
    const len = kind === 's' ? 0.12 : 0.04
    f.type = kind === 's' ? 'bandpass' : 'highpass'
    f.frequency.value = kind === 's' ? 1800 : 7000
    g.gain.setValueAtTime(kind === 's' ? 0.07 : 0.03, when)
    g.gain.exponentialRampToValueAtTime(0.0001, when + len)
    src.connect(f)
    f.connect(g)
    g.connect(bus)
    src.start(when, Math.random() * 0.5)
    src.stop(when + len + 0.01)
  }

  // ---------- playing ----------
  // A player plays one tune on its own volume node, so it can fade out while the next fades in.
  let player = null
  let wanted = null
  function start(id) {
    const song = compile(id)
    const bus = ctx.createGain()
    const now = ctx.currentTime
    bus.gain.setValueAtTime(0.0001, now)
    bus.gain.exponentialRampToValueAtTime(1, now + 0.6)
    bus.connect(out)
    return { id, song, bus, step: 0, next: now + 0.08 }
  }
  function fadeOut(p) {
    const now = ctx.currentTime
    p.bus.gain.cancelScheduledValues(now)
    p.bus.gain.setValueAtTime(Math.max(0.0001, p.bus.gain.value), now)
    p.bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
    setTimeout(() => p.bus.disconnect(), 800)
  }

  // Queue the notes that start in the next quarter of a second.
  function tick() {
    if (!ctx || !player) return
    const ahead = ctx.currentTime + 0.25
    // after a long pause (a hidden tab), don't try to catch up on missed notes
    if (player.next < ctx.currentTime - 0.2) player.next = ctx.currentTime + 0.05
    while (player.next < ahead) {
      const { song, step, next, bus } = player
      for (const t of song.tracks) {
        const n = t.notes[step % t.notes.length]
        if (n && n.f) note(bus, t, n.f, next, n.len * song.stepTime * t.gate)
      }
      if (song.drums.length) {
        const d = song.drums[step % song.drums.length]
        if (d !== '.') drum(bus, d, next)
      }
      player.step++
      player.next += song.stepTime
    }
  }
  setInterval(tick, 30)

  // Ask for a tune (or null for silence). Asking for the one already playing changes nothing.
  function want(id, audio) {
    if (id === wanted) return
    if (!setup(audio)) return // no sound until the player's first key press
    wanted = id
    if (player) fadeOut(player)
    player = id && SONGS[id] ? start(id) : null
    tick()
  }

  // The tune for a place.
  const forMap = (mapId, theme) => MUSIC_FOR_MAP[mapId] || MUSIC_FOR_THEME[theme || 'meadow'] || 'applecross'

  // The volume slider in the bottom-right corner of the screen.
  const slider = document.getElementById('music-volume')
  if (slider) {
    slider.value = volume
    slider.addEventListener('input', () => setVolume(Number(slider.value)))
    // let go of the slider afterwards, so the arrow keys walk Daisy again
    for (const type of ['change', 'pointerup']) slider.addEventListener(type, () => slider.blur())
    slider.addEventListener('keydown', (e) => e.stopPropagation())
  }

  return { want, forMap, setVolume, get volume() { return volume }, get playing() { return wanted } }
})()
