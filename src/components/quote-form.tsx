import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CheckCircle2Icon, ChevronLeftIcon, Loader2Icon, PhoneIcon, ShieldCheckIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Combobox } from '@/components/ui/combobox'
import { decodeVin, fetchMakes, fetchModels, yearOptions } from '@/lib/vpic'
import { postLead, requestQuote } from '@/lib/quote-client'
import { notifyLead } from '@/lib/notify-browser'
import { formatUsd, type PartType, type PriceRange } from '@/lib/pricing'
import { PHONE_DISPLAY, PHONE_TEL } from '@/components/navbar'

const PARTS: PartType[] = ['Engine', 'Transmission', 'Alternator', 'Starter']

type Stage = 'vehicle' | 'contact' | 'result'

export function QuoteForm() {
  const [stage, setStage] = useState<Stage>('vehicle')

  const [part, setPart] = useState<PartType>('Engine')
  const [year, setYear] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')

  const [makes, setMakes] = useState<string[]>([])
  const [makesError, setMakesError] = useState(false)
  const [models, setModels] = useState<string[]>([])
  const [modelsLoading, setModelsLoading] = useState(false)
  const [modelsFailed, setModelsFailed] = useState(false)
  const [manualModel, setManualModel] = useState(false)

  const [vin, setVin] = useState('')
  const [vinStatus, setVinStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const [error, setError] = useState('')
  const [pricing, setPricing] = useState(false)
  const [quote, setQuote] = useState<PriceRange | null>(null)

  const years = useMemo(() => yearOptions(), [])

  useEffect(() => {
    let cancelled = false
    fetchMakes()
      .then((list) => {
        if (!cancelled) setMakes(list)
      })
      .catch(() => {
        if (!cancelled) setMakesError(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!year || !make) {
      setModels([])
      return
    }
    let cancelled = false
    setModelsLoading(true)
    setModelsFailed(false)
    setManualModel(false)
    fetchModels(make, year)
      .then((list) => {
        if (cancelled) return
        setModels(list)
        setModelsLoading(false)
        // An empty result is either a genuinely rare combo or a slow/failed
        // lookup — either way, offer manual entry immediately rather than
        // leaving the customer stuck on an empty, disabled dropdown.
        if (list.length === 0) {
          setModelsFailed(true)
          setManualModel(true)
        }
      })
      .catch(() => {
        if (cancelled) return
        setModels([])
        setModelsLoading(false)
        setModelsFailed(true)
        setManualModel(true)
      })
    return () => {
      cancelled = true
    }
  }, [year, make])

  const vehicleReady = Boolean(year && make && model)

  async function handleVinDecode() {
    const clean = vin.trim().toUpperCase()
    if (clean.length < 11) {
      setVinStatus('error')
      return
    }
    setVinStatus('loading')
    try {
      const decoded = await decodeVin(clean)
      if (decoded && decoded.make && decoded.year) {
        setYear(decoded.year)
        setMake(decoded.make)
        setModel(decoded.model)
        setVinStatus('ok')
      } else {
        setVinStatus('error')
      }
    } catch {
      setVinStatus('error')
    }
  }

  function toContact(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!vehicleReady) {
      setError('Pick your year, make, and model — or decode your VIN.')
      return
    }
    setStage('contact')
  }

  async function submitLead(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!name.trim()) return setError('Please add your name.')
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) return setError('Please add a 10-digit phone number.')
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('That email doesn’t look right.')

    setPricing(true)
    // Price first so the range travels with the lead for the sales rep's context.
    const range = await requestQuote({ part, year: Number(year), make, model })

    const leadData = {
      part,
      year,
      make,
      model,
      vin: vin.trim().toUpperCase(),
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      quoteLow: range.low,
      quoteHigh: range.high,
    }

    // Instant alerts straight from the browser — no backend required. Fires
    // Telegram + email in parallel so the shop is notified the moment this form
    // is submitted, even on a plain static deployment. Never blocks the reveal.
    notifyLead(leadData)

    // Also attempt a server-side store (harmless no-op if no Node backend is
    // running; becomes the /admin system-of-record if one is ever enabled).
    void postLead(leadData)

    setQuote(range)
    setPricing(false)
    setStage('result')
  }

  return (
    <div
      id="quote"
      className="surface-panel relative scroll-mt-24 rounded-2xl p-5 sm:p-7"
      aria-label="Get an instant quote"
    >
      {stage === 'vehicle' && (
        <form onSubmit={toContact} className="flex flex-col gap-4 sm:gap-5">
          <div>
            <h2 className="font-display text-[24px] font-extrabold uppercase leading-none tracking-wide sm:text-3xl">
              See your price instantly
            </h2>
            <p className="mt-1.5 text-[13px] font-light text-white/60 sm:mt-2 sm:text-sm">
              Real used-market pricing, about 30% below what others charge. No obligation.
            </p>
          </div>

          <fieldset>
            <legend className="mb-2 block text-[10.5px] font-semibold uppercase tracking-[0.22em] text-white/45">
              What do you need?
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {PARTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={part === p}
                  onClick={() => setPart(p)}
                  className={cn(
                    'h-11 rounded-md border text-sm font-medium transition-all cursor-pointer',
                    part === p
                      ? 'border-[rgba(96,165,250,0.6)] bg-gradient-to-b from-[#3b76f0] to-[#1d4fc4] text-white shadow-[0_6px_18px_rgba(37,99,235,0.35)]'
                      : 'border-border bg-[rgba(5,8,16,0.5)] text-white/60 hover:border-[rgba(96,165,250,0.4)] hover:text-white',
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <Label htmlFor="qf-year" className="mb-2">
                Year
              </Label>
              <Combobox
                id="qf-year"
                options={years}
                value={year}
                onChange={(v) => {
                  setYear(v)
                  setModel('')
                }}
                placeholder="Year"
                searchPlaceholder="Type a year…"
              />
            </div>
            <div>
              <Label htmlFor="qf-make" className="mb-2">
                Make
              </Label>
              <Combobox
                id="qf-make"
                options={makes}
                value={make}
                onChange={(v) => {
                  setMake(v)
                  setModel('')
                }}
                placeholder={makesError ? 'Use VIN below' : 'Make'}
                searchPlaceholder="Type a make…"
                loading={makes.length === 0 && !makesError}
                disabled={makesError}
              />
            </div>
            <div className="col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="qf-model" className="mb-0">
                  Model
                </Label>
                {year && make && !modelsLoading && (manualModel ? models.length > 0 : true) && (
                  <button
                    type="button"
                    onClick={() => setManualModel((v) => !v)}
                    className="cursor-pointer text-[11.5px] font-medium text-accent hover:text-white"
                  >
                    {manualModel ? 'Choose from a list instead' : "Can't find it? Type it in"}
                  </button>
                )}
              </div>
              {manualModel ? (
                <Input
                  id="qf-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Accord, F-150, Camry…"
                  autoComplete="off"
                />
              ) : (
                <Combobox
                  id="qf-model"
                  options={models}
                  value={model}
                  onChange={setModel}
                  placeholder={!year || !make ? 'Pick year & make first' : 'Model'}
                  searchPlaceholder="Type a model…"
                  loading={modelsLoading}
                  disabled={!year || !make || models.length === 0}
                />
              )}
              {modelsFailed && (
                <p className="mt-1.5 text-[12px] text-amber-300">
                  Couldn&apos;t load the model list for this vehicle — just type it in above.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/35">
            <span className="h-px flex-1 bg-border" />
            or use your VIN
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Input
              value={vin}
              onChange={(e) => {
                setVin(e.target.value)
                setVinStatus('idle')
              }}
              placeholder="17-character VIN"
              maxLength={17}
              autoComplete="off"
              spellCheck={false}
              className="uppercase tracking-widest"
              aria-label="VIN"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleVinDecode}
              disabled={vinStatus === 'loading'}
              className="h-12 px-4"
            >
              {vinStatus === 'loading' ? <Loader2Icon className="size-4 animate-spin" /> : 'Decode'}
            </Button>
          </div>
          {vinStatus === 'ok' && (
            <p className="-mt-2 flex items-center gap-1.5 text-[13px] text-emerald-300">
              <CheckCircle2Icon className="size-4" /> {year} {make} {model}
            </p>
          )}
          {vinStatus === 'error' && (
            <p className="-mt-2 text-[13px] text-amber-300">Couldn&apos;t decode that VIN — check it and try again.</p>
          )}

          {error && (
            <p role="alert" className="text-[13px] text-amber-300">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="h-13 w-full text-base font-semibold">
            Continue — see my price
          </Button>

          <p className="text-center text-[11.5px] tracking-wide text-white/40">
            A-Grade OEM · 1-year warranty · 45-day returns · 24–48hr delivery
          </p>
        </form>
      )}

      {stage === 'contact' && (
        <form onSubmit={submitLead} className="flex flex-col gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => setStage('vehicle')}
            className="flex w-fit cursor-pointer items-center gap-1 text-[13px] text-white/50 transition-colors hover:text-white"
          >
            <ChevronLeftIcon className="size-4" /> Back
          </button>

          <div>
            <p className="text-[13px] font-medium text-accent">
              {year} {make} {model} · {part}
            </p>
            <h2 className="mt-1 font-display text-[26px] font-extrabold uppercase leading-none tracking-wide sm:text-3xl">
              Where do we send your price?
            </h2>
            <p className="mt-2 text-sm font-light text-white/60">
              Your price shows instantly — and a specialist calls you back within 60 seconds to lock it in.
            </p>
          </div>

          <div>
            <Label htmlFor="qf-name" className="mb-2">
              Name
            </Label>
            <Input
              id="qf-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              autoComplete="name"
            />
          </div>
          <div>
            <Label htmlFor="qf-phone" className="mb-2">
              Phone
            </Label>
            <Input
              id="qf-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 555-0123"
              autoComplete="tel"
              inputMode="tel"
            />
          </div>
          <div>
            <Label htmlFor="qf-email" className="mb-2">
              Email <span className="normal-case tracking-normal text-white/30">(optional)</span>
            </Label>
            <Input
              id="qf-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              autoComplete="email"
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-amber-300">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={pricing} className="h-13 w-full text-base font-semibold">
            {pricing ? (
              <>
                <Loader2Icon className="size-5 animate-spin" /> Pricing your {part.toLowerCase()}…
              </>
            ) : (
              'Get my instant quote'
            )}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-white/40">
            <ShieldCheckIcon className="size-3.5 text-accent" />
            One call from a real specialist. No spam, ever.
          </p>
        </form>
      )}

      {stage === 'result' && quote && (
        <div className="flex flex-col gap-5 text-center" role="status">
          <div>
            <p className="text-[13px] font-medium text-accent">
              {year} {make} {model} · {part}
            </p>
            <h2 className="mt-1 font-display text-[26px] font-extrabold uppercase leading-none tracking-wide sm:text-3xl">
              Your estimated range
            </h2>
          </div>

          {/* pricing story: market baseline → −30% → your price → what you keep */}
          <div className="overflow-hidden rounded-xl border border-[rgba(96,165,250,0.3)]">
            <div className="flex items-center justify-between gap-3 bg-[rgba(5,8,16,0.55)] px-5 py-3.5">
              <span className="text-left text-xs leading-snug text-white/55">
                Typical used-market price
                <span className="block text-[10.5px] text-white/35">same part from other sellers</span>
              </span>
              <span className="whitespace-nowrap text-[15px] font-medium text-white/50 line-through decoration-white/30">
                {formatUsd(quote.retailLow)} – {formatUsd(quote.retailHigh)}
              </span>
            </div>
            <div className="border-y border-[rgba(96,165,250,0.25)] bg-[rgba(37,99,235,0.12)] px-4 py-6">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-accent">
                Your Vertex price — about 30% below market
              </p>
              <p className="mt-3 font-display text-[42px] font-extrabold leading-none tracking-wide sm:text-5xl">
                {formatUsd(quote.low)} – {formatUsd(quote.high)}
              </p>
            </div>
            <p className="bg-[rgba(5,8,16,0.55)] px-5 py-3 text-[13px] font-medium text-emerald-300">
              That&apos;s {formatUsd(quote.retailLow - quote.low)}–{formatUsd(quote.retailHigh - quote.high)} staying
              in your pocket — with the 1-year warranty included.
            </p>
          </div>

          <p className="text-sm font-light leading-relaxed text-white/70">
            {name.split(' ')[0] || 'Thanks'}, you&apos;re on the board. A parts specialist is picking up your{' '}
            {part.toLowerCase()} now and calls{' '}
            <span className="font-medium text-white">{phone}</span> back within 60 seconds to confirm exact fitment
            and lock your final price inside this range.
          </p>

          <Button asChild variant="outline" size="lg" className="h-13 w-full gap-2 text-base font-semibold">
            <a href={PHONE_TEL}>
              <PhoneIcon className="size-4 text-accent" /> Skip the wait — call {PHONE_DISPLAY}
            </a>
          </Button>

          <p className="text-[11px] leading-relaxed text-white/35">
            Range benchmarked against current market listings for comparable used OEM units, with Vertex pricing
            positioned about 30% below. Final quote depends on exact engine/trim configuration and is confirmed by
            phone before any payment.
          </p>
        </div>
      )}
    </div>
  )
}
