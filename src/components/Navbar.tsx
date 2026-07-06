import { useEffect, useState } from 'react'
import './Navbar.css'

const LINKS = [
  { href: '#parts', label: 'Parts' },
  { href: '#warranty', label: 'Warranty' },
  { href: '#delivery', label: 'Delivery' },
  { href: '#contact', label: 'Contact' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${scrolled ? 'nav-solid' : ''}`}>
      <div className="wrap nav-inner">
        <a className="nav-logo" href="#top" aria-label="Vertex Auto Supply — home">
          <img src="/assets/logo-mark.jpg" alt="" width={40} height={40} />
          <span className="nav-word">
            <strong>VERTEX</strong>
            <em>AUTO SUPPLY</em>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>{l.label}</a>
          ))}
        </nav>

        <a className="nav-call" href="tel:+13322506823">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"
              fill="currentColor"
            />
          </svg>
          <span>+1 (332) 250-6823</span>
        </a>
      </div>
    </header>
  )
}
