const VPIC = 'https://vpic.nhtsa.dot.gov/api/vehicles'

// Makes most likely to be requested pinned to the top of the dropdown.
const POPULAR_MAKES = [
  'Ford', 'Chevrolet', 'Toyota', 'Honda', 'Nissan', 'Jeep', 'Ram', 'GMC',
  'Dodge', 'BMW', 'Mercedes-Benz', 'Hyundai', 'Kia', 'Subaru', 'Volkswagen',
  'Audi', 'Lexus', 'Acura', 'Mazda', 'Infiniti', 'Cadillac', 'Buick',
  'Chrysler', 'Lincoln', 'Tesla', 'Volvo', 'Mitsubishi', 'Land Rover',
  'Porsche', 'Mini',
]

const KEEP_UPPER = new Set(['BMW', 'GMC', 'MINI', 'SRT', 'AMC', 'FIAT', 'MG', 'BYD'])

function titleCaseMake(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .map((word) =>
      word
        .split('-')
        .map((part) => {
          if (KEEP_UPPER.has(part.toUpperCase())) return part.toUpperCase()
          if (part.length <= 1) return part.toUpperCase()
          return part[0].toUpperCase() + part.slice(1).toLowerCase()
        })
        .join('-'),
    )
    .join(' ')
}

interface VpicResponse<T> {
  Results: T[]
}

async function vpicGet<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const res = await fetch(`${VPIC}/${path}${path.includes('?') ? '&' : '?'}format=json`, { signal })
  if (!res.ok) throw new Error(`vPIC request failed: ${res.status}`)
  const data = (await res.json()) as VpicResponse<T>
  return data.Results ?? []
}

const MAKES_CACHE_KEY = 'vertex.vpic.makes.v1'

export async function fetchMakes(): Promise<string[]> {
  const cached = sessionStorage.getItem(MAKES_CACHE_KEY)
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as string[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    } catch {
      sessionStorage.removeItem(MAKES_CACHE_KEY)
    }
  }

  const types = ['car', 'truck', 'multipurpose passenger vehicle (mpv)']
  const results = await Promise.allSettled(
    types.map((t) =>
      vpicGet<{ MakeName: string }>(`GetMakesForVehicleType/${encodeURIComponent(t)}`),
    ),
  )
  const names = new Map<string, string>()
  for (const r of results) {
    if (r.status !== 'fulfilled') continue
    for (const row of r.value) {
      const pretty = titleCaseMake(row.MakeName)
      names.set(pretty.toLowerCase(), pretty)
    }
  }
  if (names.size === 0) throw new Error('vPIC returned no makes')

  const popular: string[] = []
  for (const p of POPULAR_MAKES) {
    if (names.delete(p.toLowerCase())) popular.push(p)
  }
  const rest = [...names.values()].sort((a, b) => a.localeCompare(b))
  const merged = [...popular, ...rest]
  sessionStorage.setItem(MAKES_CACHE_KEY, JSON.stringify(merged))
  return merged
}

const MODELS_TIMEOUT_MS = 5000
const MODELS_DIRECT_TIMEOUT_MS = 15000

async function fetchModelsFromBackend(make: string, year: string): Promise<string[]> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), MODELS_TIMEOUT_MS)
  try {
    const params = new URLSearchParams({ make, year })
    const res = await fetch(`/api/vehicle-models?${params}`, { signal: ctl.signal })
    if (!res.ok) throw new Error(`vehicle-models ${res.status}`)
    const data = (await res.json()) as { models: string[] }
    return Array.isArray(data.models) ? data.models : []
  } finally {
    clearTimeout(timer)
  }
}

async function fetchModelsDirectFromVpic(make: string, year: string, signal: AbortSignal): Promise<string[]> {
  const types = ['car', 'truck', 'multipurpose passenger vehicle (mpv)']
  const results = await Promise.allSettled(
    types.map((t) =>
      vpicGet<{ Model_Name: string }>(
        `GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${encodeURIComponent(year)}/vehicletype/${encodeURIComponent(t)}`,
        signal,
      ),
    ),
  )
  const rows = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  const unique = [...new Set(rows.map((r) => (r.Model_Name ?? '').trim()).filter(Boolean))]
  return unique.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

/**
 * Model lists come from our own backend first (/api/vehicle-models), which
 * answers almost every lookup instantly out of a dataset baked in at build
 * time (see scripts/build-models-static.mjs) — no live government API call
 * on the request path at all for anything already baked. If a combo is
 * missing from that dataset AND the backend's own live vPIC fallback also
 * fails or times out, we fall back one more time to calling vPIC directly
 * from the browser (slow, 5-15s, but still works) before giving up and
 * letting the customer type the model manually.
 */
export async function fetchModels(make: string, year: string): Promise<string[]> {
  try {
    const models = await fetchModelsFromBackend(make, year)
    if (models.length > 0) return models
  } catch {
    /* fall through to direct vPIC call */
  }

  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), MODELS_DIRECT_TIMEOUT_MS)
  try {
    return await fetchModelsDirectFromVpic(make, year, ctl.signal)
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

export interface DecodedVin {
  year: string
  make: string
  model: string
}

export async function decodeVin(vin: string): Promise<DecodedVin | null> {
  const rows = await vpicGet<Record<string, string>>(`DecodeVinValues/${encodeURIComponent(vin)}`)
  const row = rows[0]
  if (!row) return null
  const year = row.ModelYear?.trim() ?? ''
  const make = row.Make ? titleCaseMake(row.Make) : ''
  const model = row.Model?.trim() ?? ''
  if (!year && !make && !model) return null
  return { year, make, model }
}

export function yearOptions(): string[] {
  const current = new Date().getFullYear() + 1
  const years: string[] = []
  for (let y = current; y >= 1990; y--) years.push(String(y))
  return years
}
