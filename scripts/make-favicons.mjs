/**
 * Generates the Vertex favicon set + social OG image from a single vector source
 * (a clean, 16px-legible rebuild of the brand chevron mark), writing them into
 * public/ so they ship with the static site. Re-run with: node scripts/make-favicons.mjs
 *
 * Outputs: favicon.svg, favicon.ico (16/32/48), favicon-16x16.png,
 * favicon-32x32.png, apple-touch-icon.png (180), icon-192.png, icon-512.png,
 * og-image.png (1200x630).
 */
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')

// Brand chevron, rebuilt as clean vector geometry. Two facets share the centre
// fold (A→C) to read as the 3D mark; high contrast keeps it legible at 16px.
// A=apex, C=inner centre, L/R=lower outer tips.
function chevron(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="l" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#8cbaff"/><stop offset="1" stop-color="#2f5fd6"/>
    </linearGradient>
    <linearGradient id="r" x1="1" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="#4b80f2"/><stop offset="1" stop-color="#183c93"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="#050810"/>
  <path d="M256 148 L256 300 L86 386 Z" fill="url(#l)"/>
  <path d="M256 148 L426 386 L256 300 Z" fill="url(#r)"/>
</svg>`
}

function ogImage() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="bg" cx="0.5" cy="0.28" r="0.85">
      <stop offset="0" stop-color="#122148"/><stop offset="1" stop-color="#050810"/>
    </radialGradient>
    <linearGradient id="l" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#8cbaff"/><stop offset="1" stop-color="#2f5fd6"/>
    </linearGradient>
    <linearGradient id="r" x1="1" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="#4b80f2"/><stop offset="1" stop-color="#183c93"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <g transform="translate(444,58) scale(0.62)">
    <path d="M256 148 L256 300 L86 386 Z" fill="url(#l)"/>
    <path d="M256 148 L426 386 L256 300 Z" fill="url(#r)"/>
  </g>
  <text x="600" y="368" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="104" font-weight="800" letter-spacing="6" fill="#ffffff">VERTEX</text>
  <text x="600" y="416" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" letter-spacing="16" fill="#60a5fa">AUTO SUPPLY</text>
  <text x="600" y="500" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="32" font-weight="400" fill="#93a8cc">We don't sell parts. We restore confidence.</text>
  <text x="600" y="556" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="23" font-weight="400" letter-spacing="2" fill="#5f77a0">Used OEM engines · transmissions · alternators · starters</text>
</svg>`
}

const png = (svg, size) => sharp(Buffer.from(svg)).resize(size, size).png().toBuffer()

/** Wrap PNG buffers into a valid multi-resolution .ico (PNG-compressed entries). */
function buildIco(images) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(images.length, 4)

  const entries = []
  const blobs = []
  let offset = 6 + images.length * 16
  for (const { size, data } of images) {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0) // width (0 = 256)
    e.writeUInt8(size >= 256 ? 0 : size, 1) // height
    e.writeUInt8(0, 2) // palette
    e.writeUInt8(0, 3) // reserved
    e.writeUInt16LE(1, 4) // colour planes
    e.writeUInt16LE(32, 6) // bits per pixel
    e.writeUInt32LE(data.length, 8) // size of image data
    e.writeUInt32LE(offset, 12) // offset
    offset += data.length
    entries.push(e)
    blobs.push(data)
  }
  return Buffer.concat([header, ...entries, ...blobs])
}

async function main() {
  const write = (name, buf) => {
    writeFileSync(join(PUBLIC, name), buf)
    console.log(`  public/${name}  (${(buf.length / 1024).toFixed(1)} KB)`)
  }

  // Scalable SVG favicon
  write('favicon.svg', Buffer.from(chevron(512)))

  // PNGs
  write('favicon-16x16.png', await png(chevron(16), 16))
  write('favicon-32x32.png', await png(chevron(32), 32))
  write('apple-touch-icon.png', await png(chevron(180), 180))
  write('icon-192.png', await png(chevron(192), 192))
  write('icon-512.png', await png(chevron(512), 512))

  // Multi-res ICO (16/32/48)
  const ico = buildIco([
    { size: 16, data: await png(chevron(16), 16) },
    { size: 32, data: await png(chevron(32), 32) },
    { size: 48, data: await png(chevron(48), 48) },
  ])
  write('favicon.ico', ico)

  // Social share card
  write('og-image.png', await sharp(Buffer.from(ogImage())).png().toBuffer())

  console.log('Done.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
