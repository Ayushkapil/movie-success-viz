// Writes every view to docs/figures, in both modes where the view has two, as PNG (3x,
// 3600 x 2280 px), as a vector PDF and, for the views drawn in SVG, as a standalone SVG.
// Run with `npm run figures` from web/, or `npm run figures -- view06 view10` for some views.
//
// It starts a Vite dev server for figures.html and drives headless Chrome, so it adds no
// dependency. Set CHROME_PATH if Chrome is not in the default macOS location.
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { createServer } from 'vite'

const run = promisify(execFile)
const web = fileURLToPath(new URL('..', import.meta.url))
const outDir = path.resolve(web, '../docs/figures')
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const SIZE = { width: 1200, height: 760, scale: 3 }
// Views with a misleading and an honest mode; the rest have a single honest design.
const TWO_MODES = ['view01', 'view02', 'view03', 'view04', 'view06', 'view10']
const VIEWS = Array.from({ length: 13 }, (_, i) => `view${String(i + 1).padStart(2, '0')}`)
const only = process.argv.slice(2)
const FIGURES = VIEWS.filter((view) => only.length === 0 || only.includes(view)).flatMap((view) =>
  TWO_MODES.includes(view)
    ? ['misleading', 'honest'].map((mode) => ({ view, mode, name: `${view}-${mode}` }))
    : [{ view, mode: 'honest', name: view }],
)
if (FIGURES.length === 0) throw new Error(`No views match: ${only.join(' ')}`)
// View 04 is drawn in HTML, not SVG, so it has no standalone SVG.
const SVG_VIEWS = new Set(VIEWS.filter((view) => view !== 'view04'))
const kb = async (file) => Math.round((await stat(file)).size / 1024)

const server = await createServer({ root: web, logLevel: 'warn', server: { port: 5199 } })
await server.listen()
const base = server.resolvedUrls?.local[0]
const profile = await mkdtemp(path.join(tmpdir(), 'figures-chrome-'))

function chromeArgs(extra, url) {
  return [
    '--headless',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${profile}`,
    '--hide-scrollbars',
    `--window-size=${SIZE.width},${SIZE.height}`,
    '--virtual-time-budget=15000',
    ...extra,
    url,
  ]
}

try {
  await mkdir(outDir, { recursive: true })
  for (const { view, mode, name } of FIGURES) {
    const url = `${base}figures.html?view=${view}&mode=${mode}`

    const png = path.join(outDir, `${name}.png`)
    await run(chrome, chromeArgs([`--force-device-scale-factor=${SIZE.scale}`, `--screenshot=${png}`], url))
    const written = [`${name}.png (${await kb(png)} KB)`]

    // figures.html sets the print page to the figure's size, so this is one page, vector.
    const pdf = path.join(outDir, `${name}.pdf`)
    await run(chrome, chromeArgs(['--no-pdf-header-footer', `--print-to-pdf=${pdf}`], url))
    written.push(`${name}.pdf (${await kb(pdf)} KB)`)

    if (SVG_VIEWS.has(view)) {
      const { stdout } = await run(chrome, chromeArgs(['--dump-dom'], url), { maxBuffer: 256 * 1024 * 1024 })
      const svg = stdout.match(/<script type="text\/plain" id="svg-out">([\s\S]*?)<\/script>/)?.[1]
      if (!svg) throw new Error(`${name}: the page did not produce an SVG`)
      await writeFile(path.join(outDir, `${name}.svg`), `${svg}\n`)
      written.push(`${name}.svg (${Math.round(svg.length / 1024)} KB)`)
    }
    console.log(written.join(', '))
  }
} finally {
  await server.close()
  await rm(profile, { recursive: true, force: true })
}
