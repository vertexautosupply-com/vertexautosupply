export type HeroMode = '3d' | 'static'
export type GpuTier = 'high' | 'mid'

export interface HeroQuality {
  mode: HeroMode
  tier: GpuTier
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function detectHeroQuality(): HeroQuality {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const smallScreen = window.matchMedia('(max-width: 860px)').matches
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = navigator.hardwareConcurrency ?? 4
  const memory = nav.deviceMemory ?? 8

  if (reducedMotion || !webglAvailable() || (smallScreen && coarse)) {
    return { mode: 'static', tier: 'mid' }
  }
  if (cores <= 4 || memory <= 4) {
    return { mode: '3d', tier: 'mid' }
  }
  return { mode: '3d', tier: 'high' }
}
