import { estimateRange, type PartType, type PriceRange } from '@/lib/pricing'

export interface QuoteRequest {
  part: PartType
  year: number
  make: string
  model: string
}

const CLIENT_TIMEOUT_MS = 6000

/**
 * Ask the quote engine for a price range. If the API is unreachable, slow, or
 * errors for any reason, fall back to the in-browser estimator — the form can
 * never hang or break on an external dependency.
 */
export async function requestQuote(req: QuoteRequest): Promise<PriceRange> {
  const params = new URLSearchParams({
    part: req.part,
    year: String(req.year),
    make: req.make,
    model: req.model,
  })
  try {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), CLIENT_TIMEOUT_MS)
    const res = await fetch(`/api/quote?${params}`, { signal: ctl.signal })
    clearTimeout(timer)
    if (!res.ok) throw new Error(`quote api ${res.status}`)
    const data = (await res.json()) as PriceRange
    if (typeof data.low !== 'number' || typeof data.high !== 'number' || data.low <= 0) {
      throw new Error('bad payload')
    }
    return data
  } catch {
    return estimateRange(req.part, req.year, req.make)
  }
}
