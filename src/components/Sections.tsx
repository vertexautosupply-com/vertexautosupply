import './Sections.css'

/* ------------------------------- trust strip ------------------------------- */

const BADGES = [
  {
    title: 'A-Grade OEM',
    sub: 'Certified',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M8.8 12l2.2 2.2 4.2-4.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Fast 24–48hr',
    sub: 'Shipping',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 9v4.2l2.8 1.6M9.5 2h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: '1-Year',
    sub: 'Warranty',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M20.6 8.4L15.6 3.4a2 2 0 0 0-1.4-.6H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.8a2 2 0 0 0-.6-1.4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    title: 'Trusted by 1000+',
    sub: 'Customers',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8L12 3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    ),
  },
]

export function TrustStrip() {
  return (
    <section className="trust" aria-label="Why buyers trust Vertex">
      <div className="wrap trust-grid reveal">
        {BADGES.map((b) => (
          <div className="trust-item" key={b.title}>
            <span className="trust-icon">{b.icon}</span>
            <span className="trust-text">
              <strong>{b.title}</strong>
              <em>{b.sub}</em>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------- product grid ------------------------------ */

const PRODUCTS = [
  {
    img: '/assets/engine-v8-clean.jpg',
    title: 'Engines',
    copy: 'Complete OEM gas and diesel engines — compression-tested, leak-checked, and certified A-Grade before they ever reach a box.',
  },
  {
    img: '/assets/transmission-clean.jpg',
    title: 'Transmissions',
    copy: 'Automatics, CVTs, and manuals with verified shift performance. Matched precisely to your VIN so fitment is never a gamble.',
  },
  {
    img: '/assets/rotor-clean.jpg',
    title: 'Brake Components',
    copy: 'OEM rotors and calipers that meet factory spec — the stopping power your vehicle was engineered for, nothing less.',
  },
]

const VALUES = [
  {
    img: '/assets/icon-check.jpg',
    title: 'Premium Quality',
    copy: 'Only the top 5% of sourced parts earn the A-Grade mark.',
  },
  {
    img: '/assets/icon-gear.jpg',
    title: 'Perfect Fit',
    copy: 'VIN-matched to your exact drivetrain and trim.',
  },
  {
    img: '/assets/logo-mark.jpg',
    title: 'Max Performance',
    copy: 'Factory output, restored — no compromises.',
  },
  {
    img: '/assets/icon-shield.jpg',
    title: 'Reliable & Durable',
    copy: 'Tested, certified, and warranted for a full year.',
  },
]

export function ProductGrid() {
  return (
    <section className="section products" id="parts">
      <div className="wrap">
        <div className="reveal">
          <p className="eyebrow">Inventory</p>
          <h2 className="h2">
            Quality parts. <span className="accent">Peak performance.</span>
          </h2>
          <p className="lead">
            Every unit is a genuine OEM part pulled from a verified donor, inspected point by
            point, and certified before it's listed. If it doesn't pass, it doesn't ship.
          </p>
        </div>

        <div className="product-cards">
          {PRODUCTS.map((p) => (
            <article className="product-card reveal" key={p.title}>
              <div className="product-img">
                <img src={p.img} alt={p.title} loading="lazy" />
              </div>
              <div className="product-body">
                <h3>{p.title}</h3>
                <p>{p.copy}</p>
                <a href="#quote" className="product-link">
                  Request a quote
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 12h14m-6-6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </div>
            </article>
          ))}
        </div>

        <div className="value-grid">
          {VALUES.map((v) => (
            <div className="value-tile reveal" key={v.title}>
              <img src={v.img} alt="" loading="lazy" />
              <h4>{v.title}</h4>
              <p>{v.copy}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------- lineup band ------------------------------- */

export function LineupBand() {
  return (
    <section className="lineup" aria-label="Engines for every major brand">
      <img src="/assets/engine-lineup.jpg" alt="" loading="lazy" className="lineup-img" />
      <div className="lineup-scrim" />
      <div className="wrap lineup-copy reveal">
        <h2 className="h2">
          Every engine. <span className="accent">Every brand.</span>
        </h2>
        <p className="lineup-makes">Ford · Toyota · Honda · BMW · Chevy — and the rest of the road.</p>
      </div>
    </section>
  )
}

/* --------------------------------- warranty -------------------------------- */

export function Warranty() {
  return (
    <section className="section warranty" id="warranty">
      <div className="wrap warranty-grid">
        <div className="warranty-img reveal">
          <img src="/assets/warranty-hangtag.jpg" alt="Vertex 1-year warranty tag attached to a certified part" loading="lazy" />
        </div>
        <div className="warranty-copy reveal">
          <p className="eyebrow">Warranty</p>
          <h2 className="h2">
            1 year. <span className="accent">Zero excuses.</span>
          </h2>
          <p className="lead">
            Every part leaves our warehouse tested, certified, and tagged. If anything falls
            short within the first year, we make it right — replacement or refund, no
            interrogation.
          </p>
          <ul className="warranty-list">
            <li>
              <strong>12-month warranty</strong>
              <span>on every engine and transmission, from day one.</span>
            </li>
            <li>
              <strong>45-day returns</strong>
              <span>zero questions, zero stress, zero risk.</span>
            </li>
            <li>
              <strong>Certified before shipping</strong>
              <span>a part only ships after it passes every check.</span>
            </li>
          </ul>
          <a href="#quote" className="btn btn-ghost">Price my part</a>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------- packaging -------------------------------- */

const STEPS = [
  { n: '01', title: 'Tell us your vehicle', copy: 'Year, make, model — or just the VIN.' },
  { n: '02', title: 'We match and certify', copy: 'Your exact part, tested and tagged A-Grade.' },
  { n: '03', title: 'Delivered in 24–48 hrs', copy: 'Insured, tracked, and professionally packed.' },
]

export function Packaging() {
  return (
    <section className="section packaging" id="delivery">
      <div className="wrap">
        <div className="reveal">
          <p className="eyebrow">Delivery</p>
          <h2 className="h2">
            Packed. Sealed. <span className="accent">At your door.</span>
          </h2>
          <p className="lead">
            What arrives isn't a loose part on a pallet. It's a certified component, foam-set
            in a branded, bar-coded case — insured and tracked from our floor to your driveway.
          </p>
        </div>

        <div className="packaging-grid">
          <figure className="pack-img pack-main reveal">
            <img src="/assets/box-open-part.jpg" alt="Certified alternator foam-set inside a branded Vertex case" loading="lazy" />
          </figure>
          <figure className="pack-img reveal">
            <img src="/assets/box-stopwatch.jpg" alt="Stopwatch beside a sealed Vertex shipping box — the 24 to 48 hour promise" loading="lazy" />
          </figure>
          <figure className="pack-img reveal">
            <img src="/assets/boxes-branded.jpg" alt="Vertex Auto Supply branded shipping boxes, sealed and labeled" loading="lazy" />
          </figure>
        </div>

        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.n} className="reveal">
              <span className="step-n">{s.n}</span>
              <div>
                <h4>{s.title}</h4>
                <p>{s.copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------------------------------- footer --------------------------------- */

export function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="wrap">
        <div className="footer-top reveal">
          <h2 className="footer-tagline">
            We don't sell parts.
            <br />
            <span className="accent">We restore confidence.</span>
          </h2>
          <div className="footer-cta">
            <a className="btn btn-primary" href="tel:+13322506823">
              Call +1 (332) 250-6823
            </a>
            <a className="btn btn-ghost" href="#quote">Get my quote</a>
          </div>
        </div>

        <div className="footer-cols">
          <div className="footer-brand">
            <img src="/assets/logo-mark.jpg" alt="" width={44} height={44} />
            <div>
              <strong>VERTEX</strong>
              <em>AUTO SUPPLY</em>
            </div>
          </div>
          <div className="footer-contact">
            <a href="tel:+13322506823">+1 (332) 250-6823</a>
            <a href="mailto:info@vertexautosupply.com">info@vertexautosupply.com</a>
            <a href="mailto:sales@vertexautosupply.com">sales@vertexautosupply.com</a>
          </div>
          <p className="footer-blurb">
            A-Grade certified used OEM engines and transmissions for American car owners,
            repair shops, and mechanics. 30% below market. Delivered nationwide in 24–48 hours.
          </p>
        </div>

        <div className="footer-base">
          <span>© {new Date().getFullYear()} Vertex Auto Supply · vertexautosupply.com</span>
          <span>A-Grade OEM Certified · Fast 24–48hr Shipping · 1-Year Warranty · Trusted by 1000+ Customers</span>
        </div>
      </div>
    </footer>
  )
}
