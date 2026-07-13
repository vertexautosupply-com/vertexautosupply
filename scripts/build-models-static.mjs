/**
 * One-time (re-run occasionally) data bake: pulls the full model list for every
 * popular make × every model year from NHTSA vPIC and writes it to
 * server/data/models-static.json. That file ships with the app, gets loaded
 * into memory at server startup, and answers /api/vehicle-models instantly —
 * no live government API call on the request path at all for anything in it.
 *
 * Run with: node scripts/build-models-static.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_FILE = join(__dirname, '..', 'server', 'data', 'models-static.json')
const VPIC = 'https://vpic.nhtsa.dot.gov/api/vehicles'
const VEHICLE_TYPES = ['car', 'truck', 'multipurpose passenger vehicle (mpv)']
const TIMEOUT_MS = 20000
const CONCURRENCY = 12
const MAX_RETRIES = 3

// Every make Vertex's dropdown offers today (src/lib/vpic.ts POPULAR_MAKES),
// plus a broader tail of common makes so nearly every real customer is covered.
const MAKES = [
  'Ford', 'Chevrolet', 'Toyota', 'Honda', 'Nissan', 'Jeep', 'Ram', 'GMC',
  'Dodge', 'BMW', 'Mercedes-Benz', 'Hyundai', 'Kia', 'Subaru', 'Volkswagen',
  'Audi', 'Lexus', 'Acura', 'Mazda', 'Infiniti', 'Cadillac', 'Buick',
  'Chrysler', 'Lincoln', 'Tesla', 'Volvo', 'Mitsubishi', 'Land Rover',
  'Porsche', 'Mini', 'Pontiac', 'Saturn', 'Scion', 'Suzuki', 'Isuzu',
  'Saab', 'Fiat', 'Jaguar', 'Genesis',
]

const currentYear = new Date().getFullYear() + 1
const YEARS = []
for (let y = currentYear; y >= 1990; y--) YEARS.push(y)

async function fetchJson(url) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: ctl.signal })
    if (!res.ok) throw new Error(`status ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

async function fetchModels(make, year) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const results = await Promise.allSettled(
        VEHICLE_TYPES.map((t) =>
          fetchJson(
            `${VPIC}/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}/vehicletype/${encodeURIComponent(t)}?format=json`,
          ),
        ),
      )
      const rows = results.flatMap((r) => (r.status === 'fulfilled' ? r.value.Results ?? [] : []))
      const unique = [...new Set(rows.map((r) => (r.Model_Name ?? '').trim()).filter(Boolean))]
      return unique.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    } catch {
      if (attempt === MAX_RETRIES) return []
      await new Promise((r) => setTimeout(r, 1000 * attempt))
    }
  }
  return []
}

async function main() {
  const jobs = MAKES.flatMap((make) => YEARS.map((year) => ({ make, year })))
  const total = jobs.length
  const data = {}
  let done = 0
  let i = 0

  console.log(`Baking model data for ${MAKES.length} makes × ${YEARS.length} years = ${total} lookups…`)
  const started = Date.now()

  async function worker() {
    while (i < jobs.length) {
      const { make, year } = jobs[i++]
      const models = await fetchModels(make, year)
      if (models.length > 0) {
        data[`${make}|${year}`.toLowerCase()] = models
      }
      done++
      if (done % 25 === 0 || done === total) {
        const elapsed = ((Date.now() - started) / 1000).toFixed(0)
        console.log(`  ${done}/${total} done (${elapsed}s elapsed)`)
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker))

  mkdirSync(dirname(OUT_FILE), { recursive: true })
  writeFileSync(OUT_FILE, JSON.stringify(data))
  const sizeKb = (JSON.stringify(data).length / 1024).toFixed(0)
  console.log(`\nWrote ${Object.keys(data).length} make/year entries (${sizeKb} KB) to ${OUT_FILE}`)
}

main()
