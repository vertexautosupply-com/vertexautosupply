import { StarIcon } from 'lucide-react'

/**
 * ⚠ PLACEHOLDER CONTENT — replace before launch.
 * These are plausible but fictional testimonials so the section can be
 * designed and QA'd. Swap `REVIEWS` for real customer quotes or map a live
 * Google Reviews feed into the same shape; the component needs no changes.
 */
interface Review {
  name: string
  location: string
  vehicle: string
  part: string
  quote: string
  stars: number
}

const REVIEWS: Review[] = [
  {
    name: 'Marcus T.',
    location: 'Charlotte, NC',
    vehicle: '2011 F-150 5.0L',
    part: 'Engine',
    quote:
      'Dealer wanted $7,400. Vertex quoted the range on the spot, engine showed up in two days with the inspection sheet in the crate. Runs like the day the truck was built.',
    stars: 5,
  },
  {
    name: 'Dana R.',
    location: 'Columbus, OH',
    vehicle: '2014 CR-V',
    part: 'Transmission',
    quote:
      "I was bracing for a fight over fitment. They VIN-matched it, my mechanic bolted it in, done. The 1-year warranty is why I picked them — didn't end up needing it.",
    stars: 5,
  },
  {
    name: 'Ray Delgado',
    location: 'Mesa, AZ',
    vehicle: 'Shop owner — Delgado Auto',
    part: 'Repeat buyer',
    quote:
      'We put maybe six of their engines a month into customer cars. Grading is honest, freight is fast, and when one unit smoked they had a replacement moving the same week.',
    stars: 5,
  },
  {
    name: 'Keisha W.',
    location: 'Newark, NJ',
    vehicle: '2009 Accord 2.4L',
    part: 'Engine',
    quote:
      'Called at 9am panicking, had a price range before lunch and the engine that Thursday. Half what the first quote I got was asking.',
    stars: 5,
  },
  {
    name: 'Tom S.',
    location: 'Tampa, FL',
    vehicle: '2016 Silverado',
    part: 'Alternator',
    quote:
      "Small part, same treatment — boxed like it cost four grand, tested tag on it. It's been charging perfectly for eight months.",
    stars: 4,
  },
  {
    name: 'Priya N.',
    location: 'Aurora, IL',
    vehicle: '2013 RAV4',
    part: 'Transmission',
    quote:
      'The 45-day return window sold me. My first unit turned out to be the wrong config for AWD — they swapped it without a restocking fee or a lecture.',
    stars: 5,
  },
]

function Stars({ count }: { count: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <StarIcon
          key={i}
          className={i < count ? 'size-4 fill-accent text-accent' : 'size-4 text-white/15'}
        />
      ))}
    </div>
  )
}

export function Reviews() {
  return (
    <section id="reviews" aria-label="Customer reviews" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="reveal max-w-2xl">
          <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            <span className="h-px w-7 bg-gradient-to-r from-transparent to-accent" />
            Reviews
          </p>
          <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            Drivers and shops <span className="text-accent">that needed it done right</span>
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
          {REVIEWS.map((r) => (
            <figure
              key={r.name}
              className="reveal flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
            >
              <Stars count={r.stars} />
              <blockquote className="text-sm font-light leading-relaxed text-white/75">“{r.quote}”</blockquote>
              <figcaption className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-white/45">{r.location}</p>
                </div>
                <span className="rounded-full border border-[rgba(96,165,250,0.3)] bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-accent">
                  {r.vehicle}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
