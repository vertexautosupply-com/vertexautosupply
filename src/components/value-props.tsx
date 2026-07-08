const MOMENTS = [
  {
    stat: '24–48',
    unit: 'hrs',
    title: 'On your doorstep, nationwide',
    copy: 'Your part leaves our Lindenhurst warehouse the day your order is confirmed. Anywhere in the lower 48, it lands in 24–48 hours — insured, tracked, and professionally crated.',
    img: '/assets/box-stopwatch.webp',
    alt: 'Stopwatch beside a sealed Vertex Auto Supply shipping box, illustrating 24–48 hour delivery',
  },
  {
    stat: '1',
    unit: 'year',
    title: 'Zero-excuses warranty',
    copy: 'Every engine and transmission ships with a full 12-month warranty. If it fails, we replace it or refund it — no interrogation, no fine-print gymnastics.',
    img: '/assets/warranty-hangtag.webp',
    alt: 'Vertex Auto Supply 1-year warranty hang tag attached to a certified OEM part',
  },
  {
    stat: '45',
    unit: 'days',
    title: 'Return it. Zero questions.',
    copy: 'Plans change, diagnoses change. You have 45 days to send any part back — unused or pulled back out — for a full refund.',
    img: '/assets/box-open-part.webp',
    alt: 'Certified used OEM part foam-set inside a branded Vertex case with inspection certificate',
  },
  {
    stat: 'A',
    unit: 'grade',
    title: 'OEM sourcing, top tier only',
    copy: 'We buy genuine OEM units from verified donors, then compression-test, leak-check, and certify each one. Only the top tier earns the A-Grade tag — the rest never make our shelves.',
    img: '/assets/engine-v8-clean.webp',
    alt: 'A-Grade certified used OEM V8 engine on a black background',
  },
]

export function ValueProps() {
  return (
    <section id="guarantees" aria-label="Our guarantees" className="relative scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="reveal max-w-2xl">
          <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            <span className="h-px w-7 bg-gradient-to-r from-transparent to-accent" />
            Why buyers trust Vertex
          </p>
          <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            Four <span className="text-accent">promises.</span>
          </h2>
          <p className="mt-4 text-[15px] font-light leading-relaxed text-white/60">
            Delivery this fast, a warranty this long, and returns this easy simply don&apos;t exist together
            anywhere else in the used-parts market. At Vertex, all four come standard — on every single order.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:mt-14 sm:grid-cols-2">
          {MOMENTS.map((m) => (
            <article
              key={m.title}
              className="reveal group overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-[rgba(96,165,250,0.35)] hover:shadow-[0_28px_70px_rgba(37,99,235,0.18)]"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#05070d]">
                <img
                  src={m.img}
                  alt={m.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(10,22,40,0.9)_100%)]" />
                <p className="absolute bottom-4 left-5 font-display text-5xl font-extrabold leading-none tracking-wide">
                  {m.stat}
                  <span className="ml-1 text-[0.45em] font-bold uppercase text-accent">{m.unit}</span>
                </p>
              </div>
              <div className="p-5 sm:p-6">
                <h3 className="font-display text-xl font-bold uppercase tracking-wider">{m.title}</h3>
                <p className="mt-2.5 text-sm font-light leading-relaxed text-white/65">{m.copy}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
