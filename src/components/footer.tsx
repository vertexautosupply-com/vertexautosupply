import { MapPinIcon, MailIcon, PhoneIcon, ExternalLinkIcon } from 'lucide-react'

import { BRANDS } from '@/lib/brands'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { PHONE_DISPLAY, PHONE_TEL } from '@/components/navbar'

interface Location {
  label: string
  address: string
  cityLine: string
  lat: number
  lon: number
}

const LOCATIONS: Location[] = [
  {
    label: 'Warehouse',
    address: '200 Bangor Street',
    cityLine: 'Lindenhurst, NY 11757',
    lat: 40.6989,
    lon: -73.3786,
  },
  {
    label: 'Office',
    address: '78 John Miller Way, Suite 326',
    cityLine: 'Kearny, NJ 07032',
    lat: 40.729,
    lon: -74.1173,
  },
]

function MapPopover({ loc }: { loc: Location }) {
  const d = { lon: 0.007, lat: 0.0045 }
  const bbox = `${loc.lon - d.lon},${loc.lat - d.lat},${loc.lon + d.lon},${loc.lat + d.lat}`
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${loc.lat},${loc.lon}`
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loc.address}, ${loc.cityLine}`)}`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="group flex w-full cursor-pointer items-start gap-3 rounded-lg border border-transparent p-2 -m-2 text-left transition-colors hover:border-border hover:bg-[rgba(10,22,40,0.5)]"
        >
          <MapPinIcon className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
              {loc.label}
            </span>
            <span className="mt-1 block text-sm font-light text-white/70 group-hover:text-white">
              {loc.address}
              <br />
              {loc.cityLine}
            </span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-[280px] overflow-hidden p-0">
        {/* compact dark/monochrome map treatment via CSS filters */}
        <div className="h-[170px] overflow-hidden">
          <iframe
            title={`Map — ${loc.label}, ${loc.cityLine}`}
            src={embed}
            loading="lazy"
            className="h-[170px] w-full border-0 [filter:invert(0.88)_grayscale(1)_brightness(0.85)_contrast(1.15)]"
          />
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border px-3.5 py-2.5">
          <p className="text-xs text-white/55">
            {loc.address}, {loc.cityLine}
          </p>
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className="flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:text-white"
          >
            Directions <ExternalLinkIcon className="size-3" />
          </a>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/**
 * Compact hover-to-reveal-name brand row ("hover-brand-logo" pattern).
 * Fitment framing only — see disclaimer below.
 */
function HoverBrandRow() {
  const iconBrands = BRANDS.filter((b) => b.icon).slice(0, 12)
  return (
    <div className="flex flex-wrap items-center gap-1">
      {iconBrands.map((b) => (
        <a
          key={b.name}
          href="#quote"
          aria-label={`Get a quote for a ${b.name} part`}
          className="group relative flex size-11 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(37,99,235,0.15)] focus-visible:bg-[rgba(37,99,235,0.15)]"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-white/40 transition-all duration-200 group-hover:-translate-y-1.5 group-hover:fill-accent group-focus-visible:-translate-y-1.5 group-focus-visible:fill-accent">
            <path d={b.icon!.path} />
          </svg>
          <span className="pointer-events-none absolute bottom-0.5 text-[8px] font-semibold uppercase tracking-wider text-accent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            {b.name}
          </span>
        </a>
      ))}
    </div>
  )
}

export function Footer() {
  return (
    <footer
      id="contact"
      className="relative border-t border-border bg-[radial-gradient(90%_120%_at_50%_130%,rgba(37,99,235,0.14),transparent_60%)] py-14 sm:py-20"
    >
      <div className="texture-lines pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 border-b border-border pb-10 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="font-display max-w-xl text-4xl font-extrabold uppercase leading-[0.95] tracking-wide sm:text-5xl">
            We don&apos;t sell parts.{' '}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              We restore confidence.
            </span>
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="font-semibold">
              <a href={PHONE_TEL}>
                <PhoneIcon className="size-4" /> {PHONE_DISPLAY}
              </a>
            </Button>
            <Button asChild variant="outline" size="lg" className="font-semibold">
              <a href="#quote">Get my quote</a>
            </Button>
          </div>
        </div>

        <div className="grid gap-10 py-10 md:grid-cols-[auto_1fr_auto] md:gap-14">
          <div>
            <div className="flex items-center gap-3">
              <img src="/assets/logo-mark.webp" alt="" width={44} height={44} className="size-11 rounded-lg object-cover" />
              <div className="leading-none">
                <p className="font-display text-[22px] font-extrabold tracking-[0.22em]">VERTEX</p>
                <p className="mt-1 text-[9px] font-semibold tracking-[0.4em] text-accent">AUTO SUPPLY</p>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2.5 text-sm font-light">
              <a href={PHONE_TEL} className="flex items-center gap-2.5 text-white/65 hover:text-accent">
                <PhoneIcon className="size-4 text-accent" /> {PHONE_DISPLAY}
              </a>
              <a href="mailto:sales@vertexautosupply.com" className="flex items-center gap-2.5 text-white/65 hover:text-accent">
                <MailIcon className="size-4 text-accent" /> sales@vertexautosupply.com
              </a>
              <a href="mailto:info@vertexautosupply.com" className="flex items-center gap-2.5 text-white/65 hover:text-accent">
                <MailIcon className="size-4 text-accent" /> info@vertexautosupply.com
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-5 md:px-4">
            {LOCATIONS.map((loc) => (
              <MapPopover key={loc.label} loc={loc} />
            ))}
          </div>

          <div className="max-w-xs">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
              Parts sourced for
            </p>
            <div className="mt-3">
              <HoverBrandRow />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-6 text-[11px] leading-relaxed text-white/35 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p>© {new Date().getFullYear()} Vertex Auto Supply · vertexautosupply.com</p>
            <a href="#/privacy" className="w-fit text-white/45 underline-offset-2 transition-colors hover:text-accent hover:underline">
              Privacy Policy
            </a>
          </div>
          <p className="max-w-lg sm:text-right">
            Savings of about 30% reflect comparison with typical dealer and used-market prices for equivalent OEM
            parts; actual savings vary by part, vehicle, and configuration. Independent supplier of tested, certified
            used OEM parts. Manufacturer names and logos identify part fitment only; no affiliation, sponsorship, or
            endorsement is claimed or implied.
          </p>
        </div>
      </div>
    </footer>
  )
}
