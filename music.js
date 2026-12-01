// Background music: a small song player built on the Web Audio API, with warm synthesized
// instruments (flutes, ocarinas, harps, marimbas, guitars, soft strings) and a touch of reverb.
// Each region has its own looping tune, there's an adventurous theme for the voyage, and a tense
// tune takes over while the magpie or the angry cat are getting ready to pounce.
// Music stops during lessons, so it never gets in the way of the rhythm.
//
// How a tune is written (bars are split by | just for reading):
//   lead     the melody, one token per step:
//              C5, F#4, Bb3  a note (letter, optional # or b, octave)
//              -             hold the note before it one more step
//              .             silence
//   chords   one chord per bar (or two, split by a space, each taking half the bar):
//              C, Am, G7, Cmaj7, Am7, Fadd9, Dsus4, Bdim, C6...
//            The pad holds the chords; the arpeggio and the bass are built from them.
//   arp      a one-bar pattern for the arpeggio: 0 1 2 3… pick notes of the chord, going up
//            (4 is the root an octave higher, and so on), c plays the whole chord, - holds, . rests
//   bass     a one-bar pattern for the bass: R root, 3 third, 5 fifth, 7 seventh, 8 octave, - . as above
//   drums    k kick, s soft snare, h shaker, t tom, w woodblock, . nothing
//   steps    how many steps make one beat (2 = eighth notes; 3 gives a lilting 6/8)
//   bar      how many steps make one bar
//   swing    0 to 0.3: how late every second step falls, for a relaxed, bouncy feel
//   inst     the instrument for each part (see INSTRUMENTS in the player below)
//   gain     how loud this tune is overall (1 = as written), so every tune sits at a similar level
const SONGS = {
  // Daisy's cottage: a warm fireside tune, flute over a gentle harp
  home: {
    bpm: 76, steps: 2, bar: 8, swing: 0.08, reverb: 0.45, gain: 0.62,
    inst: { lead: 'flute', arp: 'harp', pad: 'strings', bass: 'bass' },
    lead: 'E5 - G5 - B5 - A5 G5 | A5 - - - E5 - - . | F5 - A5 - G5 - E5 C5 | D5 - - - - - . . | E5 - G5 - C6 - D6 E6 | D6 - B5 - G5 - - . | A5 - G5 - F5 - E5 D5 | C5 - - - - - . .',
    chords: 'Cmaj7 | Am7 | Fmaj7 | G | Cmaj7 | Em7 A7 | Dm7 G7 | Cadd9',
    arp: '0 2 1 3 4 3 2 1',
    bass: 'R - - - 5 - - -',
    drums: '',
  },
  // Applecross: a bright village morning, whistling over a bouncy marimba
  applecross: {
    bpm: 104, steps: 2, bar: 8, swing: 0.14, reverb: 0.3, gain: 1.4,
    inst: { lead: 'whistle', arp: 'marimba', pad: 'strings', bass: 'pizz' },
    lead: 'G5 . B5 . D6 - B5 . | C6 . A5 . F#5 - D5 . | G5 . B5 . D6 - E6 . | D6 - - - - . . . | E6 . D6 . C6 . B5 . | A5 . B5 . C6 - A5 . | B5 . G5 . A5 . F#5 . | G5 - - - - . . .',
    chords: 'Gmaj7 | D7 | Em7 | Dsus4 D | Cmaj7 | Am7 D | G D | Gadd9',
    arp: '0 . 2 1 4 . 2 1',
    bass: 'R . 5 . 8 . 5 .',
    drums: 'k . h . s . h h',
  },
  // Fernhollow: a woodland brook, flute over flowing harp
  fernhollow: {
    bpm: 92, steps: 2, bar: 8, swing: 0, reverb: 0.45, gain: 0.62,
    inst: { lead: 'flute', arp: 'harp', pad: 'strings', bass: 'bass' },
    lead: 'A5 - - C6 Bb5 - A5 - | G5 - - - F5 - - . | A5 - C6 - D6 - C6 A5 | G5 - - - - - . . | Bb5 - A5 - G5 - F5 - | E5 - F5 - G5 - - . | A5 - G5 - F5 - E5 - | F5 - - - - - . .',
    chords: 'Fmaj7 | C | Bbmaj7 | Csus4 C | Bbmaj7 | C Am7 | Dm7 Gm7 | Fmaj7',
    arp: '0 1 2 3 4 3 2 1',
    bass: 'R - - - 5 - 8 -',
    drums: 'h . . h . . h .',
  },
  // Sakurazaka: a calm koto melody among the blossoms, with taiko and woodblock
  sakura: {
    bpm: 84, steps: 2, bar: 8, swing: 0, reverb: 0.55, gain: 0.66,
    inst: { lead: 'koto', arp: 'kalimba', pad: 'strings', bass: 'bass' },
    lead: 'A5 . B5 C6 . . E6 . | F6 - E6 - C6 - . . | B5 . C6 E6 . . B5 . | A5 - - - - - . . | E5 . F5 A5 . . B5 . | C6 - B5 - A5 - . . | F5 . E5 . C5 . B4 . | A4 - - - - - . .',
    chords: 'Am | Fmaj7 | Esus4 | Am | Am | Fmaj7 | Fmaj7 Esus4 | Am',
    arp: '0 . . 2 . . 4 .',
    bass: 'R - - - - - 5 -',
    drums: 'k . . . . . w . | . . w . t . . .',
  },
  // Costa Azul: a sunny seaside dance in 6/8, mandolin and accordion
  costa: {
    bpm: 112, steps: 3, bar: 6, swing: 0, reverb: 0.3, gain: 1.9,
    inst: { lead: 'mandolin', arp: 'guitar', pad: 'accordion', bass: 'pizz' },
    lead: 'E5 F5 G5 C6 - G5 | A5 G5 F5 E5 - . | D5 E5 F5 B5 - F5 | G5 F5 E5 D5 - . | E5 F5 G5 C6 - E6 | D6 C6 B5 A5 - . | G5 A5 B5 D6 - B5 | C6 - - . . .',
    chords: 'C | F | G7 | G | C | F | G | C',
    arp: '. c . . c .',
    bass: 'R . 5 8 . 5',
    drums: 'k . h s . h',
  },
  // The Oasis of Zahra: an oud melody in a desert scale, over a drone and a hand drum
  zahra: {
    bpm: 88, steps: 2, bar: 8, swing: 0.1, reverb: 0.5, gain: 1.05,
    inst: { lead: 'oud', arp: 'kalimba', pad: 'strings', bass: 'bass' },
    lead: 'D5 - Eb5 F#5 - G5 A5 - | G5 F#5 Eb5 - D5 - - . | A5 - Bb5 A5 G5 F#5 G5 - | F#5 - Eb5 - D5 - - . | D6 - C6 Bb5 A5 - Bb5 A5 | G5 - F#5 G5 A5 - - . | G5 F#5 Eb5 F#5 G5 - F#5 Eb5 | D5 - - - - - . .',
    chords: 'D | D | Gm | D | Gm | D | Cm D | D',
    arp: '',
    bass: 'R . . R . . 5 .',
    drums: 'k . t s . s k .',
  },
  // Jade Harbour: an erhu melody over a plucked guzheng and soft strings
  jade: {
    bpm: 92, steps: 2, bar: 8, swing: 0, reverb: 0.5, gain: 0.75,
    inst: { lead: 'erhu', arp: 'guzheng', pad: 'strings', bass: 'bass' },
    lead: 'E5 - G5 A5 G5 - E5 D5 | E5 - - - - - . . | G5 - A5 C6 D6 - C6 A5 | G5 - - - - - . . | C6 - A5 G5 E5 - G5 A5 | D5 - E5 G5 A5 - - . | G5 - E5 D5 C5 - D5 E5 | C5 - - - - - . .',
    chords: 'C | Am | Fadd9 | Gsus4 G | Am | Fadd9 | Gsus4 G | C',
    arp: '0 1 2 4 . 2 1 .',
    bass: 'R - - - 5 - - -',
    drums: 'k . w . k w s .',
  },
  // Bloemendam: a windmill waltz in 3/4, accordion with a glockenspiel oom-pah-pah
  dutch: {
    bpm: 132, steps: 2, bar: 6, swing: 0, reverb: 0.35, gain: 1.9,
    inst: { lead: 'accordion', arp: 'glock', pad: 'strings', bass: 'pizz' },
    lead: 'A5 - - - C6 - | Bb5 - A5 - G5 - | F5 - - - A5 - | G5 - - - - . | G5 - - - Bb5 - | A5 - G5 - F5 - | E5 - G5 - C6 - | A5 - - - - . | A5 - - - C6 - | D6 - C6 - Bb5 - | A5 - F5 - D5 - | C5 - - - - . | E5 - G5 - Bb5 - | A5 - G5 - E5 - | F5 - - - - - | F5 - - - . .',
    chords: 'F | C7 | F | C | C7 | F | C | F | F | Bb | F | C | C7 | C7 | F | F',
    arp: '. . c . c .',
    bass: 'R - . . . .',
    drums: 'k . h . h .',
  },
  // Wattle Creek: a lazy sunset by the billabong, whistle and guitar over a didgeridoo drone
  outback: {
    bpm: 86, steps: 2, bar: 8, swing: 0.12, reverb: 0.45, gain: 1.15,
    inst: { lead: 'whistle', arp: 'guitar', pad: 'strings', bass: 'didge' },
    lead: 'F#5 - A5 - B5 - A5 F#5 | E5 - - - D5 - - . | F#5 - A5 - D6 - B5 A5 | B5 - - - - - . . | D6 - B5 A5 F#5 - E5 - | F#5 - A5 - E5 - - . | D5 - E5 F#5 A5 - F#5 E5 | D5 - - - - - . .',
    chords: 'Dadd9 | D | Gmaj7 | Asus4 A | Bm7 | A | G A | Dadd9',
    arp: '0 2 1 3 2 1 4 2',
    bass: 'R - - - - - - -',
    drums: 'w . . w . . w .',
  },
  // Mbuyu Village: a sunny, bouncy tune on marimba, with a highlife guitar ripple
  savanna: {
    bpm: 108, steps: 2, bar: 8, swing: 0.12, reverb: 0.35, gain: 1.1,
    inst: { lead: 'marimba', arp: 'guitar', pad: 'strings', bass: 'bass' },
    lead: 'G5 . E5 G5 . A5 G5 . | E5 . D5 . C5 - - . | D5 . E5 G5 . A5 C6 . | A5 - G5 - - . . . | C6 . A5 C6 . D6 C6 . | A5 . G5 . E5 - - . | D5 . E5 . G5 . E5 D5 | C5 - - - - . . .',
    chords: 'C | Am7 | G | Fmaj7 | C | Fmaj7 | G | C',
    arp: '0 2 1 2 4 2 1 2',
    bass: 'R . . R . . 5 .',
    drums: 'k h s h k k s h',
  },
  // The voyage: an adventurous sailing theme, horns over sweeping harp and strings
  voyage: {
    bpm: 120, steps: 3, bar: 6, swing: 0, reverb: 0.5, gain: 0.8,
    inst: { lead: 'horn', arp: 'harp', pad: 'strings', bass: 'bass' },
    lead: 'A4 D5 F#5 A5 - F#5 | G5 - B5 A5 - F#5 | E5 F#5 G5 A5 - C#5 | D5 - - - . .',
    chords: 'D | G | A | D',
    arp: '0 1 2 4 2 1',
    bass: 'R . 5 8 . 5',
    drums: 'k . h s . h',
  },
  // Danger! The magpie or the cat is about to pounce: creeping pizzicato, dark strings and drums
  danger: {
    bpm: 124, steps: 2, bar: 8, swing: 0, reverb: 0.55, gain: 0.75,
    inst: { lead: 'pizz', arp: 'bell', pad: 'choir', bass: 'bass' },
    lead: 'C4 . . Gb4 . . C4 . | Db4 . . G4 . . Db4 . | C4 . . Gb4 . . C4 . | B3 . C4 . Db4 . D4 .',
    chords: 'Cm | Dbmaj7 | Cm | Bdim',
    arp: '4 . . . . . 3 .',
    bass: 'R R R R R R R R',
    drums: 't . . t k . . .',
  },
}

// Which tune plays where: some maps by name, then by the look of the place.
const MUSIC_FOR_MAP = { home: 'home', village: 'applecross', rosa: 'applecross', fernhollow: 'fernhollow', thistle: 'fernhollow', mill: 'fernhollow' }
const MUSIC_FOR_THEME = { meadow: 'applecross', blossom: 'sakura', seaside: 'costa', desert: 'zahra', jade: 'jade', dutch: 'dutch', outback: 'outback', savanna: 'savanna' }

const Music = (() => {
  'use strict'
  const LOUDEST = 0.6 // the whole soundtrack at full volume, still under the lesson sounds
  const VOLUME_KEY = 'daisy.music'
  let volume = 70 // 0 to 100, set with the slider in the corner and remembered
  try { const v = Number(localStorage.getItem(VOLUME_KEY)); if (localStorage.getItem(VOLUME_KEY) !== null && v >= 0 && v <= 100) volume = v } catch { /* storage blocked: use the default */ }
  const level = () => (volume / 100) * LOUDEST
  function setVolume(v) {
    volume = Math.max(0, Math.min(100, Math.round(v)))
    try { localStorage.setItem(VOLUME_KEY, String(volume)) } catch { /* fine without */ }
    if (out) out.gain.setTargetAtTime(Math.max(0.0001, level()), ctx.currentTime, 0.05)
  }

  // ---------- instruments ----------
  // Each is a few oscillators ("partials": wave, frequency multiple, loudness, detune in cents),
  // optionally through a low-pass filter, with either a held envelope (attack, release) or a
  // plucked one that dies away (decay). Vibrato, a pitch bend and a breath of noise add life.
  const INSTRUMENTS = {
    flute: { partials: [['sine', 1, 1], ['triangle', 1, 0.25], ['sine', 2, 0.12]], attack: 0.06, release: 0.22, vibrato: [5, 0.005, 0.2], breath: 0.025, vol: 1 },
    whistle: { partials: [['sine', 1, 1], ['sine', 2, 0.1]], attack: 0.025, release: 0.12, vibrato: [6, 0.006, 0.15], breath: 0.015, vol: 0.9 },
    ocarina: { partials: [['sine', 1, 1], ['sine', 3, 0.05]], attack: 0.04, release: 0.15, vibrato: [5.5, 0.004, 0.18], breath: 0.02, vol: 1 },
    erhu: { partials: [['sawtooth', 1, 0.7], ['sawtooth', 1, 0.3, 6]], filter: [1700, 2], attack: 0.09, release: 0.2, vibrato: [5.5, 0.012, 0.08], vol: 0.55 },
    horn: { partials: [['sawtooth', 1, 0.6], ['sawtooth', 1, 0.4, 5], ['sine', 0.5, 0.3]], filter: [700, 1, 2600, 0.15], attack: 0.05, release: 0.18, vibrato: [5, 0.004, 0.25], vol: 0.55 },
    accordion: { partials: [['square', 1, 0.45, -7], ['square', 1, 0.45, 7], ['sawtooth', 2, 0.1]], filter: [2100, 0.7], attack: 0.03, release: 0.1, tremolo: [6, 0.15], vol: 0.6 },
    strings: { partials: [['sawtooth', 1, 0.35, -8], ['sawtooth', 1, 0.35, 8], ['triangle', 0.5, 0.3]], filter: [1300, 0.5], attack: 0.45, release: 0.8, vibrato: [4.5, 0.003, 0.3], vol: 0.5 },
    choir: { partials: [['triangle', 1, 0.6, -5], ['triangle', 1, 0.6, 5], ['sine', 2, 0.15]], filter: [1000, 1], attack: 0.6, release: 1, vibrato: [4, 0.004, 0.3], vol: 0.6 },
    harp: { partials: [['triangle', 1, 1], ['sine', 2, 0.3], ['sine', 3, 0.1]], decay: 1.4, vol: 0.9 },
    marimba: { partials: [['sine', 1, 1], ['sine', 4, 0.2]], decay: 0.55, vol: 1 },
    kalimba: { partials: [['sine', 1, 1], ['sine', 5.4, 0.12]], decay: 0.9, vol: 0.9 },
    glock: { partials: [['sine', 2, 0.8], ['sine', 5.4, 0.2]], decay: 0.8, vol: 0.6 },
    bell: { partials: [['sine', 1, 1], ['sine', 2.76, 0.4], ['sine', 5.4, 0.15]], decay: 1.8, vol: 0.6 },
    guitar: { partials: [['sawtooth', 1, 0.5], ['triangle', 1, 0.6]], filter: [3000, 1, 700, 0.4], decay: 1.1, vol: 0.7 },
    mandolin: { partials: [['sawtooth', 1, 0.5], ['triangle', 1, 0.6], ['sawtooth', 1, 0.3, 9]], filter: [3800, 1, 900, 0.25], decay: 0.7, vol: 0.75 },
    guzheng: { partials: [['triangle', 1, 0.8], ['sawtooth', 1, 0.3]], filter: [2800, 1, 800, 0.5], decay: 1.5, bend: 40, vol: 0.85 },
    koto: { partials: [['triangle', 1, 0.8], ['sawtooth', 1, 0.3]], filter: [2500, 1, 900, 0.3], decay: 1.1, bend: 30, vol: 1 },
    oud: { partials: [['sawtooth', 1, 0.5], ['triangle', 1, 0.6]], filter: [1900, 1.5, 500, 0.35], decay: 0.9, bend: 25, vol: 0.9 },
    pizz: { partials: [['triangle', 1, 0.8], ['sawtooth', 1, 0.3]], filter: [1300, 1, 400, 0.2], decay: 0.35, vol: 1 },
    bass: { partials: [['triangle', 1, 0.8], ['sine', 1, 0.6]], filter: [700, 0.7], attack: 0.01, release: 0.1, vol: 1 },
    didge: { partials: [['sawtooth', 1, 1]], filter: [260, 7], wah: [0.7, 140], attack: 0.15, release: 0.3, vol: 0.5 },
  }
  // How loud each part is, before the instrument's own level.
  const PART = { lead: 0.1, arp: 0.045, pad: 0.03, bass: 0.13 }

  // ---------- reading tunes ----------
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  const pitch = (letter, acc) => SEMI[letter] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0)
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)
  function noteMidi(name) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(name)
    return m ? 12 * (Number(m[3]) + 1) + pitch(m[1], m[2]) : null
  }
  const SHAPES = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], add9: [0, 4, 7, 14] }
  function chord(name) {
    const m = /^([A-G])([#b]?)(maj7|m7|m6|m|7|6|sus2|sus4|dim|add9)?$/.exec(name)
    if (!m) return null
    const root = ((pitch(m[1], m[2]) % 12) + 12) % 12
    const shape = SHAPES[m[3] || '']
    let base = 55 + root // the pad sits between G3 and F#4
    if (base > 66) base -= 12
    let low = 36 + root // the bass sits between C2 and A2
    if (low > 45) low -= 12
    return { tones: shape.map((i) => base + i), shape, low }
  }
  const bars = (s) => (s || '').split('|').map((b) => b.trim().split(/\s+/).filter(Boolean))
  const tokens = (s) => bars(s).flat()

  // Turn a song into, for every step, the notes that start there: [part, midi, steps long].
  const compiled = {}
  function compile(id) {
    if (compiled[id]) return compiled[id]
    const song = SONGS[id]
    const lead = tokens(song.lead)
    const chordBars = bars(song.chords).map((b) => b.map(chord))
    const length = Math.max(lead.length, chordBars.length * song.bar)
    const steps = Array.from({ length }, () => [])
    const held = (list, i) => { let n = 1; while (list[(i + n) % list.length] === '-' && n < list.length) n++; return n }
    // the melody
    lead.forEach((tok, i) => { const m = noteMidi(tok); if (m !== null) steps[i].push(['lead', m, held(lead, i)]) })
    // chords: the pad, then the arpeggio and bass patterns played over each one
    const arp = tokens(song.arp)
    const bass = tokens(song.bass)
    chordBars.forEach((list, b) => {
      const span = song.bar / list.length
      list.forEach((c, k) => {
        if (!c) return
        const start = b * song.bar + k * span
        for (const t of c.tones) steps[start].push(['pad', t, span])
      })
      for (let s = 0; s < song.bar; s++) {
        const c = list[Math.min(list.length - 1, Math.floor(s / span))]
        if (!c) continue
        const at = b * song.bar + s
        const a = arp[s]
        if (a === 'c') for (const t of c.tones.slice(0, 3)) steps[at].push(['arp', t + 12, held(arp, s)])
        else if (a !== undefined && /^\d$/.test(a)) {
          const n = Number(a)
          steps[at].push(['arp', c.tones[n % c.tones.length] + 12 + 12 * Math.floor(n / c.tones.length), held(arp, s)])
        }
        const q = bass[s]
        const third = c.shape.includes(3) ? 3 : c.shape.includes(5) ? 5 : 4
        const seventh = c.shape.includes(10) ? 10 : c.shape.includes(11) ? 11 : 12
        const step = { R: 0, 3: third, 5: c.shape.includes(6) ? 6 : 7, 7: seventh, 8: 12 }[q]
        if (step !== undefined) steps[at].push(['bass', c.low + step, held(bass, s)])
      }
    })
    compiled[id] = { song, steps, drums: tokens(song.drums), stepTime: 60 / song.bpm / song.steps }
    return compiled[id]
  }

  // ---------- the sound ----------
  let ctx = null
  let out = null
  let reverb = null
  let noise = null
  function impulse(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
    return buf
  }
  function setup(audio) {
    if (ctx) return true
    if (!audio) return false
    ctx = audio.ctx
    out = ctx.createGain()
    out.gain.value = Math.max(0.0001, level())
    out.connect(audio.master)
    // a soft room for everything to ring in
    reverb = ctx.createConvolver()
    reverb.buffer = impulse(2.4)
    const wet = ctx.createGain()
    wet.gain.value = 0.9
    reverb.connect(wet)
    wet.connect(out)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return true
  }

  function play(bus, name, midi, when, dur, vol) {
    const ins = INSTRUMENTS[name] || INSTRUMENTS.flute
    const f = hz(midi)
    const amp = vol * ins.vol
    const env = ctx.createGain()
    let end
    env.gain.setValueAtTime(0.0001, when)
    if (ins.decay) {
      // plucked or struck: a quick attack, then it rings away
      const ring = Math.min(ins.decay, Math.max(0.25, dur * 2.2))
      env.gain.exponentialRampToValueAtTime(amp, when + 0.005)
      env.gain.exponentialRampToValueAtTime(0.0001, when + ring)
      end = when + ring
    } else {
      // blown or bowed: swells in, holds, and fades
      const a = Math.min(ins.attack, dur * 0.5)
      env.gain.exponentialRampToValueAtTime(amp, when + a)
      env.gain.setValueAtTime(amp, when + Math.max(a, dur))
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur + ins.release)
      end = when + dur + ins.release
    }
    let into = env
    if (ins.filter) {
      const [fq, q, to, glide] = ins.filter
      const filt = ctx.createBiquadFilter()
      filt.type = 'lowpass'
      filt.Q.value = q || 0.7
      filt.frequency.setValueAtTime(fq, when)
      if (to) filt.frequency.exponentialRampToValueAtTime(to, when + glide)
      if (ins.wah) {
        const lfo = ctx.createOscillator()
        const depth = ctx.createGain()
        lfo.frequency.value = ins.wah[0]
        depth.gain.value = ins.wah[1]
        lfo.connect(depth)
        depth.connect(filt.frequency)
        lfo.start(when)
        lfo.stop(end + 0.05)
      }
      filt.connect(env)
      into = filt
    }
    let vib = null
    if (ins.vibrato) {
      const [rate, depth, delay] = ins.vibrato
      const lfo = ctx.createOscillator()
      vib = ctx.createGain()
      lfo.frequency.value = rate
      vib.gain.setValueAtTime(0, when)
      vib.gain.linearRampToValueAtTime(f * depth, when + delay + 0.25)
      lfo.connect(vib)
      lfo.start(when)
      lfo.stop(end + 0.05)
    }
    if (ins.tremolo) {
      const lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = ins.tremolo[0]
      depth.gain.value = amp * ins.tremolo[1]
      lfo.connect(depth)
      depth.connect(env.gain)
      lfo.start(when)
      lfo.stop(end + 0.05)
    }
    for (const [type, mult, gain, cents = 0] of ins.partials) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = type
      o.frequency.setValueAtTime(f * mult, when)
      o.detune.value = cents
      if (ins.bend) { o.detune.setValueAtTime(cents + ins.bend, when); o.detune.linearRampToValueAtTime(cents, when + 0.06) }
      if (vib) vib.connect(o.frequency)
      g.gain.value = gain
      o.connect(g)
      g.connect(into)
      o.start(when)
      o.stop(end + 0.05)
    }
    if (ins.breath) {
      // a little puff of air at the start of each note
      const src = ctx.createBufferSource()
      src.buffer = noise
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = f * 2
      bp.Q.value = 3
      const g = ctx.createGain()
      g.gain.setValueAtTime(vol * ins.breath * 6, when)
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12)
      src.connect(bp)
      bp.connect(g)
      g.connect(bus)
      src.start(when, Math.random() * 0.5)
      src.stop(when + 0.14)
    }
    env.connect(bus)
  }

  function drum(bus, kind, when) {
    if (kind === 'k' || kind === 't' || kind === 'w') {
      // kick, tom and woodblock are all a quick falling tone
      const [from, to, len, vol, type] = { k: [110, 45, 0.18, 0.2, 'sine'], t: [190, 95, 0.3, 0.16, 'sine'], w: [1150, 900, 0.06, 0.06, 'triangle'] }[kind]
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = type
      o.frequency.setValueAtTime(from, when)
      o.frequency.exponentialRampToValueAtTime(to, when + len * 0.8)
      g.gain.setValueAtTime(vol, when)
      g.gain.exponentialRampToValueAtTime(0.0001, when + len)
      o.connect(g)
      g.connect(bus)
      o.start(when)
      o.stop(when + len + 0.02)
      return
    }
    // soft brushed snare and shaker: filtered noise
    const src = ctx.createBufferSource()
    src.buffer = noise
    const f = ctx.createBiquadFilter()
    const g = ctx.createGain()
    const len = kind === 's' ? 0.16 : 0.06
    f.type = kind === 's' ? 'bandpass' : 'highpass'
    f.frequency.value = kind === 's' ? 2200 : 6500
    f.Q.value = kind === 's' ? 0.6 : 0.7
    g.gain.setValueAtTime(0.0001, when)
    g.gain.exponentialRampToValueAtTime(kind === 's' ? 0.05 : 0.022, when + (kind === 's' ? 0.01 : 0.02))
    g.gain.exponentialRampToValueAtTime(0.0001, when + len)
    src.connect(f)
    f.connect(g)
    g.connect(bus)
    src.start(when, Math.random() * 0.5)
    src.stop(when + len + 0.02)
  }

  // ---------- playing ----------
  // A player plays one tune on its own volume node, so it can fade out while the next fades in.
  let player = null
  let wanted = null
  function start(id) {
    const tune = compile(id)
    const bus = ctx.createGain()
    const now = ctx.currentTime
    bus.gain.setValueAtTime(0.0001, now)
    bus.gain.exponentialRampToValueAtTime(tune.song.gain || 1, now + 0.8) // evens out how loud each tune is
    bus.connect(out)
    const send = ctx.createGain()
    send.gain.value = tune.song.reverb ?? 0.4
    bus.connect(send)
    send.connect(reverb)
    return { id, tune, bus, send, step: 0, next: now + 0.08 }
  }
  function fadeOut(p) {
    const now = ctx.currentTime
    p.bus.gain.cancelScheduledValues(now)
    p.bus.gain.setValueAtTime(Math.max(0.0001, p.bus.gain.value), now)
    p.bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.7)
    setTimeout(() => { p.bus.disconnect(); p.send.disconnect() }, 1000)
  }

  // Queue the notes that start in the next quarter of a second.
  function tick() {
    if (!ctx || !player) return
    const ahead = ctx.currentTime + 0.25
    // after a long pause (a hidden tab), don't try to catch up on missed notes
    if (player.next < ctx.currentTime - 0.2) player.next = ctx.currentTime + 0.05
    while (player.next < ahead) {
      const { tune, step, next, bus } = player
      const { song, steps, drums, stepTime } = tune
      const swing = step % 2 ? (song.swing || 0) * stepTime : 0
      const when = next + swing
      for (const [part, midi, len] of steps[step % steps.length]) {
        const dur = len * stepTime * (part === 'pad' ? 1 : 0.92)
        play(bus, song.inst[part], midi, when, dur, PART[part])
      }
      if (drums.length) {
        const d = drums[step % drums.length]
        if (d !== '.') drum(bus, d, when)
      }
      player.step++
      player.next += stepTime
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

  return { want, forMap, setVolume, compile, chord, get volume() { return volume }, get playing() { return wanted } }
})()
