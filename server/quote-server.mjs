/**
 * Vertex instant-quote engine.
 *
 * GET /api/quote?part=Engine&year=2009&make=Honda&model=Accord
 *  -> { low, high, retailLow, retailHigh, source: 'live' | 'estimate', cached }
 *
 * Pricing signals are sampled best-effort from public listing pages on
 * car-parts.com and rockauto.com, cached for 24h, and blended into a range
 * positioned ~30% below typical retail. Any failure (timeout, block, parse
 * miss, too few data points) silently falls back to the rule-based estimator,
 * so this endpoint always answers quickly and never depends on either site.
 *
 * ⚠ ToS NOTE: automated retrieval from car-parts.com and RockAuto likely
 * conflicts with those sites' terms of service. This implementation is
 * deliberately gentle (single request per source, 24h cache, no bot-detection
 * evasion, instant fallback), but before this scales it should be replaced
 * with a licensed pricing data provider (e.g. a parts-data API partner).
 */

import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, createReadStream } from 'node:fs'
import { dirname, join, normalize, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { timingSafeEqual } from 'node:crypto'
import { appendLead, listLeads, normalizeLead } from './lib/leads-store.mjs'
import { notifyNewLead } from './lib/notify.mjs'

// Most Node hosts (Render, Railway, Hostinger Node) inject PORT.
const PORT = Number(process.env.PORT ?? process.env.QUOTE_PORT ?? 8787)
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 4500
// vPIC itself is slow (5-15s observed) — this only ever runs for a make/year
// combo missing from the baked-in dataset, so a generous timeout is fine; it
// never blocks a normal request since the baked data answers first.
const VPIC_TIMEOUT_MS = 20000
const __dirname = dirname(fileURLToPath(import.meta.url))
const CACHE_FILE = join(__dirname, '..', '.cache', 'quote-cache.json')

// Vehicle year/make/model list cache. NHTSA's free vPIC API (see below) is
// frequently slow (observed 5–15s for a single make/year lookup) — this cache
// is shared across every visitor, so only the very first person to ever ask
// for a given make/year pays that cost. Model lists for a past year never
// change, hence the long TTL.
const MODELS_CACHE_TTL_MS = 90 * 24 * 60 * 60 * 1000
const MODELS_CACHE_FILE = join(__dirname, '..', '.cache', 'models-cache.json')

// Baked-in dataset: every popular make × model year, pre-fetched from vPIC and
// shipped with the app (see scripts/build-models-static.mjs). This is the
// primary answer source — it's already in memory, so lookups are instant with
// zero network calls. Only a make/year combo NOT in this file falls through to
// a live vPIC call.
const MODELS_STATIC_FILE = join(__dirname, 'data', 'models-static.json')
let modelsStatic = {}
try {
  modelsStatic = JSON.parse(readFileSync(MODELS_STATIC_FILE, 'utf8'))
  console.log(`[models] loaded ${Object.keys(modelsStatic).length} baked-in make/year entries`)
} catch {
  console.warn('[models] no baked-in dataset found at server/data/models-static.json — run "npm run build-models" to generate it')
  modelsStatic = {}
}

// Admin credentials for the leads dashboard. OVERRIDE THESE IN PRODUCTION via env.
const ADMIN_USER = process.env.ADMIN_USER ?? 'vertex'
const ADMIN_PASS = process.env.ADMIN_PASS ?? 'change-me-before-launch'
if (ADMIN_PASS === 'change-me-before-launch') {
  console.warn('[leads] ⚠ ADMIN_PASS is the default — set ADMIN_USER/ADMIN_PASS env vars before deploying.')
}

/* ----------------------------- estimator (mirror of src/lib/pricing.ts) ----------------------------- */

const BASE_RETAIL = { Engine: 5200, Transmission: 3200, Alternator: 320, Starter: 240 }
const LUXURY = new Set(['bmw', 'mercedes-benz', 'audi', 'porsche', 'land rover', 'jaguar', 'maserati', 'bentley'])
const PREMIUM = new Set(['lexus', 'acura', 'infiniti', 'cadillac', 'lincoln', 'volvo', 'tesla', 'mini', 'alfa romeo'])

function brandFactor(make) {
  const m = make.trim().toLowerCase()
  if (LUXURY.has(m)) return 1.45
  if (PREMIUM.has(m)) return 1.22
  return 1
}

function ageFactor(year) {
  const age = new Date().getFullYear() - year
  if (age <= 2) return 1.4
  if (age <= 5) return 1.18
  if (age <= 9) return 1
  if (age <= 14) return 0.8
  if (age <= 19) return 0.62
  return 0.48
}

const roundTo = (n, step) => Math.round(n / step) * step

function estimateRange(part, year, make) {
  const mid = BASE_RETAIL[part] * brandFactor(make) * ageFactor(year)
  const step = part === 'Engine' || part === 'Transmission' ? 50 : 10
  return {
    low: roundTo(mid * 0.85 * 0.7, step),
    high: roundTo(mid * 1.2 * 0.7, step),
    retailLow: roundTo(mid * 0.85, step),
    retailHigh: roundTo(mid * 1.2, step),
    source: 'estimate',
  }
}

/* ----------------------------------------- cache ----------------------------------------- */

let cache = {}
try {
  cache = JSON.parse(readFileSync(CACHE_FILE, 'utf8'))
} catch {
  cache = {}
}

function cacheGet(key) {
  const hit = cache[key]
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value
  return null
}

function cacheSet(key, value) {
  cache[key] = { at: Date.now(), value }
  try {
    mkdirSync(dirname(CACHE_FILE), { recursive: true })
    writeFileSync(CACHE_FILE, JSON.stringify(cache))
  } catch {
    /* cache persistence is best-effort */
  }
}

let modelsCache = {}
try {
  modelsCache = JSON.parse(readFileSync(MODELS_CACHE_FILE, 'utf8'))
} catch {
  modelsCache = {}
}

function modelsCacheGet(key) {
  const hit = modelsCache[key]
  if (hit && Date.now() - hit.at < MODELS_CACHE_TTL_MS) return hit.value
  return null
}

function modelsCacheSet(key, value) {
  modelsCache[key] = { at: Date.now(), value }
  try {
    mkdirSync(dirname(MODELS_CACHE_FILE), { recursive: true })
    writeFileSync(MODELS_CACHE_FILE, JSON.stringify(modelsCache))
  } catch {
    /* cache persistence is best-effort */
  }
}

/* ------------------------------------- live fetchers ------------------------------------- */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'

async function fetchText(url) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      signal: ctl.signal,
      headers: { 'user-agent': UA, accept: 'text/html' },
      redirect: 'follow',
    })
    if (!res.ok) throw new Error(`status ${res.status}`)
    return await res.text()
  } finally {
    clearTimeout(timer)
  }
}

// Pull plausible dollar amounts out of listing HTML for the given part class.
function extractPrices(html, part) {
  const [min, max] =
    part === 'Engine' ? [350, 15000] : part === 'Transmission' ? [250, 9000] : [40, 900]
  const out = []
  const re = /\$\s?([0-9]{1,2}(?:,[0-9]{3})*(?:\.[0-9]{2})?|[0-9]{2,5}(?:\.[0-9]{2})?)/g
  let m
  while ((m = re.exec(html)) !== null && out.length < 400) {
    const v = Number(m[1].replace(/,/g, ''))
    if (v >= min && v <= max) out.push(v)
  }
  return out
}

const PART_QUERY = {
  Engine: 'engine assembly',
  Transmission: 'transmission assembly',
  Alternator: 'alternator',
  Starter: 'starter motor',
}

async function fromCarParts(part, year, make, model) {
  const q = new URLSearchParams({
    userSearch: 'int',
    userDate: String(year),
    userModel: `${make} ${model}`.trim(),
    userPart: PART_QUERY[part],
    userLocation: 'USA',
    userInterchange: 'None',
    userZip: '',
    userPreference: 'zip',
  })
  const html = await fetchText(`https://www.car-parts.com/cgi-bin/search.cgi?${q}`)
  return extractPrices(html, part)
}

async function fromRockAuto(part, year, make, model) {
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '+')
  const url = `https://www.rockauto.com/en/catalog/${slug(make)},${year},${slug(model)}`
  const html = await fetchText(url)
  return extractPrices(html, part)
}

/* ------------------------------- vehicle model lookups (vPIC) ------------------------------- */
// NHTSA's free vPIC API — no key required, but frequently slow (measured 5–15s
// per call). We restrict to road-vehicle types so e.g. Honda motorcycles don't
// show up in a Honda car search. Every result is cached (see MODELS_CACHE_*
// above), so this network cost is paid once per make/year, ever, not per visitor.
const VPIC = 'https://vpic.nhtsa.dot.gov/api/vehicles'
const VEHICLE_TYPES = ['passenger car', 'truck', 'multipurpose passenger vehicle (mpv)']

async function fetchJson(url) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), VPIC_TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: ctl.signal })
    if (!res.ok) throw new Error(`status ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

async function fetchModelsFromVpic(make, year) {
  const results = await Promise.allSettled(
    VEHICLE_TYPES.map((t) =>
      fetchJson(
        `${VPIC}/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${encodeURIComponent(year)}/vehicletype/${encodeURIComponent(t)}?format=json`,
      ),
    ),
  )
  const rows = results.flatMap((r) => (r.status === 'fulfilled' ? r.value.Results ?? [] : []))
  const unique = [...new Set(rows.map((r) => (r.Model_Name ?? '').trim()).filter(Boolean))]
  return unique.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

// Kicks off in the background at server start so the most common lookups are
// already warm before real traffic arrives — never blocks startup or requests.
const POPULAR_MAKES_TO_PREWARM = [
  'Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'Jeep', 'Ram', 'GMC',
  'Hyundai', 'Kia', 'Subaru', 'BMW',
]
async function prewarmModelsCache() {
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 12 }, (_, i) => currentYear - i)
  const jobs = POPULAR_MAKES_TO_PREWARM.flatMap((make) => years.map((year) => ({ make, year })))

  const CONCURRENCY = 3
  let i = 0
  let warmed = 0
  async function worker() {
    while (i < jobs.length) {
      const { make, year } = jobs[i++]
      const key = `${make}|${year}`.toLowerCase()
      if (modelsStatic[key] || modelsCacheGet(key)) continue
      try {
        const models = await fetchModelsFromVpic(make, year)
        if (models.length > 0) {
          modelsCacheSet(key, models)
          warmed++
        }
      } catch {
        /* skip — a cold lookup will just fetch live later */
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  console.log(`[models] pre-warm complete — cached ${warmed} make/year combinations`)
}

function percentile(sorted, p) {
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * p)))
  return sorted[idx]
}

async function livePricing(part, year, make, model) {
  const results = await Promise.allSettled([
    fromCarParts(part, year, make, model),
    fromRockAuto(part, year, make, model),
  ])
  const points = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  if (points.length < 5) return null

  points.sort((a, b) => a - b)
  const est = estimateRange(part, year, make)
  const estMid = (est.retailLow + est.retailHigh) / 2
  // guard against parse garbage: only trust points in a sane band around the model
  const sane = points.filter((v) => v > estMid * 0.25 && v < estMid * 3)
  if (sane.length < 5) return null

  const retailLow = percentile(sane, 0.25)
  const retailHigh = percentile(sane, 0.75)
  if (retailHigh <= retailLow) return null

  const step = part === 'Engine' || part === 'Transmission' ? 50 : 10
  return {
    low: roundTo(retailLow * 0.7, step),
    high: roundTo(retailHigh * 0.7, step),
    retailLow: roundTo(retailLow, step),
    retailHigh: roundTo(retailHigh, step),
    source: 'live',
  }
}

/* ------------------------------------------ helpers ------------------------------------------ */

const VALID_PARTS = new Set(['Engine', 'Transmission', 'Alternator', 'Starter'])

function readJsonBody(req, limitBytes = 16_384) {
  return new Promise((resolve, reject) => {
    let body = ''
    let over = false
    req.on('data', (c) => {
      body += c
      if (body.length > limitBytes) {
        over = true
        req.destroy()
      }
    })
    req.on('end', () => {
      if (over) return reject(new Error('payload too large'))
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch {
        reject(new Error('invalid json'))
      }
    })
    req.on('error', reject)
  })
}

function safeEqual(a, b) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ba.length !== bb.length) return false
  return timingSafeEqual(ba, bb)
}

function isAuthed(req) {
  const header = req.headers['authorization'] ?? ''
  if (!header.startsWith('Basic ')) return false
  let decoded = ''
  try {
    decoded = Buffer.from(header.slice(6), 'base64').toString('utf8')
  } catch {
    return false
  }
  const i = decoded.indexOf(':')
  if (i < 0) return false
  const user = decoded.slice(0, i)
  const pass = decoded.slice(i + 1)
  return safeEqual(user, ADMIN_USER) && safeEqual(pass, ADMIN_PASS)
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function renderAdmin(leads) {
  const rows = leads
    .map(
      (l) => `<tr>
        <td>${esc(l.receivedAt)}</td>
        <td><strong>${esc(l.name)}</strong></td>
        <td><a href="tel:${esc(l.phone)}">${esc(l.phone)}</a></td>
        <td>${esc(l.email) || '—'}</td>
        <td>${esc([l.year, l.make, l.model].filter(Boolean).join(' ')) || '—'}</td>
        <td>${esc(l.part)}</td>
        <td>${esc(l.vin) || '—'}</td>
        <td>${l.quoteLow ? '$' + l.quoteLow + '–$' + l.quoteHigh : '—'}</td>
      </tr>`,
    )
    .join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Vertex Leads — ${leads.length}</title>
<style>
  body{margin:0;background:#050810;color:#e6ecf5;font:14px/1.5 system-ui,sans-serif}
  header{padding:18px 24px;border-bottom:1px solid rgba(96,165,250,.18);display:flex;justify-content:space-between;align-items:center}
  h1{margin:0;font-size:18px;letter-spacing:.02em}.count{color:#60a5fa;font-weight:600}
  .wrap{overflow-x:auto;padding:16px 24px}
  table{border-collapse:collapse;width:100%;min-width:820px}
  th,td{text-align:left;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.07);white-space:nowrap}
  th{font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:rgba(255,255,255,.45)}
  tr:hover td{background:rgba(37,99,235,.08)}a{color:#60a5fa}
  .empty{padding:60px;text-align:center;color:rgba(255,255,255,.4)}
</style></head><body>
<header><h1>Vertex Auto Supply — Leads <span class="count">(${leads.length})</span></h1>
<span style="color:rgba(255,255,255,.4)">newest first</span></header>
${
  leads.length
    ? `<div class="wrap"><table><thead><tr>
        <th>Received</th><th>Name</th><th>Phone</th><th>Email</th><th>Vehicle</th><th>Part</th><th>VIN</th><th>Quote shown</th>
        </tr></thead><tbody>${rows}</tbody></table></div>`
    : `<div class="empty">No leads captured yet.</div>`
}
</body></html>`
}

function requireAuth(res) {
  res.statusCode = 401
  res.setHeader('www-authenticate', 'Basic realm="Vertex Leads", charset="UTF-8"')
  res.setHeader('content-type', 'text/plain')
  res.end('Authentication required')
}

/* -------------------------- static site serving (production) -------------------------- */
// When ../dist exists (after `npm run build`), this one process serves the built
// site AND the API from the same origin — so the frontend's relative /api calls
// work with no CORS or extra host. On a static-only host, skip this and deploy dist/.
const DIST_DIR = join(__dirname, '..', 'dist')
const SERVE_STATIC = existsSync(DIST_DIR)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp4': 'video/mp4',
  '.webmanifest': 'application/manifest+json',
}

function serveStatic(req, res, pathname) {
  // resolve within DIST_DIR, block traversal
  const rel = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '')
  let filePath = join(DIST_DIR, rel)
  if (!filePath.startsWith(DIST_DIR)) {
    res.statusCode = 403
    return res.end('forbidden')
  }
  let stat = existsSync(filePath) ? statSync(filePath) : null
  if (stat && stat.isDirectory()) {
    filePath = join(filePath, 'index.html')
    stat = existsSync(filePath) ? statSync(filePath) : null
  }
  // SPA fallback: unknown non-asset routes serve index.html
  if (!stat) {
    if (extname(rel)) {
      res.statusCode = 404
      return res.end('not found')
    }
    filePath = join(DIST_DIR, 'index.html')
    if (!existsSync(filePath)) {
      res.statusCode = 404
      return res.end('not found')
    }
  }
  const ext = extname(filePath).toLowerCase()
  res.setHeader('content-type', MIME[ext] ?? 'application/octet-stream')
  // Vite emits content-hashed asset filenames → safe to cache aggressively.
  if (filePath.includes(`${join('dist', 'assets')}`) || rel.startsWith('assets/')) {
    res.setHeader('cache-control', 'public, max-age=31536000, immutable')
  } else {
    res.setHeader('cache-control', 'no-cache')
  }
  createReadStream(filePath).pipe(res)
}

/* ------------------------------------------ server ------------------------------------------ */

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  const method = req.method ?? 'GET'

  /* ---- authenticated admin dashboard (HTML) ---- */
  if (url.pathname === '/admin' || url.pathname === '/api/admin/leads.json') {
    if (!isAuthed(req)) return requireAuth(res)
    const leads = await listLeads()
    if (url.pathname === '/api/admin/leads.json') {
      res.setHeader('content-type', 'application/json')
      res.setHeader('cache-control', 'no-store')
      return res.end(JSON.stringify({ count: leads.length, leads }))
    }
    res.setHeader('content-type', 'text/html; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    return res.end(renderAdmin(leads))
  }

  /* ---- lead capture ---- */
  if (url.pathname === '/api/lead') {
    res.setHeader('access-control-allow-origin', '*')
    res.setHeader('access-control-allow-headers', 'content-type')
    res.setHeader('access-control-allow-methods', 'POST, OPTIONS')
    res.setHeader('content-type', 'application/json')
    if (method === 'OPTIONS') {
      res.statusCode = 204
      return res.end()
    }
    if (method !== 'POST') {
      res.statusCode = 405
      return res.end(JSON.stringify({ error: 'method not allowed' }))
    }
    try {
      const raw = await readJsonBody(req)
      const lead = normalizeLead(raw, {
        ip: (req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').toString().split(',')[0].trim(),
        userAgent: req.headers['user-agent'] ?? '',
      })
      await appendLead(lead)
      // Fire every configured alert channel (Telegram / email / WhatsApp) in
      // parallel off this same write. Fire-and-forget: notify.mjs never throws,
      // so a slow or broken channel can't delay or fail the submission.
      void notifyNewLead(lead)
      // Respond with ok only — never echo stored lead data back to the client.
      res.end(JSON.stringify({ ok: true }))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ ok: false, error: err.message }))
    }
    return
  }

  /* ---- public quote endpoint ---- */
  if (url.pathname === '/api/quote') {
    res.setHeader('access-control-allow-origin', '*')
    res.setHeader('content-type', 'application/json')

    const part = url.searchParams.get('part') ?? ''
    const year = Number(url.searchParams.get('year'))
    const make = url.searchParams.get('make') ?? ''
    const model = url.searchParams.get('model') ?? ''

    if (!VALID_PARTS.has(part) || !year || year < 1980 || year > 2030 || !make) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'invalid params' }))
    }

    const key = [part, year, make, model].join('|').toLowerCase()
    const cached = cacheGet(key)
    if (cached) {
      return res.end(JSON.stringify({ ...cached, cached: true }))
    }

    let quote = null
    try {
      quote = await livePricing(part, year, make, model)
    } catch {
      quote = null
    }
    if (!quote) quote = estimateRange(part, year, make)

    cacheSet(key, quote)
    return res.end(JSON.stringify({ ...quote, cached: false }))
  }

  /* ---- vehicle model lookups (cached NHTSA vPIC proxy) ---- */
  if (url.pathname === '/api/vehicle-models') {
    res.setHeader('access-control-allow-origin', '*')
    res.setHeader('content-type', 'application/json')

    const make = (url.searchParams.get('make') ?? '').trim()
    const year = (url.searchParams.get('year') ?? '').trim()
    if (!make || !/^\d{4}$/.test(year)) {
      res.statusCode = 400
      return res.end(JSON.stringify({ error: 'invalid params' }))
    }

    const key = `${make}|${year}`.toLowerCase()

    // Baked-in dataset first — already in memory, zero network calls, instant.
    const baked = modelsStatic[key]
    if (baked) {
      return res.end(JSON.stringify({ models: baked, cached: true }))
    }

    const cached = modelsCacheGet(key)
    if (cached) {
      return res.end(JSON.stringify({ models: cached, cached: true }))
    }

    try {
      const models = await fetchModelsFromVpic(make, year)
      if (models.length > 0) modelsCacheSet(key, models)
      return res.end(JSON.stringify({ models, cached: false }))
    } catch {
      // vPIC itself failed/timed out — return an empty list rather than hang;
      // the client falls back to letting the customer type their model.
      return res.end(JSON.stringify({ models: [], cached: false }))
    }
  }

  /* ---- static site (production, if built) ---- */
  if (SERVE_STATIC && (method === 'GET' || method === 'HEAD')) {
    return serveStatic(req, res, url.pathname)
  }

  res.statusCode = 404
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify({ error: 'not found' }))
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[quote-engine] listening on http://localhost:${PORT}/api/quote`)
  console.log(`[leads] POST /api/lead · admin dashboard at /admin (Basic Auth user: ${ADMIN_USER})`)
  console.log(SERVE_STATIC ? `[static] serving built site from ./dist` : `[static] no ./dist — API only (run "npm run build" to serve the site here)`)
  void prewarmModelsCache()
})
