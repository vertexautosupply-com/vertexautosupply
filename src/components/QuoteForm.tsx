import { useEffect, useState, type FormEvent } from 'react'
import { decodeVin, fetchMakes, fetchModels, yearOptions } from '../lib/vpic'
import './QuoteForm.css'

type PartType = 'Engine' | 'Transmission'

const PHONE_DISPLAY = '+1 (332) 250-6823'
const PHONE_TEL = 'tel:+13322506823'

export default function QuoteForm() {
  const [part, setPart] = useState<PartType>('Engine')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [year, setYear] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')

  const [makes, setMakes] = useState<string[]>([])
  const [makesError, setMakesError] = useState(false)
  const [models, setModels] = useState<string[]>([])
  const [modelsLoading, setModelsLoading] = useState(false)
  const [modelsError, setModelsError] = useState(false)

  const [showVin, setShowVin] = useState(false)
  const [vin, setVin] = useState('')
  const [vinStatus, setVinStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [vinVehicle, setVinVehicle] = useState('')

  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const years = yearOptions()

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
    setModelsError(false)
    fetchModels(make, year)
      .then((list) => {
        if (cancelled) return
        setModels(list)
        setModelsLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setModelsError(true)
        setModelsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [year, make])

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
        setVinVehicle(`${decoded.year} ${decoded.make} ${decoded.model}`.trim())
        setVinStatus('ok')
      } else {
        setVinStatus('error')
      }
    } catch {
      setVinStatus('error')
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const vehicleKnown = (year && make && model) || (showVin && vinStatus === 'ok')
    if (!name.trim()) return setError('Please add your name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Please add a valid email.')
    if (!vehicleKnown) return setError('Select your vehicle — or decode your VIN.')

    const lead = {
      part,
      name: name.trim(),
      email: email.trim(),
      year,
      make,
      model,
      vin: showVin ? vin.trim().toUpperCase() : '',
      at: new Date().toISOString(),
    }
    // Lead hand-off point: POST `lead` to your CRM/endpoint here.
    const existing = JSON.parse(localStorage.getItem('vertex.leads') ?? '[]') as unknown[]
    existing.push(lead)
    localStorage.setItem('vertex.leads', JSON.stringify(existing))
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="qf qf-done" role="status">
        <img src="/assets/icon-check.jpg" alt="" className="qf-done-icon" />
        <h3>Request received.</h3>
        <p>
          A parts specialist is matching your {part.toLowerCase()} now. Expect a call and a
          written quote — most quotes go out within the hour.
        </p>
        <a className="btn btn-primary qf-call" href={PHONE_TEL}>
          <PhoneIcon /> {PHONE_DISPLAY}
        </a>
        <p className="qf-fine">Prefer email? <a href="mailto:sales@vertexautosupply.com">sales@vertexautosupply.com</a></p>
      </div>
    )
  }

  return (
    <form className="qf" onSubmit={handleSubmit} aria-label="Get a quote">
      <div className="qf-head">
        <h3>Get your exact quote</h3>
        <p>Tested, certified, and priced 30% below market. No obligation.</p>
      </div>

      <fieldset className="qf-part">
        <legend className="qf-label">What do you need?</legend>
        <div className="qf-seg" role="group">
          {(['Engine', 'Transmission'] as const).map((p) => (
            <button
              key={p}
              type="button"
              className={part === p ? 'on' : ''}
              aria-pressed={part === p}
              onClick={() => setPart(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </fieldset>

      {!showVin && (
        <div className="qf-vehicle">
          <div className="qf-row">
            <div className="qf-field">
              <label className="qf-label" htmlFor="qf-year">Year</label>
              <select id="qf-year" value={year} onChange={(e) => { setYear(e.target.value); setModel('') }}>
                <option value="">Year</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="qf-field">
              <label className="qf-label" htmlFor="qf-make">Make</label>
              <select
                id="qf-make"
                value={make}
                onChange={(e) => { setMake(e.target.value); setModel('') }}
                disabled={makes.length === 0}
              >
                <option value="">{makesError ? 'Unavailable' : makes.length ? 'Make' : 'Loading…'}</option>
                {makes.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="qf-field">
            <label className="qf-label" htmlFor="qf-model">Model</label>
            <select
              id="qf-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              disabled={!year || !make || modelsLoading || models.length === 0}
            >
              <option value="">
                {!year || !make
                  ? 'Select year and make first'
                  : modelsLoading
                    ? 'Loading models…'
                    : modelsError
                      ? 'Unavailable — try VIN below'
                      : models.length
                        ? 'Model'
                        : 'No models found'}
              </option>
              {models.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          {makesError && (
            <p className="qf-hint qf-warn">
              Vehicle list unavailable right now — use your VIN below, or call us.
            </p>
          )}
        </div>
      )}

      {showVin && (
        <div className="qf-field">
          <label className="qf-label" htmlFor="qf-vin">VIN</label>
          <div className="qf-vin-row">
            <input
              id="qf-vin"
              value={vin}
              onChange={(e) => { setVin(e.target.value); setVinStatus('idle') }}
              placeholder="17-character VIN"
              maxLength={17}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="qf-decode" onClick={handleVinDecode} disabled={vinStatus === 'loading'}>
              {vinStatus === 'loading' ? 'Decoding…' : 'Decode'}
            </button>
          </div>
          {vinStatus === 'ok' && <p className="qf-hint qf-ok">✓ {vinVehicle}</p>}
          {vinStatus === 'error' && <p className="qf-hint qf-warn">Couldn't decode that VIN — check it and try again.</p>}
        </div>
      )}

      <button type="button" className="qf-toggle" onClick={() => setShowVin((v) => !v)}>
        {showVin ? 'Choose year / make / model instead' : 'Have a VIN? Skip the dropdowns'}
      </button>

      <div className="qf-row">
        <div className="qf-field">
          <label className="qf-label" htmlFor="qf-name">Name</label>
          <input id="qf-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="name" />
        </div>
        <div className="qf-field">
          <label className="qf-label" htmlFor="qf-email">Email</label>
          <input id="qf-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" autoComplete="email" />
        </div>
      </div>

      {error && <p className="qf-hint qf-warn" role="alert">{error}</p>}

      <button type="submit" className="btn btn-primary qf-submit">
        Get my quote
      </button>

      <div className="qf-or"><span>or talk to a specialist</span></div>

      <a className="btn btn-ghost qf-call" href={PHONE_TEL}>
        <PhoneIcon /> {PHONE_DISPLAY}
      </a>

      <p className="qf-fine">
        A-Grade OEM · 1-year warranty · 45-day returns · Delivered in 24–48 hrs
      </p>
    </form>
  )
}

function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"
        fill="currentColor"
      />
    </svg>
  )
}
