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

const out = [title, metas, fonts, `<style>\n${read('style.css')}\n</style>`, markup.trim(), ...scripts].join('\n')
fs.mkdirSync(path.join(root, 'dist'), { recursive: true })
fs.writeFileSync(path.join(root, 'dist', 'index.html'), out)
console.log(`dist/index.html: ${(out.length / 1024).toFixed(0)} KB, ${scripts.length} scripts inlined`)
