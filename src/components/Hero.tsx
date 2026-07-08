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
          src="/assets/hero-truck-fallback.webp"
          alt=""
          fetchPriority="high"
          width={1024}
          height={1043}
          className="h-full w-full object-cover object-[62%_38%] opacity-60"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,16,0.9)_0%,rgba(5,8,16,0.62)_35%,rgba(5,8,16,0.78)_70%,#050810_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,8,16,0.78)_0%,rgba(5,8,16,0.25)_55%,rgba(5,8,16,0.65)_100%)]" />
        <div className="texture-lines absolute inset-0" />
      </div>

      {/*
        Mobile-first: single column, source order = compact headline → form → supporting copy.
        This puts the quote form in the initial viewport on a phone with no scroll.
        Desktop (lg): explicit grid placement restores the 2-col layout (copy stacked
        in col 1, form spanning col 2) with no markup duplication.
      */}
      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-20 sm:px-6 sm:pt-28 lg:px-8 lg:pb-20 lg:pt-32">
        <div className="grid grid-cols-1 gap-y-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(360px,440px)] lg:gap-x-14 lg:gap-y-8">
          {/* headline block — col 1 / row 1 on desktop */}
          <div className="lg:col-start-1 lg:row-start-1 lg:pt-8">
            <Badge variant="outline" className="mb-4 sm:mb-5">
              <span className="size-1.5 animate-pulse rounded-full bg-accent shadow-[0_0_8px_#60a5fa]" />
              Shipping nationwide · insured &amp; tracked
            </Badge>

            <h1 className="font-display text-[27px] font-extrabold uppercase leading-[1.02] tracking-wide min-[420px]:text-[32px] sm:text-6xl lg:text-7xl">
              <span className="block">Used OEM engines &amp; transmissions.</span>
              <span className="mt-1.5 block bg-gradient-to-r from-primary via-accent to-[#b6d6ff] bg-clip-text text-transparent sm:mt-2">
                Certified. 30% below market.
              </span>
            </h1>

            {/* full supporting paragraph shows in-column on desktop only */}
            <p className="mt-5 hidden max-w-[52ch] text-lg font-light leading-relaxed text-white/70 lg:block">
              Every unit is a genuine OEM part — tested, certified A-Grade, and delivered anywhere in the U.S. in
              24–48 hours. Tell us your vehicle and see your price instantly.
            </p>
          </div>

          {/* quote form — col 2, spans both rows on desktop; second in source order on mobile */}
          <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-start">
            <QuoteForm />
          </div>

          {/* supporting copy + trust chips — col 1 / row 2 on desktop; below form on mobile */}
          <div className="lg:col-start-1 lg:row-start-2">
            <p className="max-w-[52ch] text-[15px] font-light leading-relaxed text-white/70 lg:hidden">
              Every unit is a genuine OEM part — tested, certified A-Grade, and delivered anywhere in the U.S. in
              24–48 hours.
            </p>

            <ul className="mt-5 grid max-w-xl grid-cols-2 gap-2.5 lg:mt-0">
              {TRUST_CHIPS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2.5 rounded-lg border border-border bg-[rgba(10,22,40,0.5)] px-3 py-2.5 text-[12.5px] font-medium text-white/80 backdrop-blur-sm sm:px-3.5 sm:text-[13px]"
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
        </div>
      </div>
    </section>
  )
}
