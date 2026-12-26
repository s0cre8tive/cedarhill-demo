// Writes src/app/(frontend)/home.scoped.css: the Cedar design's stylesheet with every rule kept inside ".ch".
//
// Why: a page a church adds (/missions) is one address for every design, so its stylesheet is loaded whichever
// design is in use. Cedar's own stylesheet (home.css) styles plain names like ".nav" and ".btn", which would leak
// into the other designs there. This copy cannot: nothing in it applies outside Cedar's ".ch" wrapper.
// The home page keeps using home.css itself. Runs before every build (see "prebuild" in package.json), so the
// copy always matches home.css. Do not edit the copy by hand.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'app', '(frontend)')
const css = readFileSync(join(dir, 'home.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

const scope = (selector) =>
  selector
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (/^\.ch(?![\w-])/.test(s) ? s : `.ch ${s}`))
    .join(',\n')

let out = ''
let i = 0
/** One entry per open block: true inside @keyframes, where the "selectors" are steps, not elements. */
const stack = []
while (i < css.length) {
  const open = css.indexOf('{', i)
  const close = css.indexOf('}', i)
  if (close !== -1 && (open === -1 || close < open)) {
    out += css.slice(i, close + 1)
    stack.pop()
    i = close + 1
    continue
  }
  if (open === -1) {
    out += css.slice(i)
    break
  }
  // What comes before "{": the end of the previous declarations (inside a rule) never reaches here, because a
  // rule's own block holds no "{". So this is a selector or an at-rule.
  const head = css.slice(i, open)
  const text = head.trim()
  const lead = head.slice(0, head.length - head.trimStart().length)
  if (text.startsWith('@')) {
    out += head + '{'
    stack.push(/^@(-webkit-)?keyframes/.test(text))
  } else if (stack.includes(true)) {
    out += head + '{'
    stack.push(true)
  } else {
    out += `${lead}${scope(text)} {`
    stack.push(false)
  }
  i = open + 1
}
writeFileSync(join(dir, 'home.scoped.css'), `/* Made by scripts/scope-home.mjs from home.css. Do not edit: change home.css instead. */\n${out.trim()}\n`)
