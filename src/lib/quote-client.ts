import { estimateRange, type PartType, type PriceRange } from '@/lib/pricing'

export interface QuoteRequest {
  part: PartType
  year: number
  make: string
  model: string
}

export interface LeadPayload {
  part: PartType
  year: string
  make: string
  model: string
  vin: string
  name: string
  phone: string
  email: string
  quoteLow?: number
  quoteHigh?: number
}

/**
 * Persist a lead to the backend. Fire-and-forget with `keepalive` so it survives
 * the result-screen transition. Returns true on success. Never throws — a
 * capture failure must not block the customer from seeing their price.
 * All lead data lives server-side only; nothing is written to the client.
 */
export async function postLead(lead: LeadPayload): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/lead`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(lead),
      keepalive: true,
    })
    return res.ok
  } catch {
    return false
  }
}

const CLIENT_TIMEOUT_MS = 6000

// Same-origin by default (Node server serves the site + API together). For a
// SPLIT deploy — static frontend on one host, Node backend on another — set
// VITE_API_BASE to the backend URL at build time (e.g. https://api.vertexautosupply.com).
const API_BASE = import.meta.env.VITE_API_BASE ?? ''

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
    const res = await fetch(`${API_BASE}/api/quote?${params}`, { signal: ctl.signal })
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
