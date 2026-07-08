/**
 * One-off: convert the JPGs actually used on the page to WebP.
 * Keeps originals in place (favicon still uses the .jpg). Run: node scripts/to-webp.mjs
 */
import sharp from 'sharp'
import { readdir } from 'node:fs/promises'
import { dirname, join, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ASSETS = join(__dirname, '..', 'public', 'assets')

// Only the images referenced by components (LCP hero gets the highest quality).
const USED = new Set([
  'hero-truck-fallback.jpg',
  'logo-mark.jpg',
  'box-stopwatch.jpg',
  'warranty-hangtag.jpg',
  'box-open-part.jpg',
  'engine-v8-clean.jpg',
])

const files = await readdir(ASSETS)
let total = 0
for (const f of files) {
  if (extname(f).toLowerCase() !== '.jpg' || !USED.has(f)) continue
  const src = join(ASSETS, f)
  const out = join(ASSETS, `${basename(f, '.jpg')}.webp`)
  const quality = f.startsWith('hero-') ? 82 : 78
  const info = await sharp(src).webp({ quality, effort: 6 }).toFile(out)
  console.log(`${f} -> ${basename(out)}  ${(info.size / 1024).toFixed(0)}KB`)
  total += info.size
}
console.log(`\nTotal WebP: ${(total / 1024).toFixed(0)}KB across referenced images`)
