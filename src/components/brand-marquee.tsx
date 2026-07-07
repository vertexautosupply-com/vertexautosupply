import { BRANDS, type Brand } from '@/lib/brands'
import { cn } from '@/lib/utils'

function BrandChip({ brand }: { brand: Brand }) {
  return (
    <div className="flex h-16 shrink-0 items-center gap-3 rounded-xl border border-border bg-[rgba(10,22,40,0.55)] px-5 transition-colors hover:border-[rgba(96,165,250,0.4)]">
      {brand.icon ? (
        <svg
          viewBox="0 0 24 24"
          role="img"
          aria-hidden="true"
          className="size-7 shrink-0 fill-white/80"
        >
          <path d={brand.icon.path} />
        </svg>
      ) : (
        <span aria-hidden="true" className="font-display text-lg font-extrabold uppercase tracking-[0.18em] text-white/80">
          {brand.name}
        </span>
      )}
      {brand.icon && <span className="text-sm font-medium text-white/55">{brand.name}</span>}
    </div>
  )
}

function MarqueeRow({ brands, reverse }: { brands: Brand[]; reverse?: boolean }) {
  return (
    <div
      className="group flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]"
    >
      <div
        className={cn(
          'flex w-max gap-3 pr-3 group-hover:[animation-play-state:paused] motion-reduce:animate-none',
          reverse ? 'animate-marquee-reverse' : 'animate-marquee',
        )}
      >
        {[...brands, ...brands].map((b, i) => (
          <BrandChip key={`${b.name}-${i}`} brand={b} />
        ))}
      </div>
    </div>
  )
}

/**
 * Marquee-style dual-row brand carousel ("integration-hero" pattern).
 * Compatibility framing only — no partnership or endorsement claims.
 */
export function BrandMarquee() {
  const mid = Math.ceil(BRANDS.length / 2)
  const rowA = BRANDS.slice(0, mid)
  const rowB = BRANDS.slice(mid)

  return (
    <section aria-label="Makes we source parts for" className="border-y border-border bg-[rgba(10,22,40,0.25)] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="reveal mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">Coverage</p>
          <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
            Parts sourced for <span className="text-accent">these makes</span>
          </h2>
          <p className="mt-4 text-[15px] font-light leading-relaxed text-white/60">
            Genuine OEM engines and transmissions, pulled from verified donors and certified A-Grade — for the
            brands Americans actually drive. If yours isn&apos;t here, call us; it&apos;s probably in the warehouse
            anyway.
          </p>
        </div>
      </div>

      <div className="reveal mt-10 flex flex-col gap-3 sm:mt-12">
        <MarqueeRow brands={rowA} />
        <MarqueeRow brands={rowB} reverse />
      </div>

      <p className="mx-auto mt-8 max-w-3xl px-4 text-center text-[11px] leading-relaxed text-white/30">
        Manufacturer names and logos are used for fitment identification only. Vertex Auto Supply is an independent
        parts supplier and is not affiliated with, sponsored by, or endorsed by any vehicle manufacturer.
      </p>
    </section>
  )
}
