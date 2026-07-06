import { lazy, Suspense, useEffect, useState } from 'react'
import { detectHeroQuality, type HeroQuality } from '../lib/quality'
import QuoteForm from './QuoteForm'
import './Hero.css'

const TruckScene = lazy(() => import('./TruckScene'))

const STATS = [
  { value: '24–48', unit: 'hrs', label: 'Nationwide delivery' },
  { value: '30', unit: '%', label: 'Below market price' },
  { value: '1', unit: 'yr', label: 'Full warranty' },
  { value: '45', unit: 'days', label: 'Return window' },
]

export default function Hero() {
  const [quality, setQuality] = useState<HeroQuality | null>(null)
  const [forced, setForced] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const forcedMode = params.get('hero')
    const forcedTier = params.get('tier')
    if (forcedMode === '3d' || forcedMode === 'static') {
      setForced(true)
      setQuality({ mode: forcedMode, tier: forcedTier === 'high' ? 'high' : 'mid' })
      return
    }
    setQuality(detectHeroQuality())
  }, [])

  const show3d = quality?.mode === '3d'

  return (
    <section className="hero" aria-label="Vertex Auto Supply — A-Grade OEM engines and transmissions">
      <div className="hero-canvas" aria-hidden="true">
        {show3d ? (
          <Suspense fallback={<HeroStatic />}>
            <TruckScene
              tier={quality.tier}
              onDegrade={() => {
                if (!forced) setQuality({ mode: 'static', tier: 'mid' })
              }}
            />
          </Suspense>
        ) : (
          <HeroStatic />
        )}
        <div className="hero-scrim" />
      </div>

      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="hero-pill">
            <span className="hero-dot" aria-hidden="true" />
            Shipping nationwide · every state, insured &amp; tracked
          </p>
          <h1>
            Order today.
            <br />
            <span className="accent">Delivered tomorrow.</span>
          </h1>
          <p className="hero-sub">
            A-Grade used OEM engines and transmissions — tested, certified, and priced 30%
            below market. At your door anywhere in the U.S. in 24–48 hours.
          </p>
          <div className="hero-ctas">
            <a className="btn btn-primary" href="#quote">Get my quote</a>
            <a className="btn btn-ghost" href="tel:+13322506823">Call +1 (332) 250-6823</a>
          </div>
          <p className="hero-tagline">We don't sell parts. We restore confidence.</p>

          <dl className="hero-stats">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>
                  {s.value}
                  <span>{s.unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero-form" id="quote">
          <QuoteForm />
        </div>
      </div>
    </section>
  )
}

function HeroStatic() {
  return (
    <img
      className="hero-static"
      src="/assets/hero-truck-fallback.jpg"
      alt=""
      fetchPriority="high"
    />
  )
}
