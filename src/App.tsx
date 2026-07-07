import { useEffect } from 'react'
import { Navbar } from '@/components/navbar'
import { Hero } from '@/components/hero'
import { ValueProps } from '@/components/value-props'
import { BrandMarquee } from '@/components/brand-marquee'
import { Reviews } from '@/components/reviews'
import { Footer } from '@/components/footer'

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
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <div id="top">
      <Navbar />
      <main>
        <Hero />
        <ValueProps />
        <BrandMarquee />
        <Reviews />
      </main>
      <Footer />
    </div>
  )
}
