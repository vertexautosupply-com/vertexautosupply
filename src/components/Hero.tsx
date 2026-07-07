import { ClockIcon, RotateCcwIcon, ShieldCheckIcon, TruckIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { QuoteForm } from '@/components/quote-form'

const TRUST_CHIPS = [
  { icon: ShieldCheckIcon, label: 'A-Grade OEM certified' },
  { icon: TruckIcon, label: '24–48hr nationwide delivery' },
  { icon: ClockIcon, label: '1-year warranty' },
  { icon: RotateCcwIcon, label: '45-day returns' },
]

export function Hero() {
  return (
    <section aria-label="Get an instant quote on a used OEM engine or transmission" className="relative">
      {/* photographic backdrop, heavily scrimmed for text priority */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <img
          src="/assets/hero-truck-fallback.jpg"
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover object-[62%_38%] opacity-60"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,16,0.88)_0%,rgba(5,8,16,0.62)_35%,rgba(5,8,16,0.78)_70%,#050810_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,8,16,0.75)_0%,rgba(5,8,16,0.25)_55%,rgba(5,8,16,0.65)_100%)]" />
        <div className="texture-lines absolute inset-0" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-24 sm:px-6 sm:pt-32 lg:px-8 lg:pb-20">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(360px,440px)] lg:gap-14">
          <div className="pt-2 lg:pt-10">
            <Badge variant="outline" className="mb-5">
              <span className="size-1.5 animate-pulse rounded-full bg-accent shadow-[0_0_8px_#60a5fa]" />
              Shipping nationwide · insured &amp; tracked
            </Badge>

            <h1 className="font-display text-balance text-[42px] font-extrabold uppercase leading-[0.95] tracking-wide sm:text-6xl lg:text-7xl">
              Used OEM engines &amp; transmissions.{' '}
              <span className="bg-gradient-to-r from-primary via-accent to-[#b6d6ff] bg-clip-text text-transparent">
                Certified. 30% below market.
              </span>
            </h1>

            <p className="mt-5 max-w-[52ch] text-[15px] font-light leading-relaxed text-white/70 sm:text-lg">
              Every unit is a genuine OEM part — tested, certified A-Grade, and delivered anywhere in the U.S. in
              24–48 hours. Tell us your vehicle and see your price range in under 60 seconds.
            </p>

            <ul className="mt-8 grid max-w-xl grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
              {TRUST_CHIPS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2.5 rounded-lg border border-border bg-[rgba(10,22,40,0.5)] px-3.5 py-2.5 text-[13px] font-medium text-white/80 backdrop-blur-sm"
                >
                  <Icon className="size-4 shrink-0 text-accent" />
                  {label}
                </li>
              ))}
            </ul>

            <p className="mt-8 hidden text-xs font-semibold uppercase tracking-[0.28em] text-white/35 lg:block">
              We don&apos;t sell parts. We restore confidence.
            </p>
          </div>

          <QuoteForm />
        </div>
      </div>
    </section>
  )
}
