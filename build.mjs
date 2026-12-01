// Bundles the game into one self-contained page for publishing: dist/index.html.
// Run it with `node build.mjs` after changing anything, then publish dist/index.html again.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const html = read('index.html')

const title = html.match(/<title>[\s\S]*?<\/title>/)[0]
const metas = (html.match(/<meta name="claude:[^>]*>/g) || []).join('\n')
// web fonts (Google Fonts is the only font host published pages may load from)
const fonts = (html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/g) || []).join('\n')
// the browser-tab and home-screen icons
const icons = (html.match(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g) || []).join('\n')
const body = html.match(/<body>([\s\S]*)<\/body>/)[1]

// Inline every <script src="..."> from this folder (the test helper is never part of the game).
const scripts = []
const markup = body.replace(/<script src="([^"]+)"><\/script>\s*/g, (_, src) => {
  if (src.startsWith('test-')) return ''
  const code = read(src)
  if (code.includes('</script')) throw new Error(`${src} contains "</script", which would end the inline script early`)
  scripts.push(`<script>\n// ${src}\n${code}\n</script>`)
  return ''
})

let out = [title, metas, icons, fonts, `<style>\n${read('style.css')}\n</style>`, markup.trim(), ...scripts].join('\n')

// Images from assets/ are embedded as data URIs, so the page is one file that needs nothing else.
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' }
const embedded = new Map()
out = out.replace(/(src|href)="(assets\/[^"]+)"/g, (_, attr, file) => {
  if (!embedded.has(file)) {
    const type = TYPES[path.extname(file).toLowerCase()]
    if (!type) throw new Error(`don't know the type of ${file}`)
    embedded.set(file, `data:${type};base64,${fs.readFileSync(path.join(root, file)).toString('base64')}`)
  }
  return `${attr}="${embedded.get(file)}"`
})
fs.mkdirSync(path.join(root, 'dist'), { recursive: true })
fs.writeFileSync(path.join(root, 'dist', 'index.html'), out)
console.log(`dist/index.html: ${(out.length / 1024).toFixed(0)} KB, ${scripts.length} scripts inlined, ${embedded.size} images embedded`)
