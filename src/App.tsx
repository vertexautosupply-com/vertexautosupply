import { lazy, Suspense, useEffect, useState } from 'react'
import { Navbar } from '@/components/navbar'
import { Hero } from '@/components/hero'
import { ValueProps } from '@/components/value-props'
import { BrandMarquee } from '@/components/brand-marquee'
import { Reviews } from '@/components/reviews'
import { Faq } from '@/components/faq'
import { Footer } from '@/components/footer'

// Code-split: the privacy page is rarely visited, so keep it out of the
// initial landing-page bundle (loads on demand when '#/privacy' is opened).
const PrivacyPolicy = lazy(() =>
  import('@/components/privacy-policy').then((m) => ({ default: m.PrivacyPolicy })),
)

// Hash routing keeps the privacy page working on plain static hosting
// (no server rewrite rules required). '#/privacy' → policy, anything else → landing.
function useHashRoute() {
  const [route, setRoute] = useState(() => window.location.hash.replace(/^#/, ''))
  useEffect(() => {
    const onChange = () => setRoute(window.location.hash.replace(/^#/, ''))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export default function App() {
  const route = useHashRoute()
  const isPrivacy = route === '/privacy'

  useEffect(() => {
    if (isPrivacy) window.scrollTo(0, 0)
  }, [isPrivacy])

  useEffect(() => {
    if (isPrivacy) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [isPrivacy])

  return (
    <div id="top">
      <Navbar />
      {isPrivacy ? (
        <Suspense fallback={<div className="min-h-[70vh]" />}>
          <PrivacyPolicy />
        </Suspense>
      ) : (
        <main>
          <Hero />
          <ValueProps />
          <BrandMarquee />
          <Reviews />
          <Faq />
        </main>
      )}
      <Footer />
    </div>
  )
}
