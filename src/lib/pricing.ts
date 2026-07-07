export type PartType = 'Engine' | 'Transmission' | 'Alternator' | 'Starter'

export interface PriceRange {
  low: number
  high: number
  retailLow: number
  retailHigh: number
  source: 'live' | 'estimate'
}

// Typical new/remanufactured retail baselines (USD). The customer-facing range
// is positioned ~30% below these — always shown as a range, never one number.
const BASE_RETAIL: Record<PartType, number> = {
  Engine: 5200,
  Transmission: 3200,
  Alternator: 320,
  Starter: 240,
}

const LUXURY = new Set([
  'bmw', 'mercedes-benz', 'audi', 'porsche', 'land rover', 'jaguar', 'maserati', 'bentley',
])
const PREMIUM = new Set([
  'lexus', 'acura', 'infiniti', 'cadillac', 'lincoln', 'volvo', 'tesla', 'mini', 'alfa romeo',
])

function brandFactor(make: string): number {
  const m = make.trim().toLowerCase()
  if (LUXURY.has(m)) return 1.45
  if (PREMIUM.has(m)) return 1.22
  return 1
}

function ageFactor(year: number): number {
  const age = new Date().getFullYear() - year
  if (age <= 2) return 1.4
  if (age <= 5) return 1.18
  if (age <= 9) return 1
  if (age <= 14) return 0.8
  if (age <= 19) return 0.62
  return 0.48
}

function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step
}

/**
 * Rule-based estimator: typical retail for the part class, adjusted for brand
 * tier and vehicle age, with our price positioned ~30% below retail.
 * Deterministic and dependency-free so it can run server-side or in-browser.
 */
export function estimateRange(part: PartType, year: number, make: string): PriceRange {
  const mid = BASE_RETAIL[part] * brandFactor(make) * ageFactor(year)
  const retailLow = mid * 0.85
  const retailHigh = mid * 1.2
  const step = part === 'Engine' || part === 'Transmission' ? 50 : 10
  return {
    low: roundTo(retailLow * 0.7, step),
    high: roundTo(retailHigh * 0.7, step),
    retailLow: roundTo(retailLow, step),
    retailHigh: roundTo(retailHigh, step),
    source: 'estimate',
  }
}

export function formatUsd(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}
