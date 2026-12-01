// All the pixel art, drawn in code: tiles, furniture and characters.
// The look aims at 16-bit farm and adventure games: dark outlines, three-tone
// shading, textured grass, parquet floors and timber-framed walls.
const Art = (() => {
  'use strict'
  const T = 16
  const OUT = '#24161c' // outline colour

  const R = (g, color, x, y, w = 1, h = 1) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  // A repeatable "random" number for a position, so texture doesn't flicker.
  const hash = (x, y, n = 0) => (((x * 73856093) ^ (y * 19349663) ^ (n * 83492791)) >>> 0)
  // Lighten (k > 1) or darken (k < 1) a #rrggbb colour.
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16)
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)))
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
  }
  function clip(g, x, y, w, h, draw) {
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    draw()
    g.restore()
  }
  // An outlined shape with its corners cut, the basic building block of most props.
  function blob(g, x, y, w, h, fill) {
    R(g, OUT, x + 1, y, w - 2, h)
    R(g, OUT, x, y + 1, w, h - 2)
    R(g, fill, x + 1, y + 1, w - 2, h - 2)
  }
  const shadow = (g, x, y, w) => R(g, 'rgba(20,10,0,0.25)', x, y, w, 2)

  // ---------- outdoor tiles ----------
  const G = { base: '#6aa83a', light: '#86c24e', hi: '#a6da66', dark: '#4e8c2c', deep: '#3c7024' }

  function grass(g, px, py, x, y) {
    R(g, G.base, px, py, T, T)
    for (let i = 0; i < 3; i++) {
      const h = hash(x, y, i + 40)
      R(g, G.light, px + (h % 13), py + ((h >>> 4) % 15), 3, 1)
    }
    // little V-shaped tufts
    for (let i = 0; i < 4; i++) {
      const h = hash(x, y, i)
      const bx = px + 1 + (h % 12)
      const by = py + 2 + ((h >>> 5) % 11)
      R(g, G.deep, bx, by + 1, 1, 2)
      R(g, G.deep, bx + 2, by + 1, 1, 2)
      R(g, G.dark, bx + 1, by, 1, 3)
      R(g, G.hi, bx + 1, by - 1)
    }
  }

  function flowers(g, px, py, x, y) {
    grass(g, px, py, x, y)
    for (let i = 0; i < 3; i++) {
      const h = hash(x, y, i + 7)
      const fx = px + 3 + (h % 10)
      const fy = py + 3 + ((h >>> 5) % 10)
      const petal = ['#fff8f0', '#f8a8c8', '#f8d848'][h % 3]
      R(g, G.deep, fx, fy + 2, 1, 2)
      R(g, petal, fx - 1, fy, 3, 1)
      R(g, petal, fx, fy - 1, 1, 3)
      R(g, h % 3 === 2 ? '#e07820' : '#f0c020', fx, fy)
    }
  }

  const DIRT = { base: '#d8ae6c', light: '#e8c68c', dark: '#b88c4e', pebble: '#9c7a4c', shine: '#f0dcae', edge: '#a87c40' }

  // The ground creeps over a path's edges (grass on meadow paths, sand on beach paths).
  function fringe(g, px, py, x, y, at, ground, edge) {
    const open = (c) => c === '=' || c === null || c === 'p'
    for (let i = 0; i < T; i++) {
      const d = (s) => 1 + (hash(x * T + i, y * T, s) % 3)
      if (!open(at(x, y - 1))) { const k = d(1); R(g, ground, px + i, py, 1, k); R(g, edge, px + i, py + k, 1, 1) }
      if (!open(at(x, y + 1))) { const k = d(2); R(g, ground, px + i, py + T - k, 1, k); R(g, edge, px + i, py + T - k - 1, 1, 1) }
      if (!open(at(x - 1, y))) { const k = d(3); R(g, ground, px, py + i, k, 1); R(g, edge, px + k, py + i, 1, 1) }
      if (!open(at(x + 1, y))) { const k = d(4); R(g, ground, px + T - k, py + i, k, 1); R(g, edge, px + T - k - 1, py + i, 1, 1) }
    }
  }

  function path(g, px, py, x, y, at) {
    R(g, DIRT.base, px, py, T, T)
    for (let i = 0; i < 4; i++) {
      const h = hash(x, y, i + 3)
      R(g, i % 2 ? DIRT.light : DIRT.dark, px + (h % 14), py + ((h >>> 5) % 15), 2, 1)
    }
    const h = hash(x, y, 11)
    if (h % 3 === 0) {
      const sx = px + 3 + (h % 9)
      const sy = py + 4 + ((h >>> 6) % 8)
      R(g, DIRT.pebble, sx, sy, 3, 2)
      R(g, DIRT.shine, sx, sy)
    }
    fringe(g, px, py, x, y, at, G.base, DIRT.edge)
  }

  const LEAVES = { under: '#2c5a22', shadow: '#1e4418', mid: '#478a2e', light: '#64a63c', shine: '#8cc456' }
  function forest(g, px, py, x, y, c = LEAVES) {
    R(g, c.under, px, py, T, T)
    clip(g, px, py, T, T, () => {
      for (let i = 0; i < 6; i++) {
        const h = hash(x, y, i + 60)
        const cx = px - 2 + (h % 18)
        const cy = py - 2 + ((h >>> 5) % 18)
        R(g, c.shadow, cx - 3, cy + 3, 8, 2)
        R(g, c.mid, cx - 3, cy - 1, 8, 4)
        R(g, c.mid, cx - 2, cy - 2, 6, 6)
        R(g, c.light, cx - 2, cy - 2, 3, 2)
        R(g, c.shine, cx - 1, cy - 2)
      }
    })
  }

  function logPost(g, bx, py, w = 8) {
    R(g, OUT, bx, py + 2, w, 13)
    R(g, '#d8a844', bx + 1, py + 3, w - 2, 11)
    R(g, '#f4d070', bx + 1, py + 3, 2, 11)
    R(g, '#a87a2c', bx + w - 3, py + 3, 2, 11)
    R(g, '#f8e8b0', bx + 1, py + 3, w - 2, 2)
    R(g, '#c89848', bx + Math.floor(w / 2) - 1, py + 3, 2, 1)
  }

  function fence(g, px, py, x, y) {
    grass(g, px, py, x, y)
    R(g, 'rgba(20,10,0,0.22)', px, py + 14, T, 2)
    R(g, '#7a5420', px, py + 7, T, 1)
    logPost(g, px, py)
    logPost(g, px + 8, py)
    R(g, '#7a5420', px + 1, py + 8, 6, 1)
    R(g, '#7a5420', px + 9, py + 8, 6, 1)
  }

  function rock(g, px, py, x, y) {
    grass(g, px, py, x, y)
    shadow(g, px + 3, py + 13, 11)
    blob(g, px + 2, py + 5, 12, 9, '#a4a49a')
    R(g, '#7c7c74', px + 3, py + 10, 10, 3)
    R(g, '#d4d4c8', px + 4, py + 6, 4, 2)
    R(g, '#c0c0b4', px + 8, py + 7, 2, 1)
  }

  function bush(g, px, py, x, y) {
    grass(g, px, py, x, y)
    shadow(g, px + 2, py + 14, 13)
    disc(g, px, py + 1, 16, 15, '#4f9232', (r, h) => (r > h - 5 ? '#2e5e20' : null))
    disc(g, px + 3, py + 3, 5, 4, '#6aae40')
    disc(g, px + 8, py + 2, 5, 4, '#6aae40')
    R(g, '#94d060', px + 4, py + 4)
    R(g, '#94d060', px + 9, py + 3)
  }

  function stump(g, px, py, x, y) {
    grass(g, px, py, x, y)
    shadow(g, px + 2, py + 14, 13)
    R(g, OUT, px + 2, py + 6, 12, 9)
    R(g, '#8a5a30', px + 3, py + 9, 10, 5)
    R(g, '#6a4220', px + 5, py + 9, 1, 5)
    R(g, '#6a4220', px + 9, py + 10, 1, 4)
    blob(g, px + 2, py + 3, 12, 7, '#e0b070')
    R(g, '#b8864a', px + 4, py + 5, 8, 3)
    R(g, '#e0b070', px + 5, py + 6, 6, 1)
    R(g, '#9a6a38', px + 7, py + 6, 2, 1)
  }

  const POND = { deep: '#4462b0', wave: '#5a7cc8', bank: '#8a6030', bankDark: '#5a3c1c', bankLow: '#b08850' }
  function water(g, px, py, x, y, at, time, c = POND) {
    R(g, c.deep, px, py, T, T)
    for (let i = 0; i < 3; i++) {
      const h = hash(x, y, i + 80)
      const drift = c.drift ? Math.round(Math.sin(time * 1.2 + i + x) * 2) : 0
      R(g, c.wave, px + (h % 11) + drift, py + ((h >>> 4) % 14), 5, 1)
    }
    const h = hash(x, y, 99)
    if ((Math.floor(time * 3) + h) % 5 === 0) R(g, '#e8f4ff', px + 2 + (h % 11), py + 2 + ((h >>> 5) % 11), 2, 1)
    const bank = (dx, dy) => { const t = at(x + dx, y + dy); return t !== 'w' && t !== 'p' && t !== null }
    if (c.foam) {
      // the sea meets the sand with a line of foam
      const k = Math.round(Math.sin(time * 2 + x) + 1)
      if (bank(0, -1)) { R(g, '#f8fcff', px, py, T, 2 + k); R(g, '#a8d0f0', px, py + 2 + k, T, 1) }
      if (bank(-1, 0)) R(g, '#f8fcff', px, py, 2, T)
      if (bank(1, 0)) R(g, '#f8fcff', px + 14, py, 2, T)
      return
    }
    if (bank(0, -1)) { R(g, c.bank, px, py, T, 3); R(g, c.bankDark, px, py + 3, T, 1) }
    if (bank(0, 1)) R(g, c.bankLow, px, py + 14, T, 2)
    if (bank(-1, 0)) { R(g, c.bank, px, py, 2, T); R(g, c.bankDark, px + 2, py, 1, T) }
    if (bank(1, 0)) { R(g, c.bank, px + 14, py, 2, T); R(g, c.bankDark, px + 13, py, 1, T) }
  }

  // ---------- themed places ----------
  // Blossom: a cherry-blossom town.
  const CHERRY = { under: '#9a4a6a', shadow: '#7a3454', mid: '#f0a0c0', light: '#ffc8dc', shine: '#fff0f6' }
  function blossomGrass(g, px, py, x, y) {
    grass(g, px, py, x, y)
    for (let i = 0; i < 2; i++) {
      const h = hash(x, y, i + 120)
      if (h % 3) R(g, '#f8c0d4', px + (h % 14), py + ((h >>> 5) % 14), 2, 1)
    }
  }
  function blossomFlowers(g, px, py, x, y) {
    grass(g, px, py, x, y)
    for (let i = 0; i < 3; i++) {
      const h = hash(x, y, i + 7)
      const fx = px + 3 + (h % 10)
      const fy = py + 3 + ((h >>> 5) % 10)
      R(g, '#f8b0c8', fx - 1, fy, 3, 1)
      R(g, '#f8b0c8', fx, fy - 1, 1, 3)
      R(g, '#ffffff', fx, fy)
    }
  }
  function flagstones(g, px, py, x, y, at) {
    R(g, '#8a8478', px, py, T, T)
    for (const [sx, sy] of [[0, 0], [8, 0], [0, 8], [8, 8]]) {
      const o = (hash(x, y, sx + sy) % 2)
      R(g, '#c4bcac', px + sx + 1, py + sy + 1 + o, 6, 6 - o)
      R(g, '#d8d0c0', px + sx + 1, py + sy + 1 + o, 6, 1)
    }
    fringe(g, px, py, x, y, at, G.base, '#5a7a3a')
  }
  function koiPond(g, px, py, x, y, at, time) {
    water(g, px, py, x, y, at, time, { ...POND, deep: '#3a6a98', wave: '#5a8ab8', bank: '#8a8478', bankDark: '#5a5448', bankLow: '#a8a090' })
    const h = hash(x, y, 140)
    if (h % 2 === 0) {
      const kx = Math.round(px + 8 + Math.sin(time * 0.7 + h) * 4)
      const ky = Math.round(py + 8 + Math.cos(time * 0.5 + h) * 3)
      R(g, '#f08030', kx - 2, ky, 4, 2)
      R(g, '#ffffff', kx, ky, 1, 1)
      R(g, '#f08030', kx + (Math.sin(time * 0.7 + h) > 0 ? -3 : 2), ky, 1, 2)
    }
  }
  function azalea(g, px, py, x, y) {
    bush(g, px, py, x, y)
    for (let i = 0; i < 4; i++) {
      const h = hash(x, y, i + 150)
      R(g, '#f070a8', px + 3 + (h % 9), py + 3 + ((h >>> 4) % 7), 2, 2)
    }
  }

  // Seaside: sand, white cobbles, olive trees, the sea and a pier.
  function sand(g, px, py, x, y) {
    R(g, '#ecd6a2', px, py, T, T)
    for (let i = 0; i < 4; i++) {
      const h = hash(x, y, i + 90)
      R(g, i % 2 ? '#f6e6bc' : '#d4b882', px + (h % 14), py + ((h >>> 5) % 15), 2, 1)
    }
    const h = hash(x, y, 95)
    if (h % 7 === 0) { R(g, '#f8ece0', px + 4 + (h % 7), py + 6, 3, 2); R(g, '#e0a890', px + 5 + (h % 7), py + 7, 1, 1) } // a shell
  }
  function beachFlowers(g, px, py, x, y) {
    sand(g, px, py, x, y)
    for (let i = 0; i < 3; i++) {
      const h = hash(x, y, i + 7)
      const fx = px + 3 + (h % 10)
      const fy = py + 3 + ((h >>> 5) % 10)
      R(g, '#6a9a48', fx, fy + 1, 1, 2)
      R(g, i % 2 ? '#ffffff' : '#f8d848', fx - 1, fy, 3, 1)
    }
  }
  function cobbles(g, px, py, x, y, at) {
    R(g, '#c8c0b0', px, py, T, T)
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 2 : 0
      for (let col = -1; col < 4; col++) R(g, '#f0ece4', px + col * 4 + off + 1, py + row * 4 + 1, 3, 3)
    }
    fringe(g, px, py, x, y, at, '#ecd6a2', '#d4b882')
  }
  function olive(g, px, py, x, y, bare) {
    if (bare !== true) sand(g, px, py, x, y)
    R(g, 'rgba(20,10,0,0.18)', px + 2, py + 13, 12, 3)
    R(g, OUT, px + 5, py + 8, 5, 8)
    R(g, '#7a5a3a', px + 6, py + 8, 3, 7)
    disc(g, px - 1, py - 4, 18, 14, '#6a8a48', (r, h) => (r > h - 4 ? '#4a6a34' : null))
    disc(g, px + 2, py - 2, 6, 4, '#8aaa60')
    disc(g, px + 9, py + 1, 4, 3, '#8aaa60')
  }
  const SEA = { deep: '#2f6fb8', wave: '#5a98d8', foam: true, drift: true }
  function sea(g, px, py, x, y, at, time) { water(g, px, py, x, y, at, time, SEA) }
  function pier(g, px, py, x, y, at, time) {
    // over the water where the sea is beside it, on the sand where the beach is
    if (at(x - 1, y) === 'w' || at(x + 1, y) === 'w') water(g, px, py, x, y, at, time, SEA)
    else sand(g, px, py, x, y)
    R(g, OUT, px + 2, py, 12, T)
    R(g, '#b88a58', px + 3, py, 10, T)
    for (let k = 0; k < T; k += 4) R(g, '#8a6038', px + 3, py + k + 3, 10, 1)
    R(g, '#d8aa78', px + 3, py, 1, T)
    R(g, '#5a3a20', px + 1, py + 6, 2, 4)
    R(g, '#5a3a20', px + 13, py + 6, 2, 4)
  }
  function beachRock(g, px, py, x, y) {
    sand(g, px, py, x, y)
    shadow(g, px + 3, py + 13, 11)
    blob(g, px + 2, py + 5, 12, 9, '#a8a8a0')
    R(g, '#80807a', px + 3, py + 10, 10, 3)
    R(g, '#d8d8d0', px + 4, py + 6, 4, 2)
  }
  function shrub(g, px, py, x, y) {
    sand(g, px, py, x, y)
    shadow(g, px + 2, py + 14, 13)
    disc(g, px + 1, py + 3, 14, 12, '#5a8a48', (r, h) => (r > h - 4 ? '#3e6a34' : null))
    R(g, '#7aaa5a', px + 4, py + 5, 4, 3)
    R(g, '#e8e070', px + 9, py + 6, 2, 2)
  }

  // Desert: dunes, clay paths, palms, an oasis and cactus.
  function dune(g, px, py, x, y) {
    R(g, '#e2be84', px, py, T, T)
    for (const k of [4, 11]) {
      for (let i = 0; i < T; i += 2) R(g, '#cfa66a', px + i, py + k + Math.round(Math.sin((x * T + i) / 5 + y) * 1.5), 2, 1)
    }
    const h = hash(x, y, 91)
    R(g, '#f0d4a0', px + (h % 13), py + ((h >>> 5) % 13), 2, 1)
  }
  function dryTuft(g, px, py, x, y) {
    dune(g, px, py, x, y)
    for (let i = 0; i < 2; i++) {
      const h = hash(x, y, i + 7)
      const fx = px + 3 + (h % 10)
      const fy = py + 4 + ((h >>> 5) % 9)
      R(g, '#8a8a40', fx, fy, 1, 3)
      R(g, '#a8a050', fx - 1, fy + 1, 1, 2)
      R(g, '#a8a050', fx + 1, fy + 1, 1, 2)
      R(g, '#e86848', fx, fy - 1, 1, 1)
    }
  }
  function clay(g, px, py, x, y, at) {
    R(g, '#c8946a', px, py, T, T)
    R(g, '#a87450', px, py + 7, T, 1)
    R(g, '#a87450', px + ((y % 2) ? 4 : 11), py, 1, 7)
    R(g, '#a87450', px + ((y % 2) ? 11 : 4), py + 8, 1, 8)
    R(g, '#d8a880', px + 1, py + 1, 3, 1)
    fringe(g, px, py, x, y, at, '#e2be84', '#cfa66a')
  }
  function palm(g, px, py, x, y, bare) {
    if (bare !== true) dune(g, px, py, x, y)
    R(g, 'rgba(20,10,0,0.2)', px + 1, py + 13, 14, 3)
    for (let k = 0; k < 6; k++) { R(g, OUT, px + 6 + (k > 3 ? 1 : 0), py + 15 - k * 2, 4, 2); R(g, k % 2 ? '#a87848' : '#c89868', px + 7 + (k > 3 ? 1 : 0), py + 15 - k * 2, 2, 2) }
    const f = '#4a9a3a'
    const l = '#6abc4a'
    R(g, OUT, px, py + 2, 16, 4)
    R(g, f, px + 1, py + 3, 14, 2)
    R(g, l, px + 2, py + 3, 5, 1)
    R(g, f, px + 4, py, 8, 3)
    R(g, l, px + 6, py, 3, 1)
    R(g, f, px, py + 5, 3, 3)
    R(g, f, px + 13, py + 5, 3, 3)
    R(g, '#8a5a30', px + 7, py + 4, 3, 2)
  }
  const OASIS = { deep: '#38a8b0', wave: '#68c8c8', bank: '#c8a070', bankDark: '#a07848', bankLow: '#d8b480' }
  function oasis(g, px, py, x, y, at, time) { water(g, px, py, x, y, at, time, OASIS) }
  function cactus(g, px, py, x, y, bare) {
    if (bare !== true) dune(g, px, py, x, y)
    shadow(g, px + 3, py + 14, 10)
    R(g, OUT, px + 6, py + 1, 5, 14)
    R(g, '#4a9a4a', px + 7, py + 2, 3, 13)
    R(g, '#6aba5a', px + 7, py + 2, 1, 13)
    R(g, OUT, px + 2, py + 5, 4, 3)
    R(g, OUT, px + 2, py + 3, 3, 5)
    R(g, '#4a9a4a', px + 3, py + 4, 1, 3)
    R(g, '#4a9a4a', px + 4, py + 6, 2, 1)
    R(g, OUT, px + 11, py + 7, 4, 3)
    R(g, OUT, px + 12, py + 4, 3, 6)
    R(g, '#4a9a4a', px + 13, py + 5, 1, 4)
    R(g, '#f070a0', px + 8, py, 2, 2)
  }
  function sandstone(g, px, py, x, y) {
    dune(g, px, py, x, y)
    shadow(g, px + 3, py + 13, 11)
    blob(g, px + 2, py + 5, 12, 9, '#c8946a')
    R(g, '#a87450', px + 3, py + 10, 10, 3)
    R(g, '#e8b88a', px + 4, py + 6, 4, 2)
  }

  // ---------- map borders ----------
  // The edge of each map is a line of separate things standing on the ground (trees, pines,
  // bushes, boulders), picked per tile so the border looks natural rather than like a wall.
  // Treetops reach up a little into the row above, like a real tree line.
  // An outlined oval, w x h, its top-left at (x, y); `inside` lets you shade rows of it.
  function disc(g, x, y, w, h, fill, inside) {
    const rx = w / 2
    const ry = h / 2
    for (let r = 0; r < h; r++) {
      const dy = (r + 0.5 - ry) / ry
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy)))
      if (half <= 0) continue
      R(g, OUT, x + rx - half, y + r, half * 2, 1)
      if (half > 1) R(g, inside ? inside(r, h) || fill : fill, x + rx - half + 1, y + r, half * 2 - 2, 1)
    }
  }

  function roundTree(g, px, py, c) {
    R(g, 'rgba(20,10,0,0.22)', px + 1, py + 13, 14, 3)
    R(g, OUT, px + 6, py + 7, 5, 9)
    R(g, '#7a4a2a', px + 7, py + 7, 3, 8)
    R(g, '#5a3420', px + 9, py + 7, 1, 8)
    // a round canopy, darker underneath
    disc(g, px - 1, py - 8, 18, 17, c.mid, (r, h) => (r > h - 5 ? c.shadow : null))
    disc(g, px + 2, py - 6, 7, 6, c.light)
    disc(g, px + 9, py - 3, 5, 4, c.light)
    R(g, c.shine, px + 4, py - 5, 2, 1)
    R(g, c.shine, px + 10, py - 2, 1, 1)
    R(g, c.shadow, px + 6, py + 1, 2, 1)
  }
  function pine(g, px, py, c) {
    R(g, 'rgba(20,10,0,0.22)', px + 2, py + 13, 12, 3)
    R(g, OUT, px + 6, py + 10, 4, 6)
    R(g, '#6a3e22', px + 7, py + 10, 2, 5)
    for (let k = 0; k < 4; k++) {
      const w = 6 + k * 3
      const x = px + 8 - Math.ceil(w / 2)
      const y = py - 7 + k * 4
      R(g, OUT, x - 1, y, w + 2, 5)
      R(g, c.dark, x, y + 1, w, 3)
      R(g, c.light, x + 1, y + 1, Math.max(2, Math.floor(w / 3)), 1)
    }
    R(g, OUT, px + 7, py - 9, 2, 3)
  }
  function bushyTree(g, px, py, c) {
    R(g, 'rgba(20,10,0,0.22)', px + 1, py + 13, 14, 3)
    // three overlapping rounded clumps
    disc(g, px - 1, py + 3, 10, 11, c.mid, (r, h) => (r > h - 4 ? c.shadow : null))
    disc(g, px + 7, py + 3, 10, 11, c.mid, (r, h) => (r > h - 4 ? c.shadow : null))
    disc(g, px + 2, py - 2, 12, 11, c.mid, (r, h) => (r > h - 3 ? c.shadow : null))
    disc(g, px + 4, py, 5, 4, c.light)
    disc(g, px + 10, py + 5, 4, 3, c.light)
  }
  function boulder(g, px, py, stone, fern) {
    R(g, 'rgba(20,10,0,0.22)', px + 1, py + 13, 14, 3)
    blob(g, px + 1, py + 3, 14, 12, stone.base)
    R(g, stone.dark, px + 2, py + 10, 12, 4)
    R(g, stone.light, px + 3, py + 4, 5, 3)
    if (stone.moss) R(g, stone.moss, px + 2, py + 3, 7, 2)
    if (fern) {
      R(g, OUT, px + 10, py + 6, 5, 8)
      R(g, fern, px + 11, py + 7, 3, 6)
      R(g, fern, px + 13, py + 5, 2, 3)
    }
  }
  function cypress(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px + 3, py + 13, 10, 3)
    R(g, OUT, px + 7, py + 11, 3, 5)
    R(g, '#6a4a2a', px + 8, py + 11, 1, 4)
    blob(g, px + 3, py - 10, 10, 23, '#3a6a3a')
    R(g, '#5a8a4a', px + 5, py - 7, 2, 12)
    R(g, '#2a4e2c', px + 9, py - 4, 2, 14)
  }

  const OAK = { mid: '#4a8a2e', shadow: '#2e5e1e', light: '#6aae40', shine: '#9ad060' }
  const SAKURA = { mid: '#f0a0c0', shadow: '#c46890', light: '#ffc4da', shine: '#fff0f6' }
  const PINE = { dark: '#2e6a3a', light: '#4a8a4a' }
  const STONE = { base: '#9a9a92', dark: '#74746c', light: '#c8c8be', moss: '#5a8a3a' }

  // What stands in a border tile: a hash of its position picks from a mix for each kind of place.
  function borderTile(ground, mix) {
    return (g, px, py, x, y, at, time) => {
      ground(g, px, py, x, y, at, time)
      const k = hash(x, y, 200) % 100
      let acc = 0
      for (const [weight, draw] of mix) {
        acc += weight
        if (k < acc) return draw(g, px, py, x, y)
      }
    }
  }
  const MEADOW_EDGE = borderTile(grass, [
    [60, (g, px, py) => roundTree(g, px, py, OAK)],
    [18, (g, px, py) => pine(g, px, py, PINE)],
    [12, (g, px, py) => bushyTree(g, px, py, OAK)],
    [10, (g, px, py) => boulder(g, px, py, STONE, '#4a9a3a')],
  ])
  const BLOSSOM_EDGE = borderTile(blossomGrass, [
    [62, (g, px, py) => roundTree(g, px, py, SAKURA)],
    [18, (g, px, py) => pine(g, px, py, PINE)],
    [10, (g, px, py) => bushyTree(g, px, py, SAKURA)],
    [10, (g, px, py) => boulder(g, px, py, STONE, '#4a9a3a')],
  ])
  const SEASIDE_EDGE = borderTile(sand, [
    [45, (g, px, py) => olive(g, px, py, 0, 0, true)],
    [35, (g, px, py) => cypress(g, px, py)],
    [20, (g, px, py) => boulder(g, px, py, { base: '#a8a8a0', dark: '#80807a', light: '#d8d8d0' }, '#6a9a48')],
  ])
  const DESERT_EDGE = borderTile(dune, [
    [60, (g, px, py) => palm(g, px, py, 0, 0, true)],
    [20, (g, px, py) => cactus(g, px, py, 0, 0, true)],
    [20, (g, px, py) => boulder(g, px, py, { base: '#c8946a', dark: '#a87450', light: '#e8b88a' })],
  ])

  // ---------- floors for rooms in themed places ----------
  // Tatami mats with green cloth edges.
  function tatami(g, px, py, x, y) {
    R(g, '#cdbf80', px, py, T, T)
    for (let k = 1; k < T; k += 2) R(g, '#bfae6e', px, py + k, T, 1)
    if (y % 2 === 0) R(g, '#3a5a3a', px, py, T, 2)
    if ((x + (y >> 1)) % 2 === 0) R(g, '#3a5a3a', px, py, 2, T)
    R(g, '#ddd098', px + 3, py + 4, 6, 1)
  }
  // Warm terracotta tiles.
  function terracotta(g, px, py, x, y) {
    R(g, '#b86440', px, py, T, T)
    for (const [sx, sy] of [[0, 0], [8, 0], [0, 8], [8, 8]]) {
      const k = hash(x * 2 + sx, y * 2 + sy, 7) % 3
      R(g, ['#d8845a', '#d0784e', '#e0906a'][k], px + sx + 1, py + sy + 1, 7, 7)
      R(g, '#eaa07a', px + sx + 1, py + sy + 1, 7, 1)
    }
  }
  // Painted mosaic tiles: a little star in every one.
  function mosaic(g, px, py) {
    R(g, '#f0e4cc', px, py, T, T)
    R(g, '#d8c8a8', px, py + 15, T, 1)
    R(g, '#d8c8a8', px + 15, py, 1, T)
    R(g, '#2a7ab0', px + 6, py + 3, 3, 9)
    R(g, '#2a7ab0', px + 3, py + 6, 9, 3)
    R(g, '#f0c040', px + 7, py + 7, 1, 1)
    for (const [cx, cy] of [[0, 0], [13, 0], [0, 13], [13, 13]]) R(g, '#3aa890', px + cx, py + cy, 2, 2)
  }

  // =============== Chapter 2 places ===============
  // A filled oval with no outline (clouds, glows).
  function oval(g, x, y, w, h, fill) {
    const rx = w / 2
    const ry = h / 2
    for (let r = 0; r < h; r++) {
      const dy = (r + 0.5 - ry) / ry
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy)))
      if (half > 0) R(g, fill, Math.round(x + rx - half), Math.round(y + r), half * 2, 1)
    }
  }
  // Planks over water (where water is beside it), otherwise on the ground: piers and bridges.
  function planks(waterDraw, groundDraw) {
    return (g, px, py, x, y, at, time) => {
      if (at(x - 1, y) === 'w' || at(x + 1, y) === 'w') waterDraw(g, px, py, x, y, at, time)
      else groundDraw(g, px, py, x, y, at, time)
      R(g, OUT, px + 2, py, 12, T)
      R(g, '#b88a58', px + 3, py, 10, T)
      for (let k = 0; k < T; k += 4) R(g, '#8a6038', px + 3, py + k + 3, 10, 1)
      R(g, '#d8aa78', px + 3, py, 1, T)
      R(g, '#5a3a20', px + 1, py + 6, 2, 4)
      R(g, '#5a3a20', px + 13, py + 6, 2, 4)
    }
  }

  // Jade Harbour (China): plum petals on the grass, grey brick paving, bamboo and willows.
  function jadeGrass(g, px, py, x, y) {
    grass(g, px, py, x, y)
    const h = hash(x, y, 170)
    if (h % 3 === 0) { R(g, '#f8e4ec', px + (h % 13), py + ((h >>> 5) % 13), 2, 1); R(g, '#f8e4ec', px + ((h >>> 9) % 13), py + ((h >>> 13) % 13), 1, 1) }
  }
  function peonies(g, px, py, x, y) {
    grass(g, px, py, x, y)
    for (let i = 0; i < 2; i++) {
      const h = hash(x, y, i + 171)
      const fx = px + 3 + (h % 9)
      const fy = py + 3 + ((h >>> 5) % 9)
      R(g, '#3a7a2a', fx - 1, fy + 3, 4, 1)
      R(g, OUT, fx - 1, fy - 1, 5, 4)
      R(g, i ? '#e83a5a' : '#f8a0c0', fx, fy, 3, 2)
      R(g, '#f8e070', fx + 1, fy, 1, 1)
    }
  }
  function greyBricks(g, px, py, x, y, at) {
    R(g, '#76767e', px, py, T, T)
    clip(g, px, py, T, T, () => {
      for (let row = 0; row < 4; row++) {
        const off = (row + y) % 2 ? 4 : 0
        for (let col = -1; col < 3; col++) {
          R(g, '#aeaeb6', px + col * 8 + off + 1, py + row * 4 + 1, 7, 3)
          R(g, '#c6c6ce', px + col * 8 + off + 1, py + row * 4 + 1, 7, 1)
        }
      }
    })
    fringe(g, px, py, x, y, at, G.base, '#4e7a3a')
  }
  const HARBOUR = { deep: '#2a6a84', wave: '#4a92a6', foam: true, drift: true }
  function harbour(g, px, py, x, y, at, time) { water(g, px, py, x, y, at, time, HARBOUR) }
  function peonyBush(g, px, py, x, y) {
    bush(g, px, py, x, y)
    for (let i = 0; i < 4; i++) {
      const h = hash(x, y, i + 175)
      R(g, i % 2 ? '#e83a5a' : '#f8a0c0', px + 3 + (h % 9), py + 3 + ((h >>> 4) % 7), 2, 2)
    }
  }
  function bambooClump(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px + 1, py + 13, 14, 3)
    for (const [dx, top] of [[2, -8], [6, -13], [10, -6], [13, -11]]) {
      R(g, OUT, px + dx - 1, py + top, 3, 16 - top)
      R(g, '#7aba48', px + dx, py + top + 1, 1, 15 - top)
      for (let ny = py + top + 4; ny < py + 15; ny += 5) R(g, '#3a7a2a', px + dx - 1, ny, 3, 1)
      R(g, '#4a9a32', px + dx + 1, py + top + 2, 4, 1)
      R(g, '#5aaa3a', px + dx - 4, py + top + 6, 4, 1)
      R(g, '#4a9a32', px + dx + 1, py + top + 9, 3, 1)
    }
  }
  function willow(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px + 1, py + 13, 14, 3)
    R(g, OUT, px + 6, py + 4, 5, 12)
    R(g, '#6a4a2a', px + 7, py + 4, 3, 11)
    disc(g, px - 1, py - 8, 18, 12, '#7ab04a', (r, h) => (r > h - 4 ? '#5a9038' : null))
    for (let k = 0; k < 16; k += 2) {
      const len = 6 + (hash(px, k, 7) % 9)
      R(g, OUT, px + k, py - 1, 1, len + 1)
      R(g, k % 4 ? '#8ac05a' : '#6aa040', px + k, py - 1, 1, len)
    }
  }
  const JADE_EDGE = borderTile(jadeGrass, [
    [40, (g, px, py) => bambooClump(g, px, py)],
    [30, (g, px, py) => willow(g, px, py)],
    [18, (g, px, py) => pine(g, px, py, PINE)],
    [12, (g, px, py) => boulder(g, px, py, STONE, '#4a9a3a')],
  ])
  // Red lacquered floorboards.
  function lacquer(g, px, py, x, y) {
    for (let k = 0; k < 4; k++) {
      R(g, (k + y) % 2 ? '#8a2e26' : '#9a382c', px, py + k * 4, T, 3)
      R(g, '#5a1a16', px, py + k * 4 + 3, T, 1)
    }
    const off = (y * 5 + x * 7) % 12
    R(g, '#5a1a16', px + off, py, 1, 3)
    R(g, '#b04a3a', px + 1, py, 4, 1)
  }

  // Bloemendam (the Netherlands): tulip fields, brick paths, canals and poplars.
  const TULIPS = ['#e83a3a', '#f8d838', '#f070a0', '#f08828', '#9a5ad8']
  function tulipField(g, px, py, x, y) {
    grass(g, px, py, x, y)
    const c = TULIPS[(y + Math.floor(x / 4)) % TULIPS.length]
    for (const row of [4, 11]) {
      for (const col of [2, 6, 10, 14]) {
        R(g, '#3a7a2a', px + col, py + row + 1, 1, 3)
        R(g, '#4a9a32', px + col + 1, py + row + 2, 1, 1)
        R(g, c, px + col - 1, py + row - 2, 3, 3)
        R(g, shade(c, 0.7), px + col, py + row - 2, 1, 1)
        R(g, shade(c, 1.3), px + col - 1, py + row - 2, 1, 1)
      }
    }
  }
  function klinkers(g, px, py, x, y, at) {
    R(g, '#7a3a2a', px, py, T, T)
    for (let row = 0; row < 8; row++) {
      const off = (row + y * 8) % 2 ? 3 : 0
      for (let col = 0; col < 3; col++) {
        const bx = col * 6 + off
        R(g, (row + col) % 3 ? '#b8603e' : '#a85036', px + bx, py + row * 2, Math.min(5, T - bx), 1)
      }
    }
    fringe(g, px, py, x, y, at, G.base, '#4e7a3a')
  }
  const CANAL = { deep: '#3a6a90', wave: '#5a8ab0', bank: '#a85a3a', bankDark: '#7a3a24', bankLow: '#c87a5a', drift: true }
  function canal(g, px, py, x, y, at, time) { water(g, px, py, x, y, at, time, CANAL) }
  function poplar(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px + 3, py + 13, 10, 3)
    R(g, OUT, px + 7, py + 11, 3, 5)
    R(g, '#6a4a2a', px + 8, py + 11, 1, 4)
    blob(g, px + 3, py - 11, 10, 24, '#5a9a3a')
    R(g, '#7aba4a', px + 5, py - 8, 2, 13)
    R(g, '#3a7a2a', px + 9, py - 5, 2, 15)
  }
  const DUTCH_EDGE = borderTile(grass, [
    [45, (g, px, py) => roundTree(g, px, py, OAK)],
    [40, (g, px, py) => poplar(g, px, py)],
    [15, (g, px, py) => bushyTree(g, px, py, OAK)],
  ])
  // Blue and white Delft tiles.
  function delft(g, px, py) {
    R(g, '#f4f4ee', px, py, T, T)
    R(g, '#c8ccd8', px, py + 15, T, 1)
    R(g, '#c8ccd8', px + 15, py, 1, T)
    R(g, '#3a5ab0', px + 7, py + 3, 1, 9)
    R(g, '#3a5ab0', px + 3, py + 7, 9, 1)
    R(g, '#3a5ab0', px + 5, py + 5, 5, 5)
    R(g, '#f4f4ee', px + 6, py + 6, 3, 3)
    R(g, '#3a5ab0', px + 7, py + 7, 1, 1)
    for (const [cx, cy] of [[1, 1], [12, 1], [1, 12], [12, 12]]) R(g, '#7a90d0', px + cx, py + cy, 2, 2)
  }

  // Wattle Creek (Australia): red earth, gum trees, spinifex and a billabong.
  function redEarth(g, px, py, x, y) {
    R(g, '#c8743e', px, py, T, T)
    for (let i = 0; i < 5; i++) {
      const h = hash(x, y, i + 180)
      R(g, i % 2 ? '#b0602e' : '#d88a52', px + (h % 14), py + ((h >>> 5) % 15), 2, 1)
    }
    const h = hash(x, y, 186)
    if (h % 4 === 0) {
      const fx = px + 3 + (h % 9)
      const fy = py + 4 + ((h >>> 5) % 8)
      R(g, '#a8a050', fx, fy, 1, 3)
      R(g, '#a8a050', fx - 1, fy + 1, 1, 2)
      R(g, '#a8a050', fx + 1, fy + 1, 1, 2)
    }
  }
  function wattleTuft(g, px, py, x, y) {
    redEarth(g, px, py, x, y)
    const h = hash(x, y, 187)
    const fx = px + 3 + (h % 6)
    const fy = py + 4 + ((h >>> 5) % 5)
    R(g, OUT, fx - 1, fy + 2, 9, 5)
    R(g, '#5a8a48', fx, fy + 3, 7, 3)
    for (const [a, b] of [[0, 1], [3, 0], [6, 1], [1, 3], [5, 3]]) { R(g, '#f8d838', fx + a, fy + b, 2, 2); R(g, '#fff090', fx + a, fy + b, 1, 1) }
  }
  function dirtTrack(g, px, py, x, y, at) {
    R(g, '#dcae7a', px, py, T, T)
    for (let i = 0; i < 4; i++) {
      const h = hash(x, y, i + 188)
      R(g, i % 2 ? '#c89a68' : '#ecc494', px + (h % 13), py + ((h >>> 5) % 15), 3, 1)
    }
    fringe(g, px, py, x, y, at, '#c8743e', '#a85a2e')
  }
  const BILLABONG = { deep: '#3a6a5a', wave: '#5a8a72', bank: '#a8582a', bankDark: '#7a3a18', bankLow: '#c87040' }
  function billabong(g, px, py, x, y, at, time) { water(g, px, py, x, y, at, time, BILLABONG) }
  function gumTree(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px + 1, py + 13, 14, 3)
    R(g, OUT, px + 6, py, 4, 16)
    R(g, '#ece4d4', px + 7, py, 2, 15)
    R(g, '#b8ac98', px + 8, py + 4, 1, 4)
    R(g, OUT, px + 2, py - 2, 6, 2)
    R(g, OUT, px + 9, py - 4, 5, 2)
    for (const [cx, cy, w, h] of [[-2, -9, 10, 8], [6, -12, 11, 9], [3, -5, 9, 6]]) disc(g, px + cx, py + cy, w, h, '#7a9a78', (r, hh) => (r > hh - 3 ? '#5a7a5a' : null))
    R(g, '#a0bc9a', px + 1, py - 7, 3, 1)
    R(g, '#a0bc9a', px + 9, py - 10, 3, 1)
  }
  function spinifex(g, px, py, x, y) {
    if (x !== undefined) redEarth(g, px, py, x, y)
    shadow(g, px + 2, py + 14, 12)
    disc(g, px + 1, py + 5, 14, 10, '#a8a850', (r, h) => (r > h - 3 ? '#7a8038' : null))
    for (let k = 2; k < 14; k += 3) { R(g, '#c8c870', px + k, py + 3 + (k % 2), 1, 4); R(g, OUT, px + k, py + 2 + (k % 2), 1, 1) }
  }
  const RED_ROCK = { base: '#b8582e', dark: '#8a3a1e', light: '#d8784a' }
  function redRock(g, px, py, x, y) {
    redEarth(g, px, py, x, y)
    boulder(g, px, py, RED_ROCK)
  }
  const OUTBACK_EDGE = borderTile(redEarth, [
    [55, (g, px, py) => gumTree(g, px, py)],
    [25, (g, px, py) => boulder(g, px, py, RED_ROCK)],
    [20, (g, px, py) => spinifex(g, px, py)],
  ])
  // Wide gum-wood floorboards.
  function gumBoards(g, px, py, x, y) {
    const tones = ['#d0aa7a', '#c09868', '#d8b282']
    for (let k = 0; k < 3; k++) {
      const bx = k * 5 + (k ? 1 : 0)
      R(g, tones[(x + k) % 3], px + bx, py, k === 2 ? T - bx : 5, T)
      R(g, '#8a6a48', px + bx + (k === 2 ? T - bx - 1 : 4), py, 1, T)
    }
    R(g, '#8a6a48', px, py + ((x * 7 + y * 5) % 16), 5, 1)
  }

  // Mbuyu Village (East Africa): golden grass, red earth paths, acacias, baobabs and a waterhole.
  function savannaGrass(g, px, py, x, y) {
    R(g, '#d8b860', px, py, T, T)
    for (let i = 0; i < 5; i++) {
      const h = hash(x, y, i + 190)
      const bx = px + 1 + (h % 13)
      const by = py + 1 + ((h >>> 5) % 12)
      R(g, i % 2 ? '#b8963e' : '#e8d080', bx, by, 1, 3)
      R(g, '#c8a048', bx + 1, by + 1, 1, 2)
    }
  }
  function savannaFlowers(g, px, py, x, y) {
    savannaGrass(g, px, py, x, y)
    for (let i = 0; i < 3; i++) {
      const h = hash(x, y, i + 7)
      const fx = px + 3 + (h % 10)
      const fy = py + 3 + ((h >>> 5) % 10)
      R(g, '#6a8a38', fx, fy + 1, 1, 2)
      R(g, i % 2 ? '#e8583a' : '#f0a028', fx - 1, fy, 3, 1)
      R(g, i % 2 ? '#e8583a' : '#f0a028', fx, fy - 1, 1, 1)
    }
  }
  function laterite(g, px, py, x, y, at) {
    R(g, '#c0643a', px, py, T, T)
    for (let i = 0; i < 4; i++) {
      const h = hash(x, y, i + 195)
      R(g, i % 2 ? '#a8522e' : '#d47a4a', px + (h % 13), py + ((h >>> 5) % 15), 2, 1)
    }
    fringe(g, px, py, x, y, at, '#d8b860', '#b89040')
  }
  const WATERHOLE = { deep: '#4a7a90', wave: '#6a9ab0', bank: '#8a5a38', bankDark: '#6a4024', bankLow: '#a87a50' }
  function waterhole(g, px, py, x, y, at, time) { water(g, px, py, x, y, at, time, WATERHOLE) }
  function acacia(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px - 1, py + 13, 18, 3)
    R(g, OUT, px + 7, py + 1, 3, 15)
    R(g, '#5a3a24', px + 8, py + 1, 1, 14)
    R(g, OUT, px + 3, py - 1, 5, 2)
    R(g, OUT, px + 9, py - 2, 5, 2)
    R(g, OUT, px - 3, py - 7, 22, 6)
    R(g, '#6a8a3a', px - 2, py - 6, 20, 4)
    R(g, '#8aaa4a', px, py - 6, 12, 1)
    R(g, '#4a6a2a', px - 2, py - 3, 20, 1)
  }
  function baobab(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px, py + 13, 16, 3)
    R(g, OUT, px + 3, py - 2, 10, 18)
    R(g, '#9a8070', px + 4, py - 2, 8, 17)
    R(g, '#b8a090', px + 5, py - 1, 2, 14)
    R(g, '#7a6050', px + 10, py, 1, 14)
    for (const [bx, by] of [[1, -6], [6, -8], [11, -6]]) {
      R(g, OUT, px + bx, py + by, 4, 7)
      R(g, '#8a7060', px + bx + 1, py + by + 1, 2, 6)
      disc(g, px + bx - 3, py + by - 5, 10, 6, '#6a8a3a')
    }
  }
  function termiteMound(g, px, py) {
    R(g, 'rgba(20,10,0,0.22)', px + 2, py + 13, 12, 3)
    for (let r = 0; r < 18; r++) {
      const w = 2 + Math.round(r * 0.55)
      R(g, OUT, px + 8 - w - 1, py - 3 + r, w * 2 + 2, 1)
      R(g, r % 5 ? '#b8784a' : '#a0643a', px + 8 - w, py - 3 + r, w * 2, 1)
    }
    R(g, '#d0905a', px + 6, py + 2, 2, 8)
  }
  const SAVANNA_EDGE = borderTile(savannaGrass, [
    [45, (g, px, py) => acacia(g, px, py)],
    [35, (g, px, py) => baobab(g, px, py)],
    [20, (g, px, py) => termiteMound(g, px, py)],
  ])
  function thornBush(g, px, py, x, y) {
    savannaGrass(g, px, py, x, y)
    shadow(g, px + 2, py + 14, 13)
    disc(g, px + 1, py + 3, 14, 12, '#7a8a48', (r, h) => (r > h - 4 ? '#5a6a34' : null))
    R(g, '#9aaa5a', px + 4, py + 5, 4, 2)
    R(g, '#f0f0e0', px + 9, py + 6, 1, 1)
    R(g, '#f0f0e0', px + 5, py + 9, 1, 1)
  }
  function granite(g, px, py, x, y) {
    savannaGrass(g, px, py, x, y)
    boulder(g, px, py, { base: '#a89a88', dark: '#7a6e60', light: '#d0c4b4' })
  }
  // Smoothed earth with a woven mat pattern.
  function wovenMat(g, px, py, x, y) {
    R(g, '#b88a58', px, py, T, T)
    for (let k = 0; k < 4; k++) {
      for (let j = 0; j < 4; j++) {
        const on = (k + j + x + y) % 2
        R(g, on ? '#d0a46a' : '#a87a4a', px + k * 4, py + j * 4, on ? 4 : 1, on ? 1 : 4)
      }
    }
    if ((x + y) % 3 === 0) R(g, '#8a3a2a', px, py + 7, T, 1)
  }

  // Each theme swaps some tile letters for its own art; anything it doesn't list looks like the meadow.
  const THEMES = {
    blossom: { g: blossomGrass, ',': blossomFlowers, '=': flagstones, t: BLOSSOM_EDGE, w: koiPond, b: azalea, '.': tatami },
    seaside: { g: sand, ',': beachFlowers, '=': cobbles, t: SEASIDE_EDGE, w: sea, p: pier, b: shrub, o: beachRock, '.': terracotta },
    desert: { g: dune, ',': dryTuft, '=': clay, t: DESERT_EDGE, w: oasis, b: cactus, o: sandstone, '.': mosaic },
    jade: { g: jadeGrass, ',': peonies, '=': greyBricks, t: JADE_EDGE, w: harbour, p: planks(harbour, jadeGrass), b: peonyBush, '.': lacquer },
    dutch: { ',': tulipField, '=': klinkers, t: DUTCH_EDGE, w: canal, p: planks(canal, grass), '.': delft },
    outback: { g: redEarth, ',': wattleTuft, '=': dirtTrack, t: OUTBACK_EDGE, w: billabong, b: spinifex, o: redRock, '.': gumBoards },
    savanna: { g: savannaGrass, ',': savannaFlowers, '=': laterite, t: SAVANNA_EDGE, w: waterhole, b: thornBush, o: granite, '.': wovenMat },
  }

  // ---------- indoor tiles ----------
  // A basket-weave parquet floor.
  function floor(g, px, py, x, y) {
    for (let q = 0; q < 4; q++) {
      const qx = px + (q % 2) * 8
      const qy = py + (q >> 1) * 8
      const across = ((q % 2) + (q >> 1) + x + y) % 2 === 0
      R(g, '#a06a3e', qx, qy, 8, 8)
      for (let k = 0; k < 2; k++) {
        if (across) { R(g, '#b87c4a', qx, qy + k * 4, 8, 1); R(g, '#6e4424', qx, qy + k * 4 + 3, 8, 1) }
        else { R(g, '#b87c4a', qx + k * 4, qy, 1, 8); R(g, '#6e4424', qx + k * 4 + 3, qy, 1, 8) }
      }
    }
  }

  function wall(g, px, py, x, y, at) {
    const above = at(x, y - 1)
    const below = at(x, y + 1)
    if (above !== null && above !== 'W') {
      // the top of a front (south) wall
      R(g, '#3a2414', px, py, T, T)
      R(g, '#6a4428', px, py, T, 3)
      R(g, '#8a5a34', px, py, T, 1)
      R(g, '#24140a', px, py + 15, T, 1)
      return
    }
    R(g, '#dcc8a2', px, py, T, T)
    for (let i = 0; i < 3; i++) {
      const h = hash(x, y, i + 30)
      R(g, '#ceb68e', px + (h % 14), py + ((h >>> 4) % 14), 2, 1)
    }
    if (above === null) {
      R(g, '#5a3820', px, py, T, 4)
      R(g, '#7a5030', px, py + 3, T, 1)
    }
    if (below !== 'W' && below !== null) {
      // the lower wall, just above the floor: wooden wainscot
      R(g, '#a87048', px, py + 6, T, 1)
      R(g, '#7a4a28', px, py + 7, T, 9)
      for (let i = 0; i < 4; i++) R(g, '#5e3818', px + i * 4 + 3, py + 8, 1, 6)
      R(g, '#9a6238', px, py + 8, T, 1)
      R(g, '#3e2410', px, py + 14, T, 2)
    }
    if (x % 4 === 0) {
      // a timber post
      R(g, '#6a4224', px, py, 3, T)
      R(g, '#8a5a34', px, py, 1, T)
      R(g, '#3e2410', px + 3, py, 1, T)
    }
  }

  // A doorway in the front wall, with steps down.
  function doorway(g, px, py) {
    R(g, '#24140a', px, py, T, T)
    R(g, '#8a5a34', px + 2, py + 1, 12, 3)
    R(g, '#6a4428', px + 2, py + 5, 12, 3)
    R(g, '#4a2e18', px + 2, py + 9, 12, 3)
    R(g, '#a87048', px, py, 2, T)
    R(g, '#a87048', px + 14, py, 2, T)
    R(g, '#c89060', px, py, 1, T)
  }

  const TILES = {
    g: grass, ',': flowers, '=': path, t: forest, f: fence, o: rock, b: bush, u: stump, w: water,
    '.': floor, W: wall, D: doorway,
  }
  const SOLID_TILES = new Set(['W', 't', 'f', 'o', 'b', 'u', 'w'])
  TILES.p = pier
  TILES.t = MEADOW_EDGE

  function tile(g, ch, px, py, x, y, at, time, theme) {
    const draw = (THEMES[theme] && THEMES[theme][ch]) || TILES[ch]
    if (draw) draw(g, px, py, x, y, at, time)
    else R(g, '#ff00ff', px, py, T, T) // an unknown tile shows bright pink
  }

  // ---------- furniture ----------
  const BOOKS = ['#c0504a', '#5a7ac0', '#e0a03a', '#4f8a5a', '#9a5ab0', '#e8e0d0']

  const FURNITURE = {
    rug: {
      solid: false,
      draw(g, px, py, W, H, f) {
        const c = f.color || '#a84848'
        R(g, shade(c, 0.7), px, py, W, H)
        R(g, c, px + 1, py + 1, W - 2, H - 2)
        R(g, '#e8c070', px + 3, py + 3, W - 6, 1)
        R(g, '#e8c070', px + 3, py + H - 4, W - 6, 1)
        R(g, '#e8c070', px + 3, py + 3, 1, H - 6)
        R(g, '#e8c070', px + W - 4, py + 3, 1, H - 6)
        for (let dx = px + 8; dx < px + W - 5; dx += 8) {
          for (let dy = py + 8; dy < py + H - 5; dy += 8) {
            R(g, shade(c, 1.35), dx - 1, dy, 3, 1)
            R(g, shade(c, 1.35), dx, dy - 1, 1, 3)
          }
        }
        for (let i = py + 1; i < py + H - 1; i += 2) {
          R(g, '#f0e0c0', px - 1, i)
          R(g, '#f0e0c0', px + W, i)
        }
      },
    },
    mat: {
      solid: false,
      draw(g, px, py) {
        blob(g, px + 1, py + 4, 14, 10, '#c8644a')
        R(g, '#e08a64', px + 2, py + 5, 12, 3)
        R(g, '#94402c', px + 6, py + 9, 4, 3)
        for (const [a, b] of [[5, 8], [7, 7], [9, 7], [11, 8]]) R(g, '#94402c', px + a, py + b)
      },
    },
    bookshelf: {
      draw(g, px, py, W, H) {
        R(g, OUT, px, py, W, H)
        R(g, '#7a4a28', px + 1, py + 1, W - 2, H - 2)
        R(g, '#a06a3c', px + 1, py + 1, W - 2, 2)
        R(g, '#3a2214', px + 3, py + 4, W - 6, H - 7)
        for (let sy = py + 4; sy + 9 <= py + H - 2; sy += 9) {
          let bx = px + 4
          while (bx < px + W - 6) {
            const bw = 2 + (hash(bx, sy, 2) % 2)
            const bh = 4 + (hash(bx, sy, 3) % 3)
            const c = BOOKS[hash(bx, sy, 1) % BOOKS.length]
            R(g, c, bx, sy + 7 - bh, bw, bh)
            R(g, shade(c, 1.3), bx, sy + 7 - bh, 1, bh)
            bx += bw + 1
          }
          R(g, '#9a6238', px + 3, sy + 7, W - 6, 1)
          R(g, '#5a3418', px + 3, sy + 8, W - 6, 1)
        }
      },
    },
    chalkboard: {
      draw(g, px, py, W, H) {
        R(g, OUT, px, py + 1, W, H - 3)
        R(g, '#9a6238', px + 1, py + 2, W - 2, H - 5)
        R(g, '#c08450', px + 1, py + 2, W - 2, 1)
        R(g, '#2a4e32', px + 3, py + 4, W - 6, H - 11)
        R(g, '#335c3c', px + 3, py + 4, W - 6, 2)
        const c = '#e8efe8'
        // "3 6 9" in chalk
        R(g, c, px + 6, py + 8, 3, 1); R(g, c, px + 8, py + 8, 1, 5); R(g, c, px + 6, py + 10, 3, 1); R(g, c, px + 6, py + 12, 3, 1)
        R(g, c, px + 12, py + 8, 3, 1); R(g, c, px + 12, py + 8, 1, 5); R(g, c, px + 12, py + 10, 3, 1); R(g, c, px + 14, py + 10, 1, 3); R(g, c, px + 12, py + 12, 3, 1)
        R(g, c, px + 18, py + 8, 3, 1); R(g, c, px + 18, py + 8, 1, 3); R(g, c, px + 20, py + 8, 1, 5); R(g, c, px + 18, py + 10, 3, 1)
        R(g, c, px + 6, py + 16, 18, 1)
        R(g, c, px + 9, py + 19, 12, 1)
        R(g, '#6a4224', px + 2, py + H - 6, W - 4, 2)
        R(g, '#f4f4f4', px + 6, py + H - 7, 4, 1)
      },
    },
    window: {
      draw(g, px, py) {
        R(g, OUT, px + 1, py + 2, 14, 12)
        R(g, '#6a4224', px + 2, py + 3, 12, 10)
        R(g, '#a8dcf4', px + 3, py + 4, 10, 8)
        R(g, '#d8f2ff', px + 3, py + 4, 10, 2)
        R(g, '#6a4224', px + 7, py + 4, 2, 8)
        R(g, '#6a4224', px + 3, py + 8, 10, 1)
        R(g, '#8a5a34', px + 1, py + 13, 14, 2)
      },
    },
    lamp: {
      draw(g, px, py) {
        R(g, 'rgba(255,224,140,0.25)', px + 2, py + 1, 12, 11)
        R(g, OUT, px + 6, py + 7, 4, 6)
        R(g, '#c89a3c', px + 7, py + 8, 2, 4)
        R(g, OUT, px + 5, py + 2, 6, 6)
        R(g, '#ffe890', px + 6, py + 3, 4, 4)
        R(g, '#fff8d8', px + 7, py + 4, 1, 2)
      },
    },
    bed: {
      draw(g, px, py, W, H, f) {
        const q = f.color || '#6a8ad8'
        R(g, OUT, px, py, W, H)
        R(g, '#8a5530', px + 1, py + 1, W - 2, 5)
        R(g, '#b07040', px + 1, py + 1, W - 2, 1)
        R(g, '#f8f0e0', px + 3, py + 5, W - 6, 6)
        R(g, '#e0d4c0', px + 3, py + 9, W - 6, 2)
        R(g, q, px + 2, py + 11, W - 4, H - 13)
        for (let cy = 0; cy * 3 < H - 14; cy++) {
          for (let cx = 0; cx * 3 < W - 4; cx++) {
            if ((cx + cy) % 2) R(g, shade(q, 1.2), px + 2 + cx * 3, py + 12 + cy * 3, 3, 3)
          }
        }
        R(g, shade(q, 0.75), px + 2, py + 11, W - 4, 1)
        R(g, '#6a3c20', px + 1, py + H - 2, W - 2, 1)
      },
    },
    table: {
      draw(g, px, py, W) {
        R(g, 'rgba(20,10,0,0.25)', px + 2, py + 12, W - 4, 3)
        R(g, OUT, px + 3, py + 9, 3, 6)
        R(g, OUT, px + W - 6, py + 9, 3, 6)
        R(g, '#6a3c20', px + 4, py + 9, 1, 5)
        R(g, '#6a3c20', px + W - 5, py + 9, 1, 5)
        blob(g, px, py + 1, W, 11, '#a8703c')
        R(g, '#c88c50', px + 2, py + 2, W - 4, 2)
        R(g, '#8a5a30', px + 1, py + 9, W - 2, 2)
        // a cup and a book on top
        R(g, OUT, px + W / 2 - 6, py + 3, 6, 5)
        R(g, '#f8f0e0', px + W / 2 - 5, py + 4, 4, 3)
        R(g, OUT, px + W / 2 + 2, py + 3, 7, 5)
        R(g, '#c0504a', px + W / 2 + 3, py + 4, 5, 3)
      },
    },
    stool: {
      draw(g, px, py) {
        shadow(g, px + 3, py + 13, 10)
        R(g, OUT, px + 4, py + 9, 2, 6)
        R(g, OUT, px + 10, py + 9, 2, 6)
        blob(g, px + 3, py + 5, 10, 6, '#a8703c')
        R(g, '#c88c50', px + 4, py + 6, 8, 2)
      },
    },
    plant: {
      draw(g, px, py) {
        shadow(g, px + 3, py + 14, 10)
        R(g, OUT, px + 3, py + 9, 10, 7)
        R(g, '#c0603c', px + 4, py + 10, 8, 5)
        R(g, '#d8805a', px + 4, py + 10, 3, 5)
        R(g, OUT, px + 2, py + 8, 12, 2)
        blob(g, px + 2, py + 1, 12, 9, '#3c7a2c')
        R(g, '#5a9e3a', px + 3, py + 2, 4, 3)
        R(g, '#5a9e3a', px + 8, py + 3, 4, 3)
        R(g, '#8ccc5a', px + 4, py + 2, 1, 1)
        R(g, '#8ccc5a', px + 9, py + 3, 1, 1)
        R(g, OUT, px + 7, py - 1, 2, 3)
        R(g, '#5a9e3a', px + 7, py, 1, 2)
      },
    },
    sign: {
      draw(g, px, py) {
        shadow(g, px + 4, py + 14, 8)
        R(g, OUT, px + 6, py + 8, 4, 8)
        R(g, '#8a5a30', px + 7, py + 8, 2, 7)
        blob(g, px + 1, py + 2, 14, 8, '#d8a860')
        R(g, '#f0c888', px + 2, py + 3, 12, 1)
        R(g, '#a87838', px + 3, py + 5, 10, 1)
        R(g, '#a87838', px + 3, py + 7, 8, 1)
      },
    },
    gate: {
      draw(g, px, py, W, H, f) {
        if (f.open) {
          // swung open: the gate board folded back against its post
          logPost(g, px, py, 6)
          logPost(g, px + 10, py, 6)
          R(g, OUT, px + 1, py + 13, 5, 3)
          R(g, '#b88040', px + 2, py + 14, 3, 1)
          return
        }
        R(g, OUT, px + 5, py + 4, 6, 11)
        R(g, '#b88040', px + 6, py + 5, 4, 9)
        R(g, '#d8a050', px + 6, py + 5, 1, 9)
        R(g, '#7a5420', px + 6, py + 9, 4, 1)
        logPost(g, px, py, 6)
        logPost(g, px + 10, py, 6)
        R(g, '#f2c84a', px + 7, py + 10, 2, 2)
      },
    },
    // Daisy's star chart: a framed sheet with a star per milestone, gold once earned.
    starchart: {
      draw(g, px, py, W, H, f) {
        R(g, OUT, px + 3, py + 3, W - 6, H - 8)
        R(g, '#8a5a30', px + 4, py + 4, W - 8, H - 10)
        R(g, '#f8f0dc', px + 6, py + 6, W - 12, H - 14)
        R(g, '#c05050', px + 8, py + 8, W - 16, 2)
        const total = f.total || 2
        const gap = (W - 12) / total
        for (let i = 0; i < total; i++) {
          const sx = Math.round(px + 6 + gap * i + gap / 2 - 4)
          const sy = py + 14
          const c = i < (f.earned || 0) ? '#f2b632' : '#d8ccb4'
          const d = i < (f.earned || 0) ? '#a8700c' : '#b8ac94'
          R(g, d, sx + 3, sy, 2, 9)
          R(g, d, sx, sy + 3, 8, 3)
          R(g, d, sx + 1, sy + 6, 2, 3)
          R(g, d, sx + 5, sy + 6, 2, 3)
          R(g, c, sx + 3, sy + 1, 2, 6)
          R(g, c, sx + 1, sy + 3, 6, 2)
        }
      },
    },
    noticeboard: {
      draw(g, px, py, W, H, f) {
        shadow(g, px + 2, py + 14, 13)
        R(g, OUT, px + 2, py + 9, 3, 7)
        R(g, OUT, px + 11, py + 9, 3, 7)
        R(g, '#8a5a30', px + 3, py + 9, 1, 6)
        R(g, '#8a5a30', px + 12, py + 9, 1, 6)
        blob(g, px, py, 16, 12, '#a8703c')
        R(g, '#c88c50', px + 1, py + 1, 14, 1)
        const notes = Math.min(4, f.notes || 0)
        for (let i = 0; i < notes; i++) {
          const nx = px + 2 + (i % 2) * 6
          const ny = py + 2 + Math.floor(i / 2) * 4
          R(g, i % 2 ? '#fff4d8' : '#f8f8f8', nx, ny, 5, 4)
          R(g, '#e04848', nx + 2, ny, 1, 1)
        }
        if (f.fresh) R(g, '#ffe060', px + 13, py - 2, 2, 2) // a new note to read
      },
    },
    // A market stall. The keeper stands in its top row: `back` (the shelves behind them) is drawn
    // first, then the keeper, then `draw` (the counter and awning in front of them).
    stall: {
      back(g, px, py, W) {
        R(g, OUT, px + 2, py - 6, W - 4, 17)
        R(g, '#6a4428', px + 3, py - 5, W - 6, 15)
        R(g, '#4a2e18', px + 3, py + 1, W - 6, 1)
        for (let x = px + 5; x < px + W - 6; x += 5) {
          const c = ['#e8a040', '#7ab84a', '#c85a8a', '#f4e0b8'][((x - px) / 5) % 4]
          R(g, c, x, py - 2, 3, 3)
        }
      },
      draw(g, px, py, W, H, f) {
        // posts
        R(g, OUT, px + 1, py - 10, 3, H + 9)
        R(g, OUT, px + W - 4, py - 10, 3, H + 9)
        R(g, '#8a5a30', px + 2, py - 9, 1, H + 7)
        R(g, '#8a5a30', px + W - 3, py - 9, 1, H + 7)
        // counter, in front of the keeper
        R(g, 'rgba(20,10,0,0.25)', px + 2, py + H - 1, W - 2, 3)
        R(g, OUT, px, py + 9, W, H - 9)
        R(g, '#a8703c', px + 1, py + 10, W - 2, H - 11)
        R(g, '#c88c50', px + 1, py + 10, W - 2, 3)
        R(g, '#8a5a30', px + 1, py + 13, W - 2, 1)
        for (let x = px + 6; x < px + W - 3; x += 6) R(g, '#8a5a30', x, py + 15, 1, H - 17)
        // goods on the counter: jars and a basket of treats
        for (const [x, c] of [[6, '#e8a040'], [12, '#c85a8a'], [38, '#7ab84a']]) {
          R(g, OUT, px + x - 1, py + 4, 6, 8)
          R(g, c, px + x, py + 5, 4, 6)
          R(g, '#fff4d8', px + x, py + 5, 1, 2)
        }
        R(g, OUT, px + 19, py + 6, 14, 6)
        R(g, '#c89048', px + 20, py + 7, 12, 4)
        for (const x of [21, 26]) { R(g, '#f4e0b8', px + x, py + 6, 4, 2); R(g, '#f4e0b8', px + x - 1, py + 5, 2, 1); R(g, '#f4e0b8', px + x + 3, py + 5, 2, 1) }
        // striped awning overhead, its scalloped edge just over the keeper's head
        const [c1, c2] = f.colors || ['#e04848', '#fff4e8']
        R(g, OUT, px - 2, py - 19, W + 4, 13)
        for (let i = 0; i < W + 2; i += 6) R(g, (i / 6) % 2 ? c2 : c1, px - 1 + i, py - 18, Math.min(6, W + 1 - i), 11)
        R(g, 'rgba(255,255,255,0.35)', px - 1, py - 18, W + 2, 1)
        R(g, 'rgba(0,0,0,0.18)', px - 1, py - 9, W + 2, 2)
        for (let i = 0; i < W; i += 6) {
          R(g, OUT, px + i, py - 7, 6, 3)
          R(g, (i / 6) % 2 ? c2 : c1, px + i + 1, py - 7, 4, 2)
        }
      },
    },
    torii: {
      draw(g, px, py, W, H) {
        const red = '#d83a2a'
        const dark = '#9a2418'
        for (const dx of [5, W - 11]) {
          R(g, 'rgba(20,10,0,0.25)', px + dx - 1, py + H - 2, 8, 3)
          R(g, OUT, px + dx, py + 7, 6, H - 7)
          R(g, red, px + dx + 1, py + 8, 4, H - 9)
          R(g, dark, px + dx + 4, py + 8, 1, H - 9)
          R(g, '#24161c', px + dx, py + H - 4, 6, 3)
        }
        R(g, OUT, px + 2, py + 11, W - 4, 4)
        R(g, red, px + 3, py + 12, W - 6, 2)
        R(g, OUT, px - 2, py + 1, W + 4, 7)
        R(g, '#2a2a30', px - 1, py + 2, W + 2, 2)
        R(g, red, px - 1, py + 4, W + 2, 3)
        R(g, OUT, px - 3, py, 3, 3)
        R(g, OUT, px + W, py, 3, 3)
        R(g, OUT, px + W / 2 - 3, py + 7, 6, 6)
        R(g, '#f0e0b0', px + W / 2 - 2, py + 8, 4, 4)
      },
    },
    lantern: {
      draw(g, px, py) {
        shadow(g, px + 3, py + 14, 10)
        R(g, OUT, px + 3, py + 12, 10, 4)
        R(g, '#a8a498', px + 4, py + 13, 8, 2)
        R(g, OUT, px + 6, py + 7, 4, 6)
        R(g, '#a8a498', px + 7, py + 7, 2, 5)
        R(g, OUT, px + 3, py + 2, 10, 6)
        R(g, '#b8b4a8', px + 4, py + 3, 8, 4)
        R(g, '#ffe080', px + 6, py + 4, 4, 2)
        R(g, OUT, px + 2, py - 1, 12, 3)
        R(g, '#8a8478', px + 3, py, 10, 1)
        R(g, OUT, px + 7, py - 3, 2, 2)
      },
    },
    boat: {
      draw(g, px, py, W, H, f) {
        const c = f.color || '#e04848'
        R(g, 'rgba(10,30,60,0.35)', px + 2, py + 12, W - 4, 3)
        R(g, OUT, px + 2, py + 4, W - 4, 9)
        R(g, OUT, px, py + 4, W, 5)
        R(g, c, px + 1, py + 5, W - 2, 3)
        R(g, '#f8f8f4', px + 3, py + 8, W - 6, 2)
        R(g, shade(c, 0.7), px + 3, py + 10, W - 6, 2)
        R(g, '#8a6038', px + 4, py + 5, W - 8, 1)
        R(g, '#a87848', px + W / 2 - 1, py - 3, 2, 8) // an oar
      },
    },
    // Captain Marina's sailing boat, the Golden Gull, bobbing at the end of the pier
    ship: {
      draw(g, px, py, W, H, f) {
        const t = f.time || 0
        const y0 = py + 15 + Math.round(Math.sin(t * 2) * 1)
        const mx = px + 22
        R(g, 'rgba(10,30,60,0.35)', px + 2, y0 + 11, W - 4, 3)
        // mast and flag
        R(g, OUT, mx - 1, y0 - 44, 3, 45)
        R(g, '#8a5a30', mx, y0 - 43, 1, 43)
        R(g, OUT, mx + 1, y0 - 45, 8, 5)
        R(g, '#e04848', mx + 2, y0 - 44, 6, 3)
        R(g, '#e04848', mx + 8, y0 - 43 + (Math.sin(t * 6) > 0 ? 1 : 0), 1, 2)
        // the mainsail, with a golden gull on it
        for (let r = 0; r < 30; r++) {
          const w = Math.floor(r * 0.6) + 1
          R(g, OUT, mx - w - 1, y0 - 40 + r, 1, 1)
          R(g, '#fbf8ee', mx - w, y0 - 40 + r, w, 1)
        }
        R(g, '#e4dccc', mx - 2, y0 - 30, 1, 20)
        R(g, OUT, mx - 20, y0 - 10, 21, 2)
        R(g, '#e8b830', mx - 10, y0 - 22, 5, 1)
        R(g, '#e8b830', mx - 11, y0 - 23, 1, 1)
        R(g, '#e8b830', mx - 5, y0 - 23, 1, 1)
        // the jib, out to the bow
        for (let r = 0; r < 30; r++) {
          const w = Math.floor(r * 0.65)
          if (w > 0) { R(g, '#f0ece0', mx + 2, y0 - 38 + r, w, 1); R(g, OUT, mx + 2 + w, y0 - 38 + r, 1, 1) }
        }
        // Captain Marina at the helm
        character(g, 'marina', 'left', 0, px + 1, y0 - 14)
        // the hull
        for (let r = 0; r < 11; r++) {
          const l = px + Math.floor(r * 0.4)
          const rt = px + W - Math.floor(r * 1.1) - (r > 6 ? r - 6 : 0)
          const c = r === 0 ? OUT : r < 3 ? '#b06a38' : r === 3 ? '#e8b830' : r < 6 ? '#f4f0e8' : r < 10 ? '#3a5a9a' : OUT
          R(g, OUT, l, y0 + r, rt - l, 1)
          if (c !== OUT) R(g, c, l + 1, y0 + r, rt - l - 2, 1)
        }
        R(g, OUT, px + W - 7, y0 - 4, 7, 5)
        R(g, '#b06a38', px + W - 6, y0 - 3, 5, 3)
        R(g, OUT, px, y0 - 3, 5, 4)
        R(g, '#b06a38', px + 1, y0 - 2, 3, 2)
        for (const x of [px + 14, px + 26]) { R(g, OUT, x, y0 + 4, 4, 2); R(g, '#7ab0e0', x + 1, y0 + 4, 2, 1) }
        R(g, 'rgba(255,255,255,0.55)', px + 1, y0 + 10, W - 4, 1)
      },
    },
    // A red lantern hanging from a dark wooden post
    redlantern: {
      draw(g, px, py) {
        shadow(g, px + 3, py + 14, 10)
        R(g, OUT, px + 4, py + 12, 9, 4)
        R(g, '#8a8a90', px + 5, py + 13, 7, 1)
        R(g, OUT, px + 7, py - 2, 3, 15)
        R(g, '#5a3020', px + 8, py - 1, 1, 13)
        R(g, OUT, px + 7, py - 12, 3, 4)
        blob(g, px + 3, py - 10, 11, 10, '#e03030')
        R(g, '#a81818', px + 6, py - 9, 1, 8)
        R(g, '#a81818', px + 10, py - 9, 1, 8)
        R(g, '#ff8a50', px + 7, py - 7, 3, 3)
        R(g, '#e8b830', px + 5, py - 11, 7, 2)
        R(g, '#e8b830', px + 5, py - 1, 7, 1)
        R(g, '#e8b830', px + 8, py, 1, 3)
      },
    },
    // A Dutch windmill with turning sails
    windmill: {
      draw(g, px, py, W, H, f) {
        const t = f.time || 0
        const cx = px + W / 2
        R(g, 'rgba(20,10,0,0.25)', px + 4, py + H - 2, W - 8, 4)
        for (let r = 0; r < 40; r++) {
          const w = Math.round(9 + r * 0.32)
          R(g, OUT, cx - w - 1, py + 8 + r, w * 2 + 2, 1)
          R(g, r % 6 === 5 ? '#4a3a2e' : '#6a5040', cx - w, py + 8 + r, w * 2, 1)
          R(g, '#8a6a52', cx - w + 2, py + 8 + r, 3, 1)
        }
        R(g, '#f4f0e4', cx - 1, py + 9, 2, 38)
        // the stage around the middle
        R(g, OUT, cx - 22, py + 29, 44, 4)
        R(g, '#a07a52', cx - 21, py + 30, 42, 2)
        for (let x = cx - 20; x < cx + 20; x += 5) R(g, OUT, x, py + 32, 1, 5)
        // windows and door
        R(g, OUT, cx - 4, py + 18, 8, 8)
        R(g, '#f4f4ee', cx - 3, py + 19, 6, 6)
        R(g, '#4a6a8a', cx - 2, py + 20, 4, 4)
        R(g, OUT, cx - 5, py + H - 13, 10, 13)
        R(g, '#2a6a4a', cx - 4, py + H - 12, 8, 12)
        R(g, '#f4f4ee', cx - 4, py + H - 12, 8, 1)
        // the cap
        R(g, OUT, cx - 11, py + 1, 22, 9)
        R(g, '#3a3a42', cx - 10, py + 2, 20, 7)
        R(g, '#5a5a62', cx - 10, py + 2, 20, 1)
        // four sails, turning
        const hx = cx
        const hy = py + 6
        for (let k = 0; k < 4; k++) {
          const a = t * 0.9 + (k * Math.PI) / 2
          const ca = Math.cos(a)
          const sa = Math.sin(a)
          for (let s = 3; s < 30; s++) R(g, OUT, Math.round(hx + ca * s) - 1, Math.round(hy + sa * s) - 1, 2, 2)
          for (let s = 8; s < 30; s += 1) {
            for (let k2 = 1; k2 < 6; k2++) {
              const x = Math.round(hx + ca * s - sa * k2)
              const y = Math.round(hy + sa * s + ca * k2)
              R(g, (s + k2) % 3 ? '#f4f0e4' : '#c8bca8', x, y, 1, 1)
            }
          }
        }
        R(g, OUT, hx - 2, hy - 2, 5, 5)
        R(g, '#e8b830', hx - 1, hy - 1, 3, 3)
      },
    },
    // An outback windpump: a lattice tower with a spinning wheel on top
    windpump: {
      draw(g, px, py, W, H, f) {
        const t = f.time || 0
        shadow(g, px + 2, py + 14, 12)
        for (let r = 0; r < 38; r++) {
          const y = py + 15 - r
          const lx = px + 3 + Math.floor(r * 0.12)
          const rx = px + 12 - Math.floor(r * 0.12)
          R(g, OUT, lx, y, 1, 1)
          R(g, OUT, rx, y, 1, 1)
          if (r % 8 === 0) R(g, '#9a9a98', lx, y, rx - lx, 1)
          if (r % 8 === 4) { R(g, '#9a9a98', lx + 2, y, 1, 1); R(g, '#9a9a98', rx - 2, y, 1, 1); R(g, '#9a9a98', px + 7, y, 2, 1) }
        }
        const hx = px + 8
        const hy = py - 25
        R(g, '#c8c8c0', hx, hy - 1, 9, 2)
        R(g, OUT, hx + 8, hy - 5, 4, 8)
        R(g, '#d84a3a', hx + 9, hy - 4, 2, 6)
        for (let k = 0; k < 10; k++) {
          const a = t * 4 + (k * Math.PI) / 5
          for (let s = 2; s < 8; s++) R(g, s > 5 ? '#e8e8e0' : '#a8a8a0', Math.round(hx + Math.cos(a) * s), Math.round(hy + Math.sin(a) * s), 1, 1)
        }
        R(g, OUT, hx - 1, hy - 1, 3, 3)
      },
    },
    well: {
      draw(g, px, py) {
        shadow(g, px + 1, py + 14, 15)
        R(g, OUT, px + 1, py + 7, 14, 9)
        R(g, '#c8b49a', px + 2, py + 8, 12, 7)
        R(g, '#a8947a', px + 2, py + 12, 12, 1)
        R(g, '#2a3a48', px + 4, py + 8, 8, 2)
        R(g, OUT, px + 2, py - 2, 2, 10)
        R(g, OUT, px + 12, py - 2, 2, 10)
        R(g, OUT, px, py - 4, 16, 3)
        R(g, '#a87848', px + 1, py - 3, 14, 1)
        R(g, '#8a6038', px + 7, py - 1, 2, 4)
        R(g, '#6a7a8a', px + 6, py + 2, 4, 3)
      },
    },
    pots: {
      draw(g, px, py) {
        shadow(g, px + 1, py + 14, 14)
        blob(g, px + 1, py + 4, 9, 11, '#c87a4a')
        R(g, '#e09a6a', px + 2, py + 5, 2, 8)
        R(g, OUT, px + 3, py + 2, 5, 3)
        blob(g, px + 8, py + 8, 7, 7, '#b86a3a')
        R(g, '#d88a5a', px + 9, py + 9, 2, 4)
        R(g, '#f0e0c0', px + 2, py + 9, 7, 1)
      },
    },
    desk: {
      draw(g, px, py, W, H, f) {
        R(g, 'rgba(20,10,0,0.25)', px + 2, py + 13, W - 4, 3)
        R(g, OUT, px + 1, py + 6, W - 2, 10)
        R(g, '#8a5a34', px + 2, py + 7, W - 4, 8)
        R(g, '#a87048', px + 2, py + 7, W - 4, 2)
        // the monitor, glowing with code
        R(g, OUT, px + 7, py - 6, 18, 13)
        R(g, '#1a2238', px + 8, py - 5, 16, 10)
        for (const [lx, ly, lw, c] of [[9, -4, 7, '#7ad0f0'], [11, -2, 9, '#f0c060'], [11, 0, 5, '#a0e080'], [9, 2, 8, '#7ad0f0']]) R(g, c, px + lx, py + ly, lw, 1)
        R(g, OUT, px + 14, py + 7, 4, 2)
        R(g, '#d8d8e0', px + 9, py + 10, 14, 2) // keyboard
        if (f && f.tea) {
          // the golden tea set Pauly is putting back together
          const gx = px + 24
          const gy = py + 2
          R(g, OUT, gx, gy + 2, 8, 7)
          R(g, '#e8b830', gx + 1, gy + 3, 6, 5)
          R(g, '#fff0a0', gx + 2, gy + 3, 2, 2)
          if (f.tea > 1) { R(g, OUT, gx + 7, gy + 3, 3, 2); R(g, '#e8b830', gx + 8, gy + 3, 1, 1) } // spout
          if (f.tea > 2) { R(g, OUT, gx - 2, gy + 3, 2, 4); R(g, '#c89820', gx - 1, gy + 4, 1, 2) } // handle
          if (f.tea > 3) { R(g, OUT, gx + 2, gy, 4, 3); R(g, '#e8b830', gx + 3, gy + 1, 2, 1) } // lid
          if (f.tea > 4) { R(g, OUT, gx - 3, gy + 9, 14, 2); R(g, '#e8b830', gx - 2, gy + 9, 12, 1) } // tray
        } else {
          R(g, '#f8f8f8', px + 26, py + 8, 3, 4) // a mug
          R(g, OUT, px + 29, py + 9, 1, 2)
        }
      },
    },
    house: {
      draw(g, px, py, W, H, f) {
        if (f.style && HOUSE_STYLES[f.style]) return HOUSE_STYLES[f.style](g, px, py, W, H, f)
        const roof = f.roof || '#c0504a'
        const tiles = W / T
        R(g, 'rgba(20,10,0,0.22)', px + 2, py + H, W, 3)
        // walls with a timber frame and a stone base
        R(g, OUT, px, py + 27, W, H - 27)
        R(g, '#f0e2c4', px + 1, py + 28, W - 2, H - 29)
        R(g, '#d4c29c', px + 1, py + 28, W - 2, 2)
        R(g, '#7a4a28', px + 1, py + 28, 3, H - 29)
        R(g, '#7a4a28', px + W - 4, py + 28, 3, H - 29)
        R(g, '#7a4a28', px + 1, py + 45, W - 2, 2)
        R(g, '#a8a090', px + 1, py + H - 7, W - 2, 6)
        R(g, '#c8c0b0', px + 1, py + H - 7, W - 2, 1)
        R(g, '#7c7468', px + 1, py + H - 4, W - 2, 1)
        for (let sx = px + 4; sx < px + W - 2; sx += 6) R(g, '#7c7468', sx, py + H - 7, 1, 3)
        // tiled roof
        R(g, OUT, px - 3, py + 1, W + 6, 29)
        for (let row = 0; row < 5; row++) {
          const ry = py + 2 + row * 5
          R(g, roof, px - 2, ry, W + 4, 5)
          R(g, shade(roof, 1.22), px - 2, ry, W + 4, 1)
          R(g, shade(roof, 0.68), px - 2, ry + 4, W + 4, 1)
          for (let tx = px - 2 + (row % 2) * 3; tx < px + W + 2; tx += 6) R(g, shade(roof, 0.8), tx, ry + 1, 1, 3)
        }
        R(g, shade(roof, 1.45), px - 2, py + 2, W + 4, 1)
        // chimney
        R(g, OUT, px + W - 20, py - 6, 8, 9)
        R(g, '#a89888', px + W - 19, py - 5, 6, 7)
        R(g, '#c8b8a8', px + W - 19, py - 5, 6, 1)
        // windows with shutters and flower boxes
        for (const dx of [1, tiles - 2]) {
          if (dx === f.door) continue
          const wx = px + dx * T
          R(g, OUT, wx + 3, py + 31, 10, 11)
          R(g, '#a8dcf4', wx + 4, py + 32, 8, 9)
          R(g, '#d8f2ff', wx + 4, py + 32, 8, 2)
          R(g, '#7a4a28', wx + 7, py + 32, 2, 9)
          R(g, '#4a8a5a', wx + 1, py + 31, 2, 11)
          R(g, '#4a8a5a', wx + 13, py + 31, 2, 11)
          R(g, OUT, wx + 2, py + 42, 12, 3)
          R(g, '#8a5a30', wx + 3, py + 42, 10, 2)
          for (const fx of [4, 7, 10]) R(g, '#e85060', wx + fx, py + 41, 2, 1)
        }
        // front door
        const dxp = px + (f.door ?? 2) * T
        R(g, OUT, dxp + 2, py + H - 25, 12, 25)
        R(g, '#8a5530', dxp + 3, py + H - 24, 10, 24)
        R(g, '#a86a3c', dxp + 3, py + H - 24, 10, 1)
        R(g, '#6a3c20', dxp + 6, py + H - 23, 1, 22)
        R(g, '#6a3c20', dxp + 9, py + H - 23, 1, 22)
        R(g, '#f0c840', dxp + 11, py + H - 13, 1, 2)
      },
    },
  }

  // House styles from around the world. The cottage is the default (in FURNITURE.house).
  const HOUSE_STYLES = {
    // timber and paper walls, a two-tier tiled roof with upturned eaves, a sliding door with a curtain
    pagoda(g, px, py, W, H, f) {
      const roof = f.roof || '#4a5468'
      const dx = px + (f.door ?? 2) * T
      R(g, 'rgba(20,10,0,0.22)', px + 2, py + H, W, 3)
      R(g, OUT, px + 2, py + 26, W - 4, H - 26)
      R(g, '#f4efe4', px + 3, py + 27, W - 6, H - 28)
      for (let x = px + 6; x < px + W - 3; x += 8) R(g, '#c8b89a', x, py + 29, 1, H - 33)
      for (let y = py + 34; y < py + H - 4; y += 7) R(g, '#c8b89a', px + 3, y, W - 6, 1)
      R(g, '#5a3420', px + 3, py + 27, 3, H - 28)
      R(g, '#5a3420', px + W - 6, py + 27, 3, H - 28)
      R(g, '#5a3420', px + 3, py + 27, W - 6, 2)
      R(g, '#8a8478', px + 1, py + H - 4, W - 2, 4)
      R(g, '#a8a498', px + 1, py + H - 4, W - 2, 1)
      // upper roof
      R(g, OUT, px + 8, py - 3, W - 16, 15)
      R(g, roof, px + 9, py - 2, W - 18, 13)
      for (let x = px + 11; x < px + W - 9; x += 4) R(g, shade(roof, 0.75), x, py, 1, 10)
      R(g, shade(roof, 1.35), px + 9, py - 2, W - 18, 2)
      // lower roof with upturned tips
      R(g, OUT, px - 5, py + 10, W + 10, 17)
      R(g, roof, px - 4, py + 11, W + 8, 15)
      for (let x = px - 2; x < px + W + 4; x += 4) R(g, shade(roof, 0.75), x, py + 13, 1, 11)
      R(g, shade(roof, 1.35), px - 4, py + 11, W + 8, 2)
      R(g, shade(roof, 0.6), px - 4, py + 24, W + 8, 2)
      R(g, OUT, px - 9, py + 7, 6, 5)
      R(g, roof, px - 8, py + 8, 4, 3)
      R(g, OUT, px + W + 3, py + 7, 6, 5)
      R(g, roof, px + W + 4, py + 8, 4, 3)
      // sliding door with a little curtain
      R(g, OUT, dx + 1, py + H - 24, 14, 24)
      R(g, '#e8dcc4', dx + 2, py + H - 23, 12, 23)
      R(g, '#a89070', dx + 8, py + H - 23, 1, 23)
      for (let y = py + H - 16; y < py + H; y += 6) R(g, '#a89070', dx + 2, y, 12, 1)
      R(g, '#3a5a9a', dx + 2, py + H - 23, 12, 7)
      R(g, '#f8f8f8', dx + 7, py + H - 21, 2, 2)
    },

    // whitewashed walls, a blue dome (or the `roof` colour), blue shutters and an arched door
    white(g, px, py, W, H, f) {
      const accent = f.roof || '#3a78c8'
      const dx = px + (f.door ?? 2) * T
      const tiles = W / T
      R(g, 'rgba(20,10,0,0.18)', px + 2, py + H, W, 3)
      R(g, OUT, px + 1, py + 14, W - 2, H - 14)
      R(g, '#f8f8f2', px + 2, py + 15, W - 4, H - 16)
      R(g, '#ffffff', px + 2, py + 15, W - 4, 2)
      R(g, '#e4e2d8', px + 2, py + H - 7, W - 4, 6)
      R(g, OUT, px, py + 12, W, 4)
      R(g, '#f0eee4', px + 1, py + 13, W - 2, 2)
      const cx = px + W / 2
      for (let r = 0; r < 12; r++) {
        const w = Math.round(18 * Math.sqrt(1 - ((11 - r) / 12) ** 2))
        R(g, OUT, cx - w - 1, py + r, w * 2 + 2, 1)
        R(g, accent, cx - w, py + r, w * 2, 1)
      }
      R(g, shade(accent, 1.35), cx - 8, py + 4, 5, 3)
      R(g, OUT, cx - 1, py - 5, 2, 6)
      R(g, OUT, cx - 3, py - 3, 6, 1)
      for (const d of [1, tiles - 2]) {
        if (d === f.door) continue
        const wx = px + d * T
        R(g, OUT, wx + 4, py + 26, 8, 10)
        R(g, '#2a3a58', wx + 5, py + 27, 6, 8)
        R(g, accent, wx + 1, py + 26, 3, 10)
        R(g, accent, wx + 12, py + 26, 3, 10)
        R(g, '#c86a3a', wx + 5, py + 38, 6, 3)
        R(g, '#e84848', wx + 5, py + 36, 2, 2)
        R(g, '#f0a0c0', wx + 8, py + 36, 2, 2)
      }
      R(g, OUT, dx + 2, py + H - 22, 12, 22)
      R(g, OUT, dx + 4, py + H - 24, 8, 2)
      R(g, accent, dx + 3, py + H - 21, 10, 21)
      R(g, accent, dx + 5, py + H - 23, 6, 2)
      R(g, shade(accent, 0.7), dx + 8, py + H - 20, 1, 19)
      R(g, '#f0c840', dx + 10, py + H - 11, 1, 2)
    },

    // warm adobe walls, roof beams poking out, small deep windows and an arched doorway
    adobe(g, px, py, W, H, f) {
      const accent = f.roof || '#c87a4a'
      const dx = px + (f.door ?? 2) * T
      const tiles = W / T
      R(g, 'rgba(20,10,0,0.22)', px + 2, py + H, W, 3)
      R(g, OUT, px + 1, py + 10, W - 2, H - 10)
      R(g, OUT, px + 3, py + 9, W - 6, 1)
      R(g, '#d8a878', px + 2, py + 10, W - 4, H - 11)
      R(g, '#ecc494', px + 2, py + 10, W - 4, 3)
      R(g, '#b88858', px + 2, py + H - 6, W - 4, 5)
      for (let i = 0; i < 6; i++) {
        const h = hash(px, py, i)
        R(g, '#c8986a', px + 4 + (h % (W - 8)), py + 18 + ((h >>> 5) % (H - 28)), 2, 1)
      }
      for (let x = px + 6; x < px + W - 6; x += 10) {
        R(g, OUT, x, py + 14, 4, 3)
        R(g, '#7a5430', x + 1, py + 15, 2, 1)
      }
      for (const d of [1, tiles - 2]) {
        if (d === f.door) continue
        const wx = px + d * T
        R(g, OUT, wx + 4, py + 26, 8, 8)
        R(g, '#4a3020', wx + 5, py + 27, 6, 6)
        R(g, accent, wx + 3, py + 34, 10, 2)
      }
      R(g, OUT, dx + 2, py + H - 24, 12, 24)
      R(g, OUT, dx + 4, py + H - 26, 8, 2)
      R(g, accent, dx + 3, py + H - 23, 10, 23)
      R(g, accent, dx + 5, py + H - 25, 6, 2)
      R(g, shade(accent, 0.7), dx + 3, py + H - 23, 10, 2)
      R(g, '#f0c840', dx + 10, py + H - 12, 1, 2)
    },

    // Chinese: cream walls between red pillars, a curved tiled roof with upturned eaves and a
    // gold ridge, round moon windows, a red door with gold studs and red banners beside it
    chinese(g, px, py, W, H, f) {
      const roof = f.roof || '#2e7a5a'
      const dx = px + (f.door ?? 2) * T
      const tiles = W / T
      R(g, 'rgba(20,10,0,0.22)', px + 2, py + H, W, 3)
      R(g, OUT, px + 2, py + 24, W - 4, H - 24)
      R(g, '#f2ead8', px + 3, py + 25, W - 6, H - 26)
      for (const x of [px + 3, px + W - 7, dx - 2, dx + 14]) { R(g, '#c8302a', x, py + 26, 4, H - 31); R(g, '#e85040', x, py + 26, 1, H - 31) }
      R(g, '#8a8a90', px + 1, py + H - 5, W - 2, 5)
      R(g, '#a8a8b0', px + 1, py + H - 5, W - 2, 1)
      // the roof: dark tiles in ridges, upturned at both ends
      R(g, OUT, px - 5, py + 2, W + 10, 24)
      R(g, roof, px - 4, py + 3, W + 8, 22)
      for (let x = px - 2; x < px + W + 4; x += 4) R(g, shade(roof, 0.72), x, py + 5, 1, 18)
      R(g, shade(roof, 1.3), px - 4, py + 3, W + 8, 2)
      R(g, shade(roof, 0.55), px - 4, py + 23, W + 8, 2)
      R(g, OUT, px - 10, py + 16, 7, 6)
      R(g, roof, px - 9, py + 17, 5, 4)
      R(g, OUT, px - 12, py + 12, 4, 6)
      R(g, OUT, px + W + 3, py + 16, 7, 6)
      R(g, roof, px + W + 4, py + 17, 5, 4)
      R(g, OUT, px + W + 8, py + 12, 4, 6)
      // the ridge along the top, with gold curls at the ends
      R(g, OUT, px + 2, py - 2, W - 4, 6)
      R(g, shade(roof, 0.8), px + 3, py - 1, W - 6, 4)
      R(g, '#e8b830', px + 3, py - 1, W - 6, 1)
      for (const x of [px + 1, px + W - 6]) { R(g, OUT, x, py - 6, 5, 5); R(g, '#e8b830', x + 1, py - 5, 3, 3) }
      R(g, '#c8302a', px + 2, py + 25, W - 4, 2) // a red beam under the eaves
      // round moon windows with a lattice
      for (const d of [1, tiles - 2]) {
        if (d === f.door) continue
        const cx = px + d * T + 8
        const cy = py + 38
        disc(g, cx - 6, cy - 6, 12, 12, '#4a3428')
        R(g, '#d8a860', cx - 5, cy, 10, 1)
        R(g, '#d8a860', cx, cy - 5, 1, 10)
        R(g, '#d8a860', cx - 3, cy - 3, 6, 6)
        R(g, '#4a3428', cx - 2, cy - 2, 4, 4)
      }
      // red door with gold studs, red banners each side and a lantern
      R(g, OUT, dx + 1, py + H - 26, 14, 26)
      R(g, '#c8302a', dx + 2, py + H - 25, 12, 25)
      R(g, '#9a2018', dx + 8, py + H - 25, 1, 25)
      for (let sy = py + H - 22; sy < py + H - 3; sy += 5) { R(g, '#e8b830', dx + 4, sy, 1, 1); R(g, '#e8b830', dx + 11, sy, 1, 1) }
      for (const bx of [dx - 6, dx + 17]) {
        R(g, OUT, bx, py + 29, 5, 20)
        R(g, '#e03838', bx + 1, py + 30, 3, 18)
        for (let sy = py + 32; sy < py + 46; sy += 4) R(g, '#f0c840', bx + 2, sy, 1, 2)
      }
      R(g, OUT, dx + 5, py + 27, 6, 7)
      R(g, '#e03030', dx + 6, py + 28, 4, 5)
      R(g, '#f0c840', dx + 7, py + 33, 2, 2)
    },

    // Dutch: a brick house with a stepped gable, white window frames, green shutters and a green door
    dutch(g, px, py, W, H, f) {
      const roof = f.roof || '#a83a2a'
      const dx = px + (f.door ?? 2) * T
      const tiles = W / T
      const cx = px + W / 2
      R(g, 'rgba(20,10,0,0.22)', px + 2, py + H, W, 3)
      // the roof behind the gable
      R(g, OUT, px, py + 8, W, 13)
      R(g, roof, px + 1, py + 9, W - 2, 11)
      for (let y = py + 11; y < py + 20; y += 3) R(g, shade(roof, 0.75), px + 1, y, W - 2, 1)
      // brick front
      R(g, OUT, px + 2, py + 18, W - 4, H - 18)
      R(g, '#a8503a', px + 3, py + 19, W - 6, H - 21)
      for (let y = py + 21, row = 0; y < py + H - 4; y += 3, row++) {
        R(g, '#8a3a2a', px + 3, y, W - 6, 1)
        for (let x = px + 5 + (row % 2) * 3; x < px + W - 4; x += 6) R(g, '#8a3a2a', x, y + 1, 1, 2)
      }
      // the stepped gable, with white edging and an attic window
      for (let k = 0; k < 4; k++) {
        const w = W - 20 - k * 14
        if (w < 10) break
        const x = cx - w / 2
        const y = py + 14 - k * 5
        R(g, OUT, x - 1, y - 1, w + 2, 6)
        R(g, '#a8503a', x, y, w, 5)
        R(g, '#f0ece0', x, y, w, 1)
      }
      R(g, OUT, cx - 4, py + 6, 8, 8)
      R(g, '#f4f4ee', cx - 3, py + 7, 6, 6)
      R(g, '#4a6a8a', cx - 2, py + 8, 4, 4)
      // white-framed windows with green shutters
      for (const d of [1, tiles - 2]) {
        if (d === f.door) continue
        const wx = px + d * T
        R(g, OUT, wx + 2, py + 27, 12, 17)
        R(g, '#f4f4ee', wx + 3, py + 28, 10, 15)
        R(g, '#4a6a8a', wx + 4, py + 29, 8, 6)
        R(g, '#4a6a8a', wx + 4, py + 36, 8, 6)
        R(g, '#a8d0e8', wx + 4, py + 29, 3, 1)
        for (const sx of [wx, wx + 14]) { R(g, OUT, sx - 1, py + 27, 3, 17); R(g, '#2a6a4a', sx, py + 28, 1, 15) }
        R(g, '#e83a3a', wx + 4, py + 43, 2, 1)
        R(g, '#f8d838', wx + 7, py + 43, 2, 1)
        R(g, '#e83a3a', wx + 10, py + 43, 2, 1)
      }
      // a green door in a white frame, with a fanlight
      R(g, OUT, dx + 2, py + H - 27, 12, 27)
      R(g, '#f4f4ee', dx + 3, py + H - 26, 10, 26)
      R(g, '#2a6a4a', dx + 4, py + H - 21, 8, 21)
      R(g, '#3a8a5a', dx + 4, py + H - 21, 8, 1)
      R(g, '#a8d0e8', dx + 5, py + H - 25, 6, 3)
      R(g, '#f0c840', dx + 10, py + H - 11, 1, 2)
      R(g, '#5a5a60', px + 2, py + H - 3, W - 4, 3)
    },

    // Queenslander: a timber house up on stilts, with a veranda, white railings, lattice
    // underneath, a corrugated iron roof and stairs down to the ground
    queenslander(g, px, py, W, H, f) {
      const roof = f.roof || '#9aa4a8'
      const dx = px + (f.door ?? 2) * T
      const tiles = W / T
      R(g, 'rgba(20,10,0,0.22)', px + 2, py + H, W, 3)
      // lattice and stilts under the house
      R(g, OUT, px + 3, py + H - 15, W - 6, 15)
      R(g, '#4a3428', px + 4, py + H - 14, W - 8, 14)
      for (let i = 0; i < W - 8; i += 4) for (let j = 0; j < 13; j += 4) { R(g, '#e8e0d0', px + 4 + i, py + H - 14 + j, 2, 1); R(g, '#e8e0d0', px + 6 + i, py + H - 12 + j, 2, 1) }
      for (let x = px + 4; x < px + W - 4; x += 18) R(g, '#f0ece4', x, py + H - 14, 2, 14)
      // weatherboard walls
      R(g, OUT, px + 2, py + 21, W - 4, H - 35)
      R(g, '#f2e8c8', px + 3, py + 22, W - 6, H - 37)
      for (let y = py + 24; y < py + H - 15; y += 3) R(g, '#d8cca8', px + 3, y, W - 6, 1)
      // the veranda: floor, white posts and railing
      R(g, '#8a6a4a', px + 2, py + H - 16, W - 4, 2)
      R(g, '#f8f8f4', px + 3, py + H - 23, W - 6, 1)
      for (let x = px + 4; x < px + W - 4; x += 3) R(g, '#f8f8f4', x, py + H - 22, 1, 6)
      for (let x = px + 3; x < px + W - 3; x += 19) R(g, '#f8f8f4', x, py + 24, 2, H - 40)
      // windows with little awnings
      for (const d of [1, tiles - 2]) {
        if (d === f.door) continue
        const wx = px + d * T
        R(g, OUT, wx + 3, py + 27, 10, 10)
        R(g, '#a8d0e8', wx + 4, py + 28, 8, 8)
        R(g, '#d8f2ff', wx + 4, py + 28, 8, 2)
        R(g, '#7a5a3a', wx + 7, py + 28, 2, 8)
        R(g, OUT, wx + 2, py + 25, 12, 3)
        R(g, '#3a7a6a', wx + 3, py + 25, 10, 2)
      }
      // corrugated iron roof
      R(g, OUT, px - 4, py + 2, W + 8, 22)
      R(g, roof, px - 3, py + 3, W + 6, 20)
      for (let x = px - 2; x < px + W + 3; x += 3) R(g, shade(roof, 0.78), x, py + 4, 1, 18)
      R(g, shade(roof, 1.28), px - 3, py + 3, W + 6, 1)
      R(g, shade(roof, 0.62), px - 3, py + 21, W + 6, 2)
      R(g, OUT, px + 10, py - 1, W - 20, 4)
      R(g, shade(roof, 1.1), px + 11, py, W - 22, 2)
      // the door up on the veranda, and wooden stairs down to the ground
      R(g, OUT, dx + 3, py + 25, 10, H - 41)
      R(g, '#3a7a6a', dx + 4, py + 26, 8, H - 42)
      R(g, '#a8d0e8', dx + 5, py + 27, 6, 4)
      R(g, '#f0c840', dx + 10, py + 36, 1, 2)
      R(g, OUT, dx + 2, py + H - 15, 12, 15)
      R(g, '#b08458', dx + 3, py + H - 14, 10, 14)
      for (let y = py + H - 12; y < py + H; y += 3) R(g, '#7a5434', dx + 3, y, 10, 1)
    },

    // Rondavel: a round house with painted earth walls and a tall cone of thatch
    rondavel(g, px, py, W, H, f) {
      const thatch = f.roof || '#c8a050'
      const dx = px + (f.door ?? 2) * T
      const tiles = W / T
      const cx = px + W / 2
      R(g, 'rgba(20,10,0,0.22)', px + 6, py + H, W - 12, 3)
      // walls, shaded at the sides to look round
      blob(g, px + 5, py + 26, W - 10, H - 26, '#c8885a')
      R(g, '#a86a40', px + 6, py + 27, 7, H - 28)
      R(g, '#a86a40', px + W - 13, py + 27, 7, H - 28)
      R(g, '#dca070', px + 20, py + 27, 10, H - 28)
      // a painted band of triangles
      R(g, '#f0e0c0', px + 6, py + 39, W - 12, 1)
      R(g, '#f0e0c0', px + 6, py + 45, W - 12, 1)
      for (let x = px + 7; x < px + W - 11; x += 6) {
        R(g, '#7a3a20', x, py + 41, 5, 1)
        R(g, '#7a3a20', x + 1, py + 42, 3, 1)
        R(g, '#7a3a20', x + 2, py + 43, 1, 1)
      }
      // the thatched cone
      for (let r = 0; r < 38; r++) {
        const w = Math.round((r / 38) * (W / 2 + 5)) + 2
        const y = py - 8 + r
        R(g, OUT, cx - w - 1, y, w * 2 + 2, 1)
        R(g, r % 4 === 0 ? shade(thatch, 0.8) : thatch, cx - w, y, w * 2, 1)
      }
      for (let k = -4; k <= 4; k++) R(g, shade(thatch, 0.7), cx + k * 5, py + 6 + Math.abs(k), 1, 22 - Math.abs(k) * 2)
      R(g, shade(thatch, 1.25), cx - 8, py + 4, 4, 1)
      for (let x = cx - W / 2 - 6; x < cx + W / 2 + 6; x += 3) R(g, OUT, x, py + 30, 2, 2 + (x % 2))
      R(g, OUT, cx - 2, py - 13, 4, 6)
      R(g, '#8a6a30', cx - 1, py - 12, 2, 5)
      // small round windows and a wooden door
      for (const d of [1, tiles - 2]) {
        if (d === f.door) continue
        const wx = px + d * T
        R(g, OUT, wx + 5, py + 47, 7, 7)
        R(g, '#3a2418', wx + 6, py + 48, 5, 5)
      }
      R(g, OUT, dx + 3, py + H - 22, 10, 22)
      R(g, OUT, dx + 5, py + H - 24, 6, 2)
      R(g, '#6a4428', dx + 4, py + H - 21, 8, 21)
      R(g, '#6a4428', dx + 6, py + H - 23, 4, 2)
      R(g, '#4a2e18', dx + 7, py + H - 21, 1, 21)
      R(g, '#f0c840', dx + 10, py + H - 11, 1, 2)
    },
  }

  function furniture(g, f, px, py) {
    const kind = FURNITURE[f.kind]
    if (kind) kind.draw(g, px, py, (f.w || 1) * T, (f.h || 1) * T, f)
    else R(g, '#ff00ff', px, py, (f.w || 1) * T, (f.h || 1) * T)
  }

  // The part of a piece of furniture that sits behind whoever stands in it (a stall's shelves).
  function furnitureBack(g, f, px, py) {
    const kind = FURNITURE[f.kind]
    if (kind && kind.back) kind.back(g, px, py, (f.w || 1) * T, (f.h || 1) * T, f)
  }

  // Interior rooms get a dark wooden frame around their edges.
  function roomFrame(g, W, H) {
    R(g, '#3a2414', -4, -4, W + 8, 4)
    R(g, '#3a2414', -4, H, W + 8, 4)
    R(g, '#3a2414', -4, 0, 4, H)
    R(g, '#3a2414', W, 0, 4, H)
    R(g, '#6a4428', -1, 0, 1, H)
    R(g, '#6a4428', W, 0, 1, H)
  }

  // ---------- characters ----------
  // 16 x 24 pixel grids, one letter per pixel:
  // K outline, H/h/i hair (base, shade, shine), R ribbon, S/s skin, E eyes, W eye shine,
  // P blush, A/collar, D/d/l clothes (base, shade, light), B shoes.
  const TOP = [
    '......KKKK......',
    '....KKHHiiKRK...',
    '...KHHHiiHRRK...',
    '..KHHHHiiHHHHK..',
    '..KHHHHHHHHHhK..',
    '..KHhHHHHHHhhK..',
  ]
  const HEAD = {
    down: [
      '..KhSSSHHSSShK..',
      '..KhSSSSSSSShK..',
      '..KhSWESSWESsK..',
      '..KhSEESSEESsK..',
      '..KHsPSSSSPssK..',
      '..KHKsSSSSsKHK..',
      '..KHHKAAAAKHHK..',
      '..KHKDAAAADKHK..',
    ],
    up: [
      '..KHHHHHHHHHhK..',
      '..KHhHHHHHHhhK..',
      '..KHhHHiiHHhhK..',
      '..KHhHHHHHHhhK..',
      '..KHhhHHHHhhHK..',
      '..KHHhhhhhhHHK..',
      '..KHHHHHHHHHHK..',
      '..KhHHHHHHHHhK..',
    ],
    left: [
      '..KhSSSHHHHHhK..',
      '..KSSSSSHHHHhK..',
      '..KSWESSSHHhhK..',
      '..KSEESSSHHhhK..',
      '..KPSSSSsHHhhK..',
      '...KSSSsKHHhK...',
      '....KKAAKHHhK...',
      '...KlDAADKhHK...',
    ],
  }
  const BODY = {
    down: ['..KlDDDAADDDlK..', '..KlDDDDDDDDlK..'],
    up: ['..KlhHHHHHHhlK..', '..KlDhhhhhhDlK..'],
    left: ['..KlDDDAADDDlK..', '..KlDDDDDDDDlK..'],
  }
  const LOWER = {
    dress: ['..KsdDDDDDDdsK..', '...KdDDDDDDdK...', '...KdDlDDlDdK...', '..KddDDDDDDddK..', '..KKKKKKKKKKKK..'],
    shorts: ['..KsdDDDDDDdsK..', '...KdDDDDDDdK...', '...KdDDDDDDdK...', '...KdddKKdddK...', '...KKKK..KKKK...'],
  }
  // Short hair (`hair: 'short'` in LOOKS): hair on top only, ears showing, no hair down the back.
  const SHORT = {
    top: ['................', '.....KKKKKK.....', '....KHHHiiHK....', '...KHHHHiiHHK...', '..KHHHHHHHHHhK..', '..KHhHHHHHHhhK..'],
    head: {
      down: [
        '..KHSSSHHSSSHK..',
        '..KSSSSSSSSSSK..',
        '..KSSWESSWESSK..',
        '..KSSEESSEESSK..',
        '..KSSSSSSSSSSK..',
        '...KSSSSSSSSK...',
        '....KKAAAAKK....',
        '...KlDAAAADlK...',
      ],
      up: [
        '..KHHHHHHHHHhK..',
        '..KHhHHHHHHhhK..',
        '..KHhhHHHHhhHK..',
        '..KSHhhhhhhHSK..',
        '..KSSSSSSSSSSK..',
        '...KSSSSSSSSK...',
        '....KKDDDDKK....',
        '...KlDDDDDDlK...',
      ],
      left: [
        '..KHSSSSHHHHhK..',
        '..KSSSSSSHHHhK..',
        '..KSWESSSSHhhK..',
        '..KSEESSSSsHhK..',
        '..KSSSSSSSSShK..',
        '...KSSSSSSSSK...',
        '....KKAAKKK.....',
        '...KlDAADDlK....',
      ],
    },
    body: ['..KlDDDDDDDDlK..', '..KlDDDDDDDDlK..'],
  }

  const STAND = ['.....KSKKSK.....', '....KBBKKBBK....', '....KKKKKKKK....']
  const STEP = ['.....KSKKSK.....', '....KBBKKBK.....', '....KKKK.KK.....']
  const mirror = (rows) => rows.map((r) => [...r].reverse().join(''))
  const FEET = [STAND, STEP, mirror(STEP)]

  const LOOKS = {
    daisy: { H: '#2c2838', h: '#17141f', i: '#5c5880', R: '#f05a8c', D: '#f07aa8', d: '#c04878', l: '#ffb0cc' },
    milo: { H: '#f0c050', h: '#c09030', i: '#fff0a0', R: '#f0c050', D: '#4a78d0', d: '#2c5098', l: '#7aa0f0', lower: 'shorts', hair: 'short' },
    rosa: { H: '#8a4a28', h: '#5e3018', i: '#b87048', R: '#f0d040', D: '#9a6ad8', d: '#6a44a8', l: '#c8a0f0' },
    wren: { H: '#d0582c', h: '#983818', i: '#f08850', R: '#58a848', D: '#f0b030', d: '#c08018', l: '#ffd870' },
    ned: { H: '#b8b8c0', h: '#888890', i: '#e8e8f0', R: '#b8b8c0', D: '#5a6a8a', d: '#3a4a68', l: '#8a9ab8', lower: 'shorts', hair: 'short' },
    mabel: { H: '#e8c060', h: '#b89038', i: '#fff0b0', R: '#e04848', D: '#e05858', d: '#a83838', l: '#f89090' },
    tom: { H: '#3a2a20', h: '#22160e', i: '#6a5040', R: '#3a2a20', D: '#e8a030', d: '#b07818', l: '#f8d070', lower: 'shorts', hair: 'short' },
    ivy: { H: '#c86a30', h: '#904418', i: '#f09858', R: '#f8f0f0', D: '#6ac0c8', d: '#3a8a98', l: '#a8e8f0' },
    bert: { H: '#7a5a3a', h: '#523a24', i: '#a8845a', R: '#7a5a3a', D: '#8a6a4a', d: '#5e462e', l: '#b8987a', lower: 'shorts', hair: 'short' },
    // Daisy's husband
    pauly: { H: '#6a4428', h: '#482c18', i: '#9a6a44', R: '#6a4428', D: '#2a9a9a', d: '#1a6e70', l: '#5ac8c8', lower: 'shorts', hair: 'short' },
    // pupils inside the village houses
    oona: { H: '#e8a040', h: '#b07818', i: '#ffd890', R: '#58a848', D: '#58a848', d: '#3a7a30', l: '#90d878' },
    bram: { H: '#4a3020', h: '#2a1a10', i: '#7a5838', R: '#4a3020', D: '#8a5a30', d: '#5e3c1c', l: '#b8865a', lower: 'shorts', hair: 'short' },
    sora: { H: '#2a2030', h: '#16101c', i: '#5a5070', R: '#3a9ad8', D: '#3a9ad8', d: '#2470a8', l: '#8ad0f8' },
    kaito: { H: '#1e1a24', h: '#0e0a14', i: '#4a4460', R: '#1e1a24', D: '#e05858', d: '#a83838', l: '#f89090', lower: 'shorts', hair: 'short' },
    giulia: { H: '#5a3418', h: '#3a1e0a', i: '#8a5a30', R: '#f0c828', D: '#f0c828', d: '#c09818', l: '#fff0a0', S: '#f0c49a', s: '#d4a070' },
    nico: { H: '#2a1a10', h: '#160c04', i: '#5a3a20', R: '#2a1a10', D: '#3a78c8', d: '#2458a0', l: '#7ab0f0', lower: 'shorts', hair: 'short', S: '#e8b888', s: '#c89060' },
    omar: { H: '#1a1210', h: '#0a0604', i: '#4a3428', R: '#1a1210', D: '#e0a030', d: '#b07818', l: '#f8d070', lower: 'shorts', hair: 'short', S: '#a86a40', s: '#8a5230' },
    yasmin: { H: '#2a1810', h: '#140a04', i: '#5a3a28', R: '#d870d8', D: '#d870d8', d: '#a848a8', l: '#f0a8f0', S: '#c88a5a', s: '#a86a40' },
    // Sakurazaka
    hana: { H: '#1e1a24', h: '#0e0a14', i: '#4a4460', R: '#f8a8c8', D: '#e04868', d: '#a82848', l: '#f890a8' },
    kenji: { H: '#1e1a24', h: '#0e0a14', i: '#4a4460', R: '#1e1a24', D: '#3a5a9a', d: '#243c70', l: '#6a8ac8', lower: 'shorts', hair: 'short' },
    yuki: { H: '#2a2030', h: '#16101c', i: '#5a5070', R: '#f8f8f8', D: '#f0a0c0', d: '#c06888', l: '#ffd0e0' },
    mori: { H: '#8a8890', h: '#5a5860', i: '#c8c8d0', R: '#8a8890', D: '#4a6a4a', d: '#2e4a30', l: '#7a9a7a', lower: 'shorts', hair: 'short' },
    tanaka: { H: '#9a98a0', h: '#6a6870', i: '#d8d8e0', R: '#e04848', D: '#6a4a8a', d: '#4a2e68', l: '#9a7ab8' },
    // Costa Azul
    marco: { H: '#5a3418', h: '#3a1e0a', i: '#8a5a30', R: '#5a3418', D: '#f8f8f4', d: '#3a78c8', l: '#ffffff', lower: 'shorts', S: '#f0c49a', s: '#d4a070' },
    gino: { H: '#e8e8e8', h: '#b8b8b8', i: '#ffffff', R: '#e8e8e8', D: '#3a5a8a', d: '#243e68', l: '#6a8ab8', lower: 'shorts', S: '#f0c49a', s: '#d4a070', hair: 'short' },
    luca: { H: '#2a1a10', h: '#160c04', i: '#5a3a20', R: '#2a1a10', D: '#e8a030', d: '#b07818', l: '#f8d070', lower: 'shorts', S: '#e8b888', s: '#c89060', hair: 'short' },
    sofia: { H: '#3a2010', h: '#200e04', i: '#6a4020', R: '#f0d040', D: '#e85a5a', d: '#b03838', l: '#f89090', S: '#e8b888', s: '#c89060' },
    bea: { H: '#e8c060', h: '#b89038', i: '#fff0b0', R: '#3a78c8', D: '#4ab0c8', d: '#2a8098', l: '#8ad8e8' },
    marta: { H: '#1e1410', h: '#0e0804', i: '#4a3428', R: '#e04848', D: '#2a2a30', d: '#16161c', l: '#5a5a68', S: '#d8a070', s: '#b8804c' },
    // The Oasis of Zahra
    amira: { H: '#1a1210', h: '#0a0604', i: '#4a3428', R: '#f0c040', D: '#2a9a8a', d: '#1a6a60', l: '#5acab8', S: '#c88a5a', s: '#a86a40' },
    karim: { H: '#1a1210', h: '#0a0604', i: '#4a3428', R: '#1a1210', D: '#f4ecd8', d: '#c8b89a', l: '#ffffff', lower: 'shorts', S: '#a86a40', s: '#8a5230', hair: 'short' },
    layla: { H: '#2a1810', h: '#140a04', i: '#5a3a28', R: '#8a3ac8', D: '#c83a6a', d: '#902848', l: '#f070a0', S: '#c88a5a', s: '#a86a40' },
    sami: { H: '#1a1210', h: '#0a0604', i: '#4a3428', R: '#1a1210', D: '#3a7ac8', d: '#2458a0', l: '#7ab0f0', lower: 'shorts', S: '#8a5a3a', s: '#6a4028', hair: 'short' },
    hassan: { H: '#d8d4cc', h: '#a8a49c', i: '#ffffff', R: '#d8d4cc', D: '#a87848', d: '#7a5430', l: '#d8a878', lower: 'shorts', S: '#8a5a3a', s: '#6a4028', hair: 'short' },
    nadia: { H: '#2a1810', h: '#140a04', i: '#5a3a28', R: '#f0c040', D: '#e08a30', d: '#b0641a', l: '#f8b870', S: '#a86a40', s: '#8a5230' },
    yusuf: { H: '#3a2a20', h: '#1e140c', i: '#6a5040', R: '#3a2a20', D: '#3a6ac0', d: '#244a90', l: '#7aa0e8', lower: 'shorts', S: '#c88a5a', s: '#a86a40', hair: 'short' },
    pip: { H: '#6a4a2a', h: '#48301a', i: '#9a7048', R: '#6a4a2a', D: '#4a9a5a', d: '#2e6a3c', l: '#7ac88a', lower: 'shorts', hair: 'short' },
    gran: { H: '#d8d8e0', h: '#a8a8b4', i: '#ffffff', R: '#d8d8e0', D: '#7a5aa0', d: '#583c7c', l: '#a888c8' },

    // ===== Chapter 2 =====
    // Captain Marina of the Golden Gull, in her navy coat
    marina: { H: '#c86a30', h: '#904418', i: '#f09858', R: '#f8f8f4', D: '#2a3a6a', d: '#1a2448', l: '#f8f8f4', S: '#eab894', s: '#c8906a' },
    // Jade Harbour
    mei: { H: '#1e1a24', h: '#0e0a14', i: '#4a4460', R: '#e03838', D: '#e03838', d: '#a82828', l: '#f8c040', S: '#f4d2a8', s: '#d8ac80' },
    lin: { H: '#2a2030', h: '#16101c', i: '#5a5070', R: '#f0c828', D: '#3aa880', d: '#2a7a5a', l: '#8ad8b8', S: '#f4d2a8', s: '#d8ac80' },
    wei: { H: '#1e1a24', h: '#0e0a14', i: '#4a4460', R: '#1e1a24', D: '#3a5ab0', d: '#243c80', l: '#7a9ae0', lower: 'shorts', hair: 'short', S: '#f4d2a8', s: '#d8ac80' },
    wong: { H: '#4a4448', h: '#2a2428', i: '#7a7478', R: '#e8b830', D: '#c8302a', d: '#8a1a18', l: '#f07060', S: '#f4d2a8', s: '#d8ac80' },
    xiao: { H: '#1e1a24', h: '#0e0a14', i: '#4a4460', R: '#1e1a24', D: '#f0c828', d: '#c09818', l: '#fff0a0', lower: 'shorts', hair: 'short', S: '#f4d2a8', s: '#d8ac80' },
    zhou: { H: '#c8c8cc', h: '#98989c', i: '#f0f0f4', R: '#3a5a9a', D: '#3a5a9a', d: '#243e70', l: '#7a9ad0', S: '#f4d2a8', s: '#d8ac80' },
    fang: { H: '#2a2030', h: '#16101c', i: '#5a5070', R: '#f070a0', D: '#9a4ac8', d: '#6a2a98', l: '#c88af0', S: '#f4d2a8', s: '#d8ac80' },
    mrli: { H: '#2a2428', h: '#161014', i: '#5a5458', R: '#2a2428', D: '#5a5a62', d: '#3a3a42', l: '#8a8a94', lower: 'shorts', hair: 'short', S: '#f4d2a8', s: '#d8ac80' },
    // Bloemendam
    sanne: { H: '#f0d070', h: '#c0a040', i: '#fff4b0', R: '#f08828', D: '#3a6ab0', d: '#244a88', l: '#7aa0e8' },
    daan: { H: '#e8c060', h: '#b89038', i: '#fff0b0', R: '#e8c060', D: '#f08828', d: '#b8601a', l: '#f8b870', lower: 'shorts', hair: 'short' },
    fenna: { H: '#c86a30', h: '#904418', i: '#f09858', R: '#f8f8f4', D: '#e03838', d: '#a82828', l: '#f88080' },
    joke: { H: '#e0e0e4', h: '#b0b0b8', i: '#ffffff', R: '#3a6ab0', D: '#3a6ab0', d: '#244a88', l: '#7aa0e8' },
    pim: { H: '#f0d070', h: '#c0a040', i: '#fff4b0', R: '#f0d070', D: '#3aa848', d: '#2a7a34', l: '#8ad878', lower: 'shorts', hair: 'short' },
    bas: { H: '#8a6a4a', h: '#5e462e', i: '#b8987a', R: '#8a6a4a', D: '#3a5a8a', d: '#243e68', l: '#6a8ab8', lower: 'shorts', hair: 'short' },
    noor: { H: '#5a3418', h: '#3a1e0a', i: '#8a5a30', R: '#f8f8f4', D: '#f070a0', d: '#c04878', l: '#ffb0cc' },
    bakker: { H: '#d8d4cc', h: '#a8a49c', i: '#ffffff', R: '#d8d4cc', D: '#f4f4ee', d: '#c8c8c0', l: '#ffffff', lower: 'shorts', hair: 'short' },
    // Wattle Creek
    ruby: { H: '#d0582c', h: '#983818', i: '#f08850', R: '#f0c828', D: '#3aa848', d: '#2a7a34', l: '#8ad878' },
    jack: { H: '#e8c060', h: '#b89038', i: '#fff0b0', R: '#e8c060', D: '#3a78c8', d: '#2458a0', l: '#7ab0f0', lower: 'shorts', hair: 'short' },
    kirra: { H: '#1a1210', h: '#0a0604', i: '#4a3428', R: '#f0c828', D: '#e8803a', d: '#b8581a', l: '#f8b070', S: '#8a5a3a', s: '#6a4028' },
    ray: { H: '#d8d4cc', h: '#a8a49c', i: '#ffffff', R: '#d8d4cc', D: '#8a6a4a', d: '#5e462e', l: '#b8987a', lower: 'shorts', hair: 'short', S: '#8a5a3a', s: '#6a4028' },
    shaz: { H: '#e8c060', h: '#b89038', i: '#fff0b0', R: '#e85a8a', D: '#e85a8a', d: '#b03860', l: '#f8a0c0' },
    mia: { H: '#3a2010', h: '#200e04', i: '#6a4020', R: '#f0c828', D: '#f0c828', d: '#c09818', l: '#fff0a0' },
    josh: { H: '#8a5a30', h: '#5e3c1c', i: '#b8865a', R: '#8a5a30', D: '#3aa848', d: '#2a7a34', l: '#8ad878', lower: 'shorts', hair: 'short' },
    // Mbuyu Village
    amani: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#f0c828', D: '#e8803a', d: '#b8581a', l: '#f8b070', S: '#7a4a2c', s: '#5a321c' },
    zawadi: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#3aa848', D: '#3aa848', d: '#2a7a34', l: '#8ad878', S: '#6a3e24', s: '#4e2a16' },
    juma: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#140c08', D: '#3a5ab0', d: '#243c80', l: '#7a9ae0', lower: 'shorts', hair: 'short', S: '#7a4a2c', s: '#5a321c' },
    neema: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#e8803a', D: '#c8302a', d: '#8a1a18', l: '#f07060', S: '#6a3e24', s: '#4e2a16' },
    baraka: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#140c08', D: '#f0c828', d: '#c09818', l: '#fff0a0', lower: 'shorts', hair: 'short', S: '#6a3e24', s: '#4e2a16' },
    rehema: { H: '#c8c4bc', h: '#98948c', i: '#f0ece4', R: '#3a5ab0', D: '#9a4ac8', d: '#6a2a98', l: '#c88af0', S: '#7a4a2c', s: '#5a321c' },
    imani: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#f070a0', D: '#f070a0', d: '#c04878', l: '#ffb0cc', S: '#7a4a2c', s: '#5a321c' },
    tumaini: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#140c08', D: '#3aa848', d: '#2a7a34', l: '#8ad878', lower: 'shorts', hair: 'short', S: '#6a3e24', s: '#4e2a16' },
    daudi: { H: '#140c08', h: '#060302', i: '#3a2a20', R: '#140c08', D: '#3a5a8a', d: '#243e68', l: '#6a8ab8', lower: 'shorts', hair: 'short', S: '#7a4a2c', s: '#5a321c' },
  }
  const BASE = { K: OUT, S: '#f8d0b0', s: '#e0a888', E: OUT, W: '#ffffff', P: '#f4a0a0', A: '#f8f4f0', B: '#6a3a24' }

  const sprites = {}
  function sprite(look, dir, frame) {
    const key = `${look}/${dir}/${frame}`
    if (sprites[key]) return sprites[key]
    const style = LOOKS[look] || LOOKS.daisy
    const colors = { ...BASE, ...style }
    const face = dir === 'right' ? 'left' : dir
    const short = style.hair === 'short'
    const rows = [
      ...(short ? SHORT.top : TOP),
      ...(short ? SHORT.head[face] : HEAD[face]),
      ...(short ? SHORT.body : BODY[face]),
      ...LOWER[style.lower || 'dress'],
      ...FEET[frame],
    ]
    const c = document.createElement('canvas')
    c.width = 16
    c.height = rows.length
    const g = c.getContext('2d')
    rows.forEach((row, y) => {
      for (let x = 0; x < 16; x++) {
        const col = colors[row[dir === 'right' ? 15 - x : x]]
        if (col) R(g, col, x, y)
      }
    })
    sprites[key] = c
    return c
  }

  // frame: 0 standing, 1 and 2 the two walking steps
  function character(g, look, dir, frame, px, py) {
    R(g, 'rgba(20,10,0,0.28)', px + 3, py + 13, 10, 3)
    R(g, 'rgba(20,10,0,0.28)', px + 4, py + 12, 8, 1)
    g.drawImage(sprite(look, dir, frame), px, py - 9 - (frame ? 1 : 0))
  }

  // Sitting on the ground: the top of the sprite, legs tucked away under a little lap.
  function sitting(g, look, dir, px, py) {
    const s = sprite(look, dir, 0)
    R(g, 'rgba(20,10,0,0.25)', px + 2, py + 12, 12, 3)
    g.drawImage(s, 0, 0, 16, 19, px, py - 4, 16, 19)
    const c = (LOOKS[look] || LOOKS.daisy).d
    R(g, OUT, px + 2, py + 14, 12, 2)
    R(g, c, px + 3, py + 13, 10, 2)
  }

  // ---------- village life ----------
  // A broom swept back and forth (k from -1 to 1), with a puff of petals or dust.
  function broom(g, px, py, k, puff) {
    const bx = px + 8 + Math.round(k * 6)
    line(g, px + 10, py - 2, bx, py + 12, '#8a5a30')
    R(g, OUT, bx - 3, py + 11, 7, 4)
    R(g, '#e8c060', bx - 2, py + 12, 5, 2)
    if (puff) for (let i = 0; i < 3; i++) R(g, puff, bx - 6 + i * 5 + Math.round(k * 2), py + 13 - i, 2, 1)
  }

  // A rising music note (t from 0 to 1 over its life).
  function note(g, x, y, t, color = '#fff6c0') {
    const yy = Math.round(y - t * 18)
    const xx = Math.round(x + Math.sin(t * 6) * 3)
    g.globalAlpha = Math.max(0, 1 - t)
    R(g, OUT, xx - 1, yy + 3, 4, 3)
    R(g, color, xx, yy + 4, 2, 1)
    R(g, OUT, xx + 2, yy - 2, 1, 6)
    R(g, OUT, xx + 2, yy - 2, 3, 1)
    g.globalAlpha = 1
  }

  function guitar(g, px, py, strum) {
    R(g, OUT, px + 2, py + 6, 9, 7)
    R(g, '#c87a3a', px + 3, py + 7, 7, 5)
    R(g, '#3a2010', px + 5, py + 8, 2, 2)
    R(g, OUT, px + 10, py + 6, 7, 2)
    R(g, '#8a5a30', px + 10, py + 6, 6, 1)
    R(g, '#f8d0b0', px + 5 + (strum ? 1 : 0), py + 9 + (strum ? 1 : 0), 2, 2)
  }

  function drum(g, px, py, hit) {
    R(g, OUT, px + 3, py + 8, 10, 8)
    R(g, '#c83a3a', px + 4, py + 10, 8, 5)
    R(g, '#f0c040', px + 4, py + 12, 8, 1)
    R(g, OUT, px + 3, py + 7, 10, 3)
    R(g, '#f4ecd8', px + 4, py + 8, 8, 1)
    R(g, '#c88a5a', px + (hit ? 4 : 9), py + 5 + (hit ? 1 : 0), 3, 2)
  }

  function umbrella(g, px, py, color) {
    R(g, OUT, px + 7, py - 14, 2, 26)
    R(g, '#f8f8f4', px + 7, py - 13, 1, 24)
    R(g, OUT, px - 6, py - 22, 28, 9)
    R(g, OUT, px - 2, py - 24, 20, 2)
    for (let i = 0; i < 26; i += 4) R(g, (i / 4) % 2 ? '#f8f8f4' : color, px - 5 + i, py - 21, Math.min(4, 26 - i), 7)
    R(g, 'rgba(255,255,255,0.35)', px - 5, py - 21, 26, 1)
  }

  // Pauly's things: a barbell, a boombox, a desk chair.
  function barbell(g, px, py, lift) {
    const by = Math.round(py + 2 - lift * 11)
    R(g, OUT, px - 7, by, 30, 2)
    R(g, '#c8c8d0', px - 6, by, 28, 1)
    for (const x of [px - 9, px + 21]) { R(g, OUT, x, by - 4, 4, 10); R(g, '#3a3a48', x + 1, by - 3, 2, 8) }
    R(g, '#f8d0b0', px + 2, by - 1, 2, 3)
    R(g, '#f8d0b0', px + 12, by - 1, 2, 3)
  }
  function boombox(g, px, py, t) {
    const k = Math.floor(t * 4) % 2
    R(g, OUT, px, py + 5, 14, 10)
    R(g, '#4a4a58', px + 1, py + 6, 12, 8)
    R(g, '#24242c', px + 2, py + 8 - k, 4, 4 + k)
    R(g, '#24242c', px + 8, py + 8 - k, 4, 4 + k)
    R(g, '#f05a8c', px + 6, py + 7, 2, 1)
    R(g, OUT, px + 3, py + 2, 8, 2)
  }
  function chairBack(g, px, py) {
    R(g, OUT, px + 3, py + 6, 10, 8)
    R(g, '#3a3a48', px + 4, py + 7, 8, 6)
    R(g, '#5a5a68', px + 4, py + 7, 8, 1)
    R(g, OUT, px + 7, py + 14, 2, 2)
  }

  function blanket(g, px, py, style = 'blanket') {
    if (style === 'towel') {
      for (const [dx, c] of [[1, '#f05a8c'], [17, '#3a9ad8']]) {
        R(g, OUT, px + dx, py + 2, 14, 28)
        for (let y = 0; y < 26; y += 4) R(g, (y / 4) % 2 ? '#f8f8f4' : c, px + dx + 1, py + 3 + y, 12, 4)
      }
      return
    }
    if (style === 'rug') {
      R(g, 'rgba(20,10,0,0.18)', px + 2, py + 30, 30, 3)
      R(g, OUT, px, py + 2, 32, 29)
      R(g, '#a82838', px + 1, py + 3, 30, 27)
      R(g, '#f0c040', px + 3, py + 5, 26, 23)
      R(g, '#2a4a8a', px + 5, py + 7, 22, 19)
      for (let i = 0; i < 4; i++) R(g, '#f0c040', px + 9 + i * 4, py + 14, 2, 4)
      for (let i = py + 3; i < py + 30; i += 2) { R(g, '#f4ecd8', px - 1, i); R(g, '#f4ecd8', px + 32, i) }
      // a teapot and two glasses
      R(g, OUT, px + 11, py + 19, 8, 7)
      R(g, '#d8d8e0', px + 12, py + 20, 6, 5)
      R(g, OUT, px + 19, py + 21, 3, 1)
      R(g, '#8ac8a0', px + 7, py + 21, 2, 3)
      R(g, '#8ac8a0', px + 23, py + 21, 2, 3)
      return
    }
    R(g, 'rgba(20,10,0,0.18)', px + 2, py + 30, 30, 3)
    R(g, OUT, px, py + 2, 32, 29)
    for (let y = 0; y < 27; y += 3) {
      for (let x = 0; x < 30; x += 3) R(g, ((x + y) / 3) % 2 ? '#f8f0e8' : '#d84848', px + 1 + x, py + 3 + y, 3, 3)
    }
    // plates and a sandwich
    R(g, '#ffffff', px + 4, py + 20, 6, 4)
    R(g, '#e8c070', px + 5, py + 21, 4, 2)
    R(g, '#ffffff', px + 22, py + 21, 6, 4)
    R(g, '#e04848', px + 24, py + 22, 2, 2)
  }

  function basket(g, px, py) {
    R(g, OUT, px, py + 3, 10, 7)
    R(g, '#c89048', px + 1, py + 4, 8, 5)
    R(g, '#a87030', px + 1, py + 6, 8, 1)
    R(g, OUT, px + 2, py, 6, 1)
    R(g, OUT, px + 1, py + 1, 1, 2)
    R(g, OUT, px + 8, py + 1, 1, 2)
  }

  // A one-pixel line, for kite strings and fishing lines.
  function line(g, x0, y0, x1, y1, color) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= n; i++) R(g, color, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n))
  }

  function kite(g, x, y, t, colors) {
    const c = colors || ['#e04848', '#f0c020', '#4a78d0']
    R(g, OUT, x - 1, y - 6, 3, 13)
    R(g, OUT, x - 4, y - 3, 9, 6)
    R(g, OUT, x - 3, y - 5, 7, 10)
    R(g, c[0], x - 2, y - 4, 2, 4)
    R(g, c[1], x, y - 4, 2, 4)
    R(g, c[2], x - 2, y, 2, 4)
    R(g, c[0], x, y, 2, 4)
    R(g, '#ffffff', x - 3, y - 1, 7, 1)
    // the tail, waving
    for (let i = 1; i <= 5; i++) {
      const tx = x + Math.round(Math.sin(t * 6 + i) * 2)
      R(g, i % 2 ? '#f0c020' : '#e04848', tx, y + 5 + i * 3, 2, 2)
    }
  }

  function fish(g, x, y, flip) {
    const d = flip ? -1 : 1
    R(g, OUT, x - 4, y - 2, 9, 5)
    R(g, '#a8c8e8', x - 3, y - 1, 7, 3)
    R(g, '#e8f4ff', x - 3, y - 1, 7, 1)
    R(g, OUT, x - 5 * d - (d < 0 ? 2 : 0), y - 2, 2, 5)
    R(g, OUT, x + 2 * d, y - 1, 1, 1)
  }

  function splash(g, x, y, t) {
    const r = Math.round(2 + t * 6)
    R(g, '#e8f4ff', x - r, y, 2, 1)
    R(g, '#e8f4ff', x + r - 1, y, 2, 1)
    R(g, '#e8f4ff', x - 1, y - r, 2, 2)
  }

  // ---------- the magpie ----------
  // K outline, B black feathers, W white feathers, Y eye, N beak. Facing right.
  const BIRD = {
    up: [
      '...K.......K....',
      '..KBK.....KBK...',
      '..KBBK...KBBK...',
      '...KBBK.KBBK....',
      '....KBBKBBK.KK..',
      '..KKKBBBBBKKBBK.',
      '.KBBWWWWBBBBBYNN',
      'KBBKWWWWWBBBBK..',
      'KK..KKKKKKKKK...',
      '.......K.K......',
      '................',
    ],
    down: [
      '................',
      '................',
      '................',
      '................',
      '............KK..',
      '..KKKBBBBBKKBBK.',
      '.KBBWWWWBBBBBYNN',
      'KBBKWWWWWBBBBK..',
      'KBBBBKKKKKKKK...',
      '.KBBK..K.K......',
      '..KK............',
    ],
  }
  const BIRD_COLORS = { K: '#0e0e18', B: '#2a2a48', W: '#f4f4f4', Y: '#f8e070', N: '#3a3a40' }

  function birdSprite(frame, flip, dizzy) {
    const key = `bird/${frame}/${flip}/${dizzy}`
    if (sprites[key]) return sprites[key]
    const rows = BIRD[frame]
    const c = document.createElement('canvas')
    c.width = 16
    c.height = rows.length
    const g = c.getContext('2d')
    rows.forEach((row, y) => {
      for (let x = 0; x < 16; x++) {
        let ch = row[flip ? 15 - x : x]
        if (dizzy && ch === 'Y') ch = 'K'
        const col = BIRD_COLORS[ch]
        if (col) R(g, col, x, y)
      }
    })
    sprites[key] = c
    return c
  }

  // x, y: the bird's spot on the ground; alt: how high it flies (its shadow stays on the ground).
  function magpie(g, x, y, alt, flip, t, dizzy) {
    const k = Math.max(0.12, 0.35 - alt / 300)
    R(g, `rgba(20,10,0,${k})`, Math.round(x) - 5, Math.round(y) - 1, 10, 3)
    R(g, `rgba(20,10,0,${k})`, Math.round(x) - 4, Math.round(y) - 2, 8, 1)
    const frame = dizzy || Math.floor(t * 10) % 2 ? 'up' : 'down'
    g.drawImage(birdSprite(frame, flip, dizzy), Math.round(x) - 8, Math.round(y - alt) - 6)
    if (dizzy) {
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + (i * Math.PI * 2) / 3
        R(g, '#ffe060', Math.round(x + Math.cos(a) * 7), Math.round(y - alt - 9 + Math.sin(a) * 2), 2, 2)
      }
    }
  }

  // The strike cue: a flashing spark over Daisy's head.
  function spark(g, px, py, t) {
    const big = Math.floor(t * 16) % 2
    const x = px + 8
    const y = py - 18
    const r = big ? 6 : 4
    R(g, OUT, x - 1, y - r - 1, 3, r * 2 + 3)
    R(g, OUT, x - r - 1, y - 1, r * 2 + 3, 3)
    R(g, '#fff6a0', x, y - r, 1, r * 2 + 1)
    R(g, '#fff6a0', x - r, y, r * 2 + 1, 1)
    R(g, '#ffd040', x - 1, y - 1, 3, 3)
    R(g, '#ffffff', x, y, 1, 1)
    if (big) { R(g, '#ffd040', x - 3, y - 3, 1, 1); R(g, '#ffd040', x + 3, y - 3, 1, 1); R(g, '#ffd040', x - 3, y + 3, 1, 1); R(g, '#ffd040', x + 3, y + 3, 1, 1) }
  }

  // ---------- the white rabbit and the angry cat ----------
  // Side views facing right (flipped for left). The rabbit hops; the cat stalks with its back up.
  const RABBIT_ROWS = {
    sit: [
      '......KK.KK...',
      '.....KPWKPWK..',
      '.....KPWKPWK..',
      '......KWWWWK..',
      '..KKKKWWWEWWK.',
      '.KWWWWWWWWWNK.',
      'KWWWWWWWWWWK..',
      'KwWWWWWWWWK...',
      '.KWWKKKWWK....',
      '.KKK...KKK....',
    ],
    hop: [
      '......KK.KK...',
      '.....KPWKPWK..',
      '.....KPWKPWK..',
      '......KWWWWK..',
      '..KKKKWWWEWWK.',
      '.KWWWWWWWWWNK.',
      'KWWWWWWWWWWK..',
      'KwWWWWWWWWK...',
      '..KWWKKWWWK...',
      '..KK....KKK...',
    ],
  }
  const RABBIT_COLORS = { K: '#6a6a7a', W: '#fafafa', w: '#d8d8e4', P: '#f4a0b0', E: '#24161c', N: '#f08090' }
  const CAT_ROWS = {
    stand: [
      '.KK........K..K.',
      'KGGK......KGKKGK',
      'KGGK.....KGGGGGK',
      '.KGK..KKKGGYGYGK',
      '.KGGKKGGGGGGNGK.',
      '..KGGGGGGGGGGK..',
      '..KGgGgGgGGGGK..',
      '...KGGGGGGGGK...',
      '...KGK.KGK.KGK..',
      '...KK..KK..KK...',
    ],
    walk: [
      '.KK........K..K.',
      'KGGK......KGKKGK',
      'KGGK.....KGGGGGK',
      '.KGK..KKKGGYGYGK',
      '.KGGKKGGGGGGNGK.',
      '..KGGGGGGGGGGK..',
      '..KGgGgGgGGGGK..',
      '...KGGGGGGGGK...',
      '..KGK.KGK..KGK..',
      '..KK..KK...KK...',
    ],
  }
  const CAT_COLORS = { K: OUT, G: '#7a7a88', g: '#56566a', Y: '#f8e040', N: '#f08090' }

  function sideSprite(name, rows, colors, flip) {
    const key = `${name}/${flip}`
    if (sprites[key]) return sprites[key]
    const w = rows[0].length
    const c = document.createElement('canvas')
    c.width = w
    c.height = rows.length
    const g = c.getContext('2d')
    rows.forEach((row, y) => {
      for (let x = 0; x < w; x++) {
        const col = colors[row[flip ? w - 1 - x : x]]
        if (col) R(g, col, x, y)
      }
    })
    sprites[key] = c
    return c
  }

  function rabbit(g, px, py, flip, hopping) {
    R(g, 'rgba(20,10,0,0.22)', px + 3, py + 13, 10, 2)
    const frame = hopping ? 'hop' : 'sit'
    g.drawImage(sideSprite(`rabbit/${frame}`, RABBIT_ROWS[frame], RABBIT_COLORS, flip), px + 1, py + 4 - (hopping ? 3 : 0))
  }

  function cat(g, px, py, flip, walking) {
    R(g, 'rgba(20,10,0,0.25)', px + 2, py + 13, 12, 2)
    const frame = walking ? 'walk' : 'stand'
    g.drawImage(sideSprite(`cat/${frame}`, CAT_ROWS[frame], CAT_COLORS, flip), px, py + 4 - (walking ? 1 : 0))
  }

  // A stolen coin in the magpie's beak.
  function coinBit(g, x, y) {
    R(g, OUT, Math.round(x) - 2, Math.round(y) - 2, 5, 5)
    R(g, '#f2b632', Math.round(x) - 1, Math.round(y) - 1, 3, 3)
    R(g, '#fff0a0', Math.round(x) - 1, Math.round(y) - 1, 1, 1)
  }

  // Daisy's swat: a quick white arc over her head.
  function swing(g, px, py, k) {
    const a0 = Math.PI * (1.1 + k * 0.6)
    for (let i = 0; i < 7; i++) {
      const a = a0 + i * 0.16
      R(g, i < 2 ? '#c8d0ff' : '#ffffff', Math.round(px + 8 + Math.cos(a) * 11), Math.round(py - 6 + Math.sin(a) * 9), 2, 2)
    }
  }

  // ---------- Eddie ----------
  // K outline, W/w white fur, T/t tan fur, E eyes, N nose, P tongue, C collar.
  const DOG = {
    down: [
      '................',
      '..KK........KK..',
      '.KTTK......KTTK.',
      '.KTtTKKKKKKTtTK.',
      '.KTTWWWWWWWWTTK.',
      '..KWWWWWWWWWWK..',
      '..KWEWWWWWWEWK..',
      '..KWWWWNNWWWWK..',
      '..KwWWWPPWWWwK..',
      '...KCCCCCCCCK...',
      '...KTWWWWWWTK...',
      '..KTTWWWWWWTTK..',
      '..KtTWWWWWWTtK..',
      '..KtTwWWWWwTtK..',
      '..KWWKwwwwKWWK..',
      '..KKKK....KKKK..',
    ],
    up: [
      '................',
      '..KK........KK..',
      '.KTTK......KTTK.',
      '.KTtTKKKKKKTtTK.',
      '..KTTTTTTTTTTK..',
      '..KTTTTTTTTTTK..',
      '..KtTTTTTTTTtK..',
      '...KtTTTTTTtK...',
      '...KCCCCCCCCK...',
      '...KTTTTTTTTK...',
      '..KTTTTTTTTTTK..',
      '..KtTTTTTTTTtK..',
      '..KtTTTTTTTTtK..',
      '..KtTTTTTTTTtK..',
      '..KWWKTTTTKWWK..',
      '..KKKK....KKKK..',
    ],
    left: [
      '................',
      '................',
      '................',
      '................',
      '....KK..........',
      '...KTTK.........',
      '..KWTtTK........',
      '.KWWWTTKKKKKKK..',
      'KWEWWWTTTTTTTTK.',
      'KNWWWWWTTTTTTTK.',
      '.KPWWWCTTTTTTTTK',
      '..KKWWCWWWWWTTK.',
      '...KWWCWWWWWWtK.',
      '...KwWKwwwwwwtK.',
      '...KWWK.KWWKWK..',
      '...KKK..KKK.KK..',
    ],
  }
  const DOG_WALK = {
    down: ['...KWKwwwwKWK...', '...KKK....KKK...'],
    up: ['...KWKTTTTKWK...', '...KKK....KKK...'],
    left: ['....KWK..KWKWK..', '....KK...KKKKK..'],
  }
  // Eddie is all brown: two tones of light brown.
  const DOG_LIGHT = '#e2b27a'
  const DOG_SHADE = '#c08a52'
  const DOG_COLORS = { K: OUT, W: DOG_LIGHT, w: DOG_SHADE, T: DOG_LIGHT, t: DOG_SHADE, E: OUT, N: '#3a2018', P: '#f07888', C: '#e04848' }
  // Other dogs in the village: the same shape in different coats.
  const COATS = {
    eddie: DOG_COLORS,
    patch: { ...DOG_COLORS, W: '#f4f2ec', w: '#cfcac0', T: '#5a4438', t: '#3e2e26', C: '#4a78d0' },
    spot: { ...DOG_COLORS, W: '#e8e8ec', w: '#b8b8c4', T: '#3a3a44', t: '#26262e', C: '#58a848' },
    shiba: { ...DOG_COLORS, W: '#f8f2e8', w: '#dcd0c0', T: '#e0883a', t: '#b0602a', C: '#e04848' },
    sandy: { ...DOG_COLORS, W: '#f4e4c4', w: '#d8c098', T: '#d8a868', t: '#b08048', C: '#3a6ac0' },
    kelpie: { ...DOG_COLORS, W: '#3a3234', w: '#2a2224', T: '#c8843a', t: '#a86428', C: '#3a9ad8' },
  }

  function dogSprite(dir, walking, sleeping, coat = 'eddie') {
    const key = `dog/${dir}/${walking}/${sleeping}/${coat}`
    if (sprites[key]) return sprites[key]
    const face = dir === 'right' ? 'left' : dir
    const rows = [...DOG[face]]
    if (walking) rows.splice(14, 2, ...DOG_WALK[face])
    if (sleeping && face === 'down') rows[6] = '..KWwWWWWWWwWK..'
    const c = document.createElement('canvas')
    c.width = 16
    c.height = 16
    const g = c.getContext('2d')
    const colors = COATS[coat] || DOG_COLORS
    rows.forEach((row, y) => {
      for (let x = 0; x < 16; x++) {
        const col = colors[row[dir === 'right' ? 15 - x : x]]
        if (col) R(g, col, x, y)
      }
    })
    sprites[key] = c
    return c
  }

  // wag: -1 or 1 for the tail's side (0 holds it still); big: a happy, bigger wag.
  function dog(g, dir, walking, wag, big, sleeping, px, py, coat = 'eddie') {
    R(g, 'rgba(20,10,0,0.28)', px + 3, py + 13, 10, 3)
    const y = py - 2 - (walking ? 1 : 0)
    const reach = big ? 3 : 2
    const colors = COATS[coat] || DOG_COLORS
    const tail = (tx, ty, w, h) => { R(g, OUT, tx - 1, ty - 1, w + 2, h + 2); R(g, colors.t, tx, ty, w, h); R(g, colors.T, tx, ty, 1, h) }
    if (dir === 'down') {
      if (wag) tail(wag > 0 ? px + 13 : px + 1, y + 9 - reach, 2, 3)
      g.drawImage(dogSprite(dir, walking, sleeping, coat), px, y)
    } else {
      g.drawImage(dogSprite(dir, walking, sleeping, coat), px, y)
      if (dir === 'up') tail(px + 7 + wag * reach, y + 12, 2, 3)
      else {
        const tx = dir === 'left' ? px + 15 : px - 1
        tail(tx, y + 6 - wag * reach, 2, 3)
      }
    }
  }

  function heart(g, px, py, t) {
    const y = py - 18 + Math.round(Math.sin(t * 4) * 1.5)
    const x = px + 4
    R(g, OUT, x, y, 3, 1); R(g, OUT, x + 4, y, 3, 1)
    R(g, OUT, x - 1, y + 1, 9, 3)
    R(g, OUT, x, y + 4, 7, 1); R(g, OUT, x + 1, y + 5, 5, 1); R(g, OUT, x + 2, y + 6, 3, 1); R(g, OUT, x + 3, y + 7, 1, 1)
    R(g, '#f05a8c', x, y + 1, 3, 3); R(g, '#f05a8c', x + 4, y + 1, 3, 3); R(g, '#f05a8c', x + 1, y + 4, 5, 1); R(g, '#f05a8c', x + 2, y + 5, 3, 1); R(g, '#f05a8c', x + 3, y + 6, 1, 1); R(g, '#f05a8c', x + 3, y + 2, 1, 2)
    R(g, '#ffd0e0', x + 1, y + 1, 1, 1)
  }

  function zzz(g, px, py, t) {
    const k = Math.floor(t * 1.5) % 3
    for (let i = 0; i <= k; i++) {
      const x = px + 12 + i * 4
      const y = py - 6 - i * 5
      R(g, '#ffffff', x, y, 3, 1); R(g, '#ffffff', x + 1, y + 1, 1, 1); R(g, '#ffffff', x, y + 2, 3, 1)
    }
  }

  // A "!" bubble over the pupil Daisy should visit next.
  function marker(g, px, py, t) {
    const bob = Math.round(Math.sin(t * 5) * 1.5)
    const x = px + 5
    const y = py - 22 + bob
    R(g, OUT, x - 1, y - 1, 8, 11)
    R(g, '#fffaf0', x, y, 6, 9)
    R(g, '#e04848', x + 2, y + 1, 2, 5)
    R(g, '#e04848', x + 2, y + 7, 2, 1)
  }

  // ---------- the voyage across the sea (Chapter 2's cut scene) ----------
  // One frame of the scene, t seconds in, on the whole 256 x 224 screen: the boat sails along
  // with Daisy (and Eddie) aboard, the waves roll past, dolphins leap, and clouds and gulls
  // drift from left to right.
  const DOLPHIN_ROWS = [
    '........KK........',
    '.......KDK........',
    '...KKKKDDDKKKKK...',
    'K.KDDDDDDDDDDDDKK.',
    'KKDDDDDDDDDDDEDDDK',
    '.KKLLLLLLLLLLLLKK.',
    '..K.KKKKKKKKKKK...',
  ]
  let dolphinCanvas = null
  function dolphinSprite() {
    if (dolphinCanvas) return dolphinCanvas
    const colors = { K: OUT, D: '#6a8aa8', L: '#dce6ee', E: '#101018' }
    dolphinCanvas = document.createElement('canvas')
    dolphinCanvas.width = 18
    dolphinCanvas.height = DOLPHIN_ROWS.length
    const c = dolphinCanvas.getContext('2d')
    DOLPHIN_ROWS.forEach((row, y) => { for (let x = 0; x < 18; x++) if (colors[row[x]]) R(c, colors[row[x]], x, y) })
    return dolphinCanvas
  }
  function cloud(g, x, y, s) {
    oval(g, x, y + 6 * s, 36 * s, 12 * s, '#ffffff')
    oval(g, x + 6 * s, y, 16 * s, 14 * s, '#ffffff')
    oval(g, x + 16 * s, y + 2 * s, 15 * s, 12 * s, '#ffffff')
    oval(g, x + 3 * s, y + 13 * s, 30 * s, 4 * s, '#dae8f8')
  }
  function gull(g, x, y, up) {
    x = Math.round(x)
    y = Math.round(y)
    if (up) {
      R(g, OUT, x, y, 2, 1); R(g, OUT, x + 2, y + 1, 1, 1); R(g, '#f8f8f8', x + 3, y + 2, 3, 1); R(g, OUT, x + 6, y + 1, 1, 1); R(g, OUT, x + 7, y, 2, 1)
      R(g, OUT, x + 3, y + 3, 3, 1)
    } else {
      R(g, OUT, x, y + 3, 3, 1); R(g, '#f8f8f8', x + 3, y + 2, 3, 2); R(g, OUT, x + 6, y + 3, 3, 1); R(g, OUT, x + 3, y + 4, 3, 1)
    }
    R(g, '#f0b030', x + 6, y + 2, 1, 1)
  }
  // A dolphin leaping in an arc. Returns nothing if it's under water right now.
  function leap(g, d, t) {
    const u = (((t + d.offset) % d.period) + d.period) % d.period / d.air
    if (u > 1.15) return
    const k = Math.min(1, u)
    const x = d.x + k * d.len + t * d.drift
    const base = d.y
    if (u <= 1) {
      const y = base - Math.sin(k * Math.PI) * d.h
      const ang = Math.atan2(-Math.cos(k * Math.PI) * Math.PI * d.h, d.len)
      g.save()
      g.translate(Math.round(x), Math.round(y))
      g.rotate(ang)
      if (d.scale !== 1) g.scale(d.scale, d.scale)
      g.drawImage(dolphinSprite(), -9, -4)
      g.restore()
    }
    // splashes where it leaves and re-enters the water
    for (const [sx, near] of [[d.x + t * d.drift, k < 0.2], [d.x + d.len + t * d.drift, u > 0.85]]) {
      if (!near) continue
      for (let i = 0; i < 5; i++) {
        const h = hash(i, Math.floor(t * 10), d.y)
        R(g, '#f8fcff', Math.round(sx - 6 + (h % 12)), base - 2 - ((h >>> 4) % 6), 2, 1)
      }
      R(g, '#d8ecff', Math.round(sx - 7), base, 14, 1)
    }
  }
  const DOLPHINS = [
    { x: 18, y: 134, len: 40, h: 20, air: 1.0, period: 2.4, offset: 0.2, drift: 2, scale: 0.8 },
    { x: 176, y: 140, len: 44, h: 22, air: 1.1, period: 2.9, offset: 1.5, drift: -3, scale: 0.85 },
    { x: 150, y: 200, len: 52, h: 30, air: 1.1, period: 3.3, offset: 2.4, drift: -2, scale: 1.2 },
    { x: 10, y: 206, len: 50, h: 28, air: 1.1, period: 3.7, offset: 0.9, drift: 3, scale: 1.25 },
  ]

  function voyage(g, t, withEddie) {
    const W = 256
    const horizon = 112
    // sky, lighter toward the horizon, and the sun
    const sky = ['#4a94e0', '#5aa0e6', '#68aaec', '#78b4f0', '#88bef2', '#9ac8f4', '#acd2f6', '#c0dcf8']
    sky.forEach((c, i) => R(g, c, 0, i * 14, W, 14))
    oval(g, 186, 8, 34, 34, '#fff6c8')
    oval(g, 192, 14, 22, 22, '#ffe680')
    // far islands, slowly drifting past
    for (const [i, w, h] of [[0, 70, 12], [1, 46, 8]]) {
      const x = ((i * 170 + 210 - t * 8) % 340 + 340) % 340 - 70
      for (let r = 0; r < h; r++) {
        const half = Math.round((w / 2) * Math.sqrt(1 - ((h - r) / h) ** 2))
        R(g, r < 2 ? '#7aa8a0' : '#5a8a88', Math.round(x + w / 2 - half), horizon - h + r, half * 2, 1)
      }
    }
    // clouds, drifting left to right
    for (let i = 0; i < 5; i++) {
      const speed = 12 + i * 5
      const s = i % 2 ? 1 : 1.35
      const x = ((i * 83 + t * speed) % (W + 90)) - 70
      cloud(g, x, 10 + ((i * 29) % 56), s)
    }
    // the sea: bands darkening toward us, with rolling wave crests (nearer waves move faster)
    const sea = ['#5a9ad8', '#4a8cd0', '#3e80c6', '#3474bc', '#2c6ab2', '#2662a8', '#205aa0']
    for (let i = 0; i < sea.length; i++) R(g, sea[i], 0, horizon + i * 16, W, 16)
    R(g, '#e8f4ff', 0, horizon, W, 1)
    for (let k = 0; k < 8; k++) {
      const y = horizon + 4 + k * 6 + k * k * 1.2
      const speed = 18 + k * 12
      const len = 12 + k * 4
      for (let x = 0; x < W; x += 2) {
        const phase = (x + t * speed + k * 37) / len
        const s = Math.sin(phase)
        const lift = Math.round(Math.sin(phase * 0.5 + k) * (1 + k * 0.3))
        if (s > 0.86) R(g, '#f0f8ff', x, Math.round(y + lift), 2, 1)
        else if (s > 0.5) R(g, '#7ab4ec', x, Math.round(y + lift + 1), 2, 1)
      }
    }
    // sun glitter on the water
    for (let i = 0; i < 8; i++) {
      const h = hash(i, Math.floor(t * 6), 9)
      R(g, '#fff6c8', 180 + (h % 40), horizon + 2 + ((h >>> 5) % 14), 2, 1)
    }

    // gulls, flapping left to right
    for (let i = 0; i < 4; i++) {
      const speed = 32 + i * 8
      const x = ((i * 97 + t * speed) % (W + 40)) - 20
      const y = 28 + i * 15 + Math.sin(t * 2 + i) * 4
      gull(g, x, y, Math.sin(t * 9 + i * 2) > 0)
    }

    // far dolphins, behind the boat
    for (const d of DOLPHINS) if (d.y < 170) leap(g, d, t)

    // the boat
    const by = 156 + Math.round(Math.sin(t * 2.4) * 2)
    const mx = 96
    R(g, OUT, mx - 1, by - 62, 3, 63)
    R(g, '#8a5a30', mx, by - 61, 1, 61)
    R(g, OUT, mx + 1, by - 64, 10, 6)
    R(g, '#e04848', mx + 2, by - 63, 8, 4)
    R(g, '#e04848', mx + 10, by - 62 + (Math.sin(t * 8) > 0 ? 1 : 0), 2, 2)
    // mainsail with the golden gull
    for (let r = 0; r < 52; r++) {
      const w = Math.floor(r * 0.5) + 1
      R(g, OUT, mx - w - 1, by - 58 + r, 1, 1)
      R(g, '#fbf8ee', mx - w, by - 58 + r, w, 1)
      R(g, '#e4dccc', mx - 2, by - 58 + r, 1, 1)
    }
    R(g, OUT, mx - 28, by - 7, 29, 2)
    R(g, '#e8b830', mx - 14, by - 30, 7, 1)
    R(g, '#e8b830', mx - 16, by - 31, 2, 1)
    R(g, '#e8b830', mx - 7, by - 31, 2, 1)
    // jib out to the bowsprit
    for (let r = 0; r < 50; r++) {
      const w = Math.floor(r * 1.1)
      if (w > 0) { R(g, '#f0ece0', mx + 2, by - 56 + r, w, 1); R(g, OUT, mx + 2 + w, by - 56 + r, 1, 1) }
    }
    // Daisy, and Eddie at the bow with his tail going
    character(g, 'daisy', 'right', 0, withEddie ? 106 : 112, by - 13)
    if (withEddie) dog(g, 'right', false, Math.sin(t * 10) > 0 ? 1 : -1, true, false, 126, by - 12)
    // the hull
    for (let r = 0; r < 14; r++) {
      const l = 60 + Math.floor(r * 0.7)
      const rt = 162 - Math.floor(r * r * 0.14) - r
      const c = r === 0 || r === 13 ? OUT : r < 4 ? '#b06a38' : r === 4 ? '#e8b830' : r < 7 ? '#f4f0e8' : '#3a5a9a'
      R(g, OUT, l, by + r, rt - l, 1)
      if (c !== OUT) R(g, c, l + 1, by + r, rt - l - 2, 1)
    }
    R(g, OUT, 58, by - 5, 9, 6)
    R(g, '#b06a38', 59, by - 4, 7, 4)
    R(g, OUT, 152, by - 6, 12, 7)
    R(g, '#b06a38', 153, by - 5, 10, 5)
    R(g, OUT, 162, by - 5, 16, 2)
    for (const x of [80, 100, 120]) { R(g, OUT, x, by + 5, 5, 3); R(g, '#7ab0e0', x + 1, by + 6, 3, 1) }
    R(g, 'rgba(255,255,255,0.7)', 62, by + 13, 96, 1)
    // the wake behind, and spray at the bow
    for (let i = 0; i < 14; i++) {
      const h = hash(i, Math.floor(t * 8), 3)
      const x = 58 - ((i * 9 + t * 50) % 60)
      R(g, '#f8fcff', Math.round(x), by + 11 + (h % 4), 3 + (h % 3), 1)
    }
    for (let i = 0; i < 6; i++) {
      const h = hash(i, Math.floor(t * 9), 5)
      R(g, '#f8fcff', 150 + (h % 14), by + 6 - ((h >>> 4) % 6), 2, 1)
    }

    // near dolphins, in front of the boat
    for (const d of DOLPHINS) if (d.y >= 170) leap(g, d, t)
  }

  return {
    voyage,
    T, SOLID_TILES, FURNITURE, tile, furniture, furnitureBack, roomFrame, character, sitting, marker, dog, heart, zzz,
    blanket, basket, line, kite, fish, splash, magpie, coinBit, spark, swing,
    broom, note, guitar, drum, umbrella, barbell, boombox, chairBack, rabbit, cat,
  }
})()
