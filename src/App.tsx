import { useEffect } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import { Footer, LineupBand, Packaging, ProductGrid, TrustStrip, Warranty } from './components/Sections'

export default function App() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <div id="top">
      <Navbar />
      <main>
        <Hero />
        <TrustStrip />
        <ProductGrid />
        <LineupBand />
        <Warranty />
        <Packaging />
      </main>
      <Footer />
    </div>
  )
}
