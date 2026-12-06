// Checks the genre palette in src/lib/theme.ts (GENRE_SLOTS plus OTHER_GRAY) for color
// blindness and grayscale. Run with `npm run check:palette` from web/. Exits 1 on a failure.
//
// Every pair is checked, not only neighbors, because view 01 mixes all genres in one scatter.
// Color blindness is simulated with the Machado, Oliveira and Fernandes (2009) matrices at full
// severity; distance is OKLab x 100. A pair fails below 15 for normal vision, below 8 under
// protanopia or deuteranopia, or below 6 under tritanopia (far rarer). Grayscale (CIE L*)
// differences and contrast on the page surface are reported, not enforced: nine colors cannot
// all differ in lightness, so the charts never rely on color alone.
import { readFile } from 'node:fs/promises'

const theme = await readFile(new URL('../src/lib/theme.ts', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8')
const slots = [...theme.match(/GENRE_SLOTS = \[([\s\S]*?)\]/)[1].matchAll(/'(#[0-9a-f]{6})'/gi)].map((m) => m[1])
const gray = theme.match(/OTHER_GRAY = '(#[0-9a-f]{6})'/i)[1]
const surface = css.match(/--color-surface:\s*(#[0-9a-f]{6})/i)[1]
const colors = [...slots, gray]
const names = [...slots.map((_, i) => `slot ${i}`), 'other']

const MIN = { normal: 15, protan: 8, deutan: 8, tritan: 6 }
const MATRIX = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const clamp = (v) => Math.min(1, Math.max(0, v))
const linear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
const simulate = (rgb, m) => m.map((row) => clamp(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]))

function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
const distance = (a, b) => {
  const [p, q] = [oklab(a), oklab(b)]
  return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const lightness = (rgb) => {
  const y = luminance(rgb)
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a) + 0.05, luminance(b) + 0.05]
  return Math.max(x, y) / Math.min(x, y)
}

const rgb = colors.map(linear)
const bg = linear(surface)
console.log(`Surface ${surface}\n`)
console.table(
  colors.map((hex, i) => ({
    color: names[i],
    hex,
    'L* (grayscale)': +lightness(rgb[i]).toFixed(1),
    'contrast on surface': +contrast(rgb[i], bg).toFixed(2),
  })),
)

const rows = []
for (let i = 0; i < colors.length; i++) {
  for (let j = i + 1; j < colors.length; j++) {
    const row = { pair: `${names[i]} / ${names[j]}`, normal: distance(rgb[i], rgb[j]) }
    for (const [kind, m] of Object.entries(MATRIX)) row[kind] = distance(simulate(rgb[i], m), simulate(rgb[j], m))
    row.fails = Object.keys(MIN).filter((kind) => row[kind] < MIN[kind])
    rows.push(row)
  }
}
console.table(
  rows.map((r) => ({
    pair: r.pair,
    normal: +r.normal.toFixed(1),
    protan: +r.protan.toFixed(1),
    deutan: +r.deutan.toFixed(1),
    tritan: +r.tritan.toFixed(1),
    result: r.fails.length ? `FAIL ${r.fails.join(', ')}` : 'pass',
  })),
)
const failed = rows.filter((r) => r.fails.length)
console.log(`${rows.length} pairs checked, ${failed.length} failed.`)
process.exit(failed.length ? 1 : 0)
