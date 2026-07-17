/**
 * Browser-only lead notifications — fire directly from the visitor's browser the
 * instant the form is submitted, with NO backend involved. This is deliberate:
 * the site can deploy as a plain static bundle and still deliver instant lead
 * alerts, whether or not any Node.js server is running.
 *
 * ⚠ INTENTIONAL TRADEOFF: the Telegram bot token and the EmailJS public key
 * below ship inside the public JS bundle — this is unavoidable for a pure
 * browser approach, and is an accepted design choice here. The realistic worst
 * case is someone spamming through the bot or burning the EmailJS free quota —
 * NOT access to the Gmail inbox, the website, or any account. If spam ever shows
 * up through the bot, regenerate the token in @BotFather and paste the new one
 * into TELEGRAM_BOT_TOKEN below.
 *
 * Both channels fire in parallel and never throw — a notification failure must
 * never affect the customer's quote/confirmation experience.
 */

// --- Telegram (https://core.telegram.org/bots/api) ---
const TELEGRAM_BOT_TOKEN = '8994249710:AAFzurAVQu8GgoInQ4Fy7CghrAxxRKfN2Bs'
const TELEGRAM_CHAT_ID = '1845328978'

// --- EmailJS browser send (https://www.emailjs.com/docs/rest-api/send/) ---
// The destination inbox (vertexautosupply@gmail.com) is configured on the
// EmailJS *template* itself; here we only supply the template variables.
const EMAILJS_PUBLIC_KEY = 'ySlgiS4dzeNsT4d19'
const EMAILJS_SERVICE_ID = 'service_yx2lt68'
const EMAILJS_TEMPLATE_ID = 'qkyvaai'

export interface LeadNotice {
  name: string
  phone: string
  email: string
  part: string
  year: string
  make: string
  model: string
  vin: string
  quoteLow?: number
  quoteHigh?: number
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
  }
}

const money = (n?: number) =>
  typeof n === 'number' && Number.isFinite(n) ? `$${n.toLocaleString('en-US')}` : '—'

/** Every submitted field as clearly-labeled lines — shared by both channels. */
function buildLines(lead: LeadNotice): string {
  const vehicle = [lead.year, lead.make, lead.model].filter(Boolean).join(' ') || '—'
  const quote =
    lead.quoteLow || lead.quoteHigh ? `${money(lead.quoteLow)} – ${money(lead.quoteHigh)}` : 'Not shown'
  return [
    `Name: ${lead.name || '—'}`,
    `Phone: ${lead.phone || '—'}`,
    `Email: ${lead.email || '—'}`,
    `Part requested: ${lead.part || '—'}`,
    `Vehicle: ${vehicle}`,
    `VIN: ${lead.vin || '—'}`,
    `Quote shown: ${quote}`,
  ].join('\n')
}

const TIMEOUT_MS = 8000

function timedSignal(): { signal: AbortSignal; clear: () => void } {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  return { signal: ctl.signal, clear: () => clearTimeout(t) }
}

/**
 * Telegram sendMessage. Sent as x-www-form-urlencoded (a CORS "simple request")
 * so there's no preflight to depend on; Telegram returns Access-Control-Allow-
 * Origin: * so the browser call succeeds cross-origin.
 */
async function sendTelegram(lead: LeadNotice): Promise<boolean> {
  const { signal, clear } = timedSignal()
  try {
    const text = `🔔 NEW VERTEX LEAD\n\n${buildLines(lead)}\n\nCall them back fast.`
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      body: new URLSearchParams({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        disable_web_page_preview: 'true',
      }),
      keepalive: true,
      signal,
    })
    return res.ok
  } catch {
    return false
  } finally {
    clear()
  }
}

/** EmailJS REST send — JSON body; EmailJS supports browser CORS/preflight. */
async function sendEmail(lead: LeadNotice): Promise<boolean> {
  const { signal, clear } = timedSignal()
  try {
    const message = `New quote lead from vertexautosupply.com\n\n${buildLines(lead)}`
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: {
          // Map to the template's {{name}}, {{email}}, {{message}} variables.
          name: lead.name || 'Website lead',
          email: lead.email || 'vertexautosupply@gmail.com',
          message,
        },
      }),
      keepalive: true,
      signal,
    })
    return res.ok
  } catch {
    return false
  } finally {
    clear()
  }
}

/**
 * Fire both notification channels in parallel. Fire-and-forget: returns
 * immediately, never throws, and never blocks the customer's flow.
 */
export function notifyLead(lead: LeadNotice): void {
  // GTM signal — pushed synchronously FIRST so it fires on every successful
  // submit, independent of whether the Telegram/EmailJS sends below succeed or
  // fail. GTM's "form_submit_success" trigger listens for this dataLayer event.
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event: 'form_submit_success' })

  void Promise.allSettled([sendTelegram(lead), sendEmail(lead)]).then((results) => {
    const [tg, em] = results
    if (tg.status === 'fulfilled' && !tg.value) console.warn('[notify] telegram: send returned not-ok')
    if (em.status === 'fulfilled' && !em.value) console.warn('[notify] email: send returned not-ok')
  })
}
