/**
 * Instant lead notifications — fired the moment a lead is written to the store
 * (see the /api/lead handler), never batched, never on a timer.
 *
 * Every channel below is:
 *   • CREDENTIAL-GATED — no env vars set → the channel is skipped, not attempted.
 *   • INDEPENDENT — all channels run in PARALLEL via Promise.allSettled, so one
 *     slow/broken channel can never delay or block another.
 *   • NON-THROWING — failures are caught and logged; the submission always
 *     succeeds and the lead is always stored regardless of notification state.
 *
 * Secrets come ONLY from environment variables. Never hardcode a token here —
 * this file is committed to GitHub.
 *
 * ── Channels ────────────────────────────────────────────────────────────────
 * TELEGRAM (fastest, free, no approval):
 *   TELEGRAM_BOT_TOKEN   from @BotFather
 *   TELEGRAM_CHAT_ID     your numeric chat id (from @userinfobot)
 *
 * EMAIL — transactional. Resend is preferred; authenticated Gmail SMTP is used
 * as a fallback only if no Resend key is present. (Both are legitimate; Resend
 * is an HTTP transactional API with better deliverability reporting.)
 *   RESEND_API_KEY       from resend.com  (free tier: 100/day, 3k/month)
 *   RESEND_FROM          e.g. "Vertex Leads <leads@vertexautosupply.com>"
 *                        (defaults to Resend's shared onboarding sender)
 *   LEAD_NOTIFY_TO       destination inbox, e.g. vertexautosupply@gmail.com
 *   -- fallback transport, used only when RESEND_API_KEY is absent --
 *   SMTP_USER / SMTP_PASS (Gmail address + 16-char Google App Password)
 *
 * WHATSAPP (Meta Cloud API) — requires business verification + an APPROVED
 * message template for business-initiated messages outside the 24h service
 * window. Left inactive unless all three vars are set. See DEPLOY.md.
 *   WHATSAPP_TOKEN       Meta permanent access token
 *   WHATSAPP_PHONE_ID    Cloud API phone number ID
 *   WHATSAPP_TO          destination number in E.164, e.g. 13322506823
 */
import nodemailer from 'nodemailer'

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? ''
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID ?? ''

const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
const RESEND_FROM = process.env.RESEND_FROM ?? 'Vertex Leads <onboarding@resend.dev>'

const SMTP_HOST = process.env.SMTP_HOST ?? 'smtp.gmail.com'
const SMTP_PORT = Number(process.env.SMTP_PORT ?? 465)
const SMTP_USER = process.env.SMTP_USER ?? ''
const SMTP_PASS = process.env.SMTP_PASS ?? ''

const LEAD_NOTIFY_TO = process.env.LEAD_NOTIFY_TO ?? SMTP_USER ?? ''

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN ?? ''
const WHATSAPP_PHONE_ID = process.env.WHATSAPP_PHONE_ID ?? ''
const WHATSAPP_TO = process.env.WHATSAPP_TO ?? ''

// Per-channel network ceiling. Generous enough for a cold TLS handshake, short
// enough that a hung channel is reported rather than left dangling.
const SEND_TIMEOUT_MS = 10000

/* ------------------------------- shared shaping ------------------------------- */

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

const money = (n) => (typeof n === 'number' && Number.isFinite(n) ? `$${n.toLocaleString('en-US')}` : null)

/** Every submitted field, in one place, so all channels report identically. */
function leadFields(lead) {
  const vehicle = [lead.year, lead.make, lead.model].filter(Boolean).join(' ')
  const lo = money(lead.quoteLow)
  const hi = money(lead.quoteHigh)
  const quote = lo || hi ? `${lo ?? '—'} – ${hi ?? '—'}` : 'Not shown'
  return [
    ['Name', lead.name || '—'],
    ['Phone', lead.phone || '—'],
    ['Email', lead.email || '—'],
    ['Part', lead.part || '—'],
    ['Vehicle', vehicle || '—'],
    ['VIN', lead.vin || '—'],
    ['Quote shown', quote],
    [
      'Received',
      new Date(lead.receivedAt || Date.now()).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    ],
  ]
}

function subjectFor(lead) {
  const vehicle = [lead.year, lead.make, lead.model].filter(Boolean).join(' ')
  return `New lead: ${lead.name || 'Customer'} — ${lead.part || 'Part'}${vehicle ? ` (${vehicle})` : ''}`
}

/** Plain text — used by Telegram and WhatsApp (no markup = no escaping traps). */
function buildText(lead) {
  return [
    '🔔 NEW VERTEX LEAD',
    '',
    ...leadFields(lead).map(([k, v]) => `${k}: ${v}`),
    '',
    'Call them back fast. All leads: /admin',
  ].join('\n')
}

function buildHtml(lead) {
  const rows = leadFields(lead)
  return `
  <div style="margin:0;padding:24px;background:#050810;font-family:Segoe UI,Arial,sans-serif;color:#e8eefc">
    <div style="max-width:560px;margin:0 auto;background:#0a1628;border:1px solid rgba(96,165,250,0.22);border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#2563eb,#1d4fc4);padding:20px 24px">
        <div style="font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#cfe0ff;font-weight:700">Vertex Auto Supply</div>
        <div style="font-size:22px;font-weight:800;color:#fff;margin-top:4px">🔔 New quote lead</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:15px">
        ${rows
          .map(
            ([k, v], i) => `
        <tr style="background:${i % 2 ? 'rgba(255,255,255,0.02)' : 'transparent'}">
          <td style="padding:11px 24px;color:#8ea6cc;width:130px;vertical-align:top;font-weight:600">${esc(k)}</td>
          <td style="padding:11px 24px;color:#ffffff">${esc(v)}</td>
        </tr>`,
          )
          .join('')}
      </table>
      <div style="padding:18px 24px;border-top:1px solid rgba(96,165,250,0.18)">
        <a href="tel:${esc(String(lead.phone || '').replace(/[^0-9+]/g, ''))}"
           style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:10px">
          Call ${esc(lead.name || 'customer')} now
        </a>
        <div style="margin-top:14px;font-size:12px;color:#6f86ab">Every lead is also saved to your admin dashboard at <b>/admin</b>.</div>
      </div>
    </div>
  </div>`
}

/** fetch with a hard timeout so no channel can hang the dispatcher. */
async function postJson(url, body, headers = {}) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), SEND_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
    const text = await res.text()
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`)
    return text
  } finally {
    clearTimeout(timer)
  }
}

/* --------------------------------- channels --------------------------------- */

async function sendTelegram(lead) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return { skipped: 'TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID not set' }
  await postJson(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    chat_id: TELEGRAM_CHAT_ID,
    text: buildText(lead),
    disable_web_page_preview: true,
  })
  return {}
}

async function sendViaResend(lead) {
  await postJson(
    'https://api.resend.com/emails',
    {
      from: RESEND_FROM,
      to: [LEAD_NOTIFY_TO],
      reply_to: lead.email || undefined,
      subject: subjectFor(lead),
      text: buildText(lead),
      html: buildHtml(lead),
    },
    { authorization: `Bearer ${RESEND_API_KEY}` },
  )
  return { via: 'resend' }
}

let smtpTransport = null
async function sendViaSmtp(lead) {
  if (!smtpTransport) {
    smtpTransport = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  }
  await smtpTransport.sendMail({
    from: `Vertex Leads <${SMTP_USER}>`,
    to: LEAD_NOTIFY_TO,
    replyTo: lead.email || undefined,
    subject: subjectFor(lead),
    text: buildText(lead),
    html: buildHtml(lead),
  })
  return { via: 'smtp' }
}

async function sendEmail(lead) {
  if (!LEAD_NOTIFY_TO) return { skipped: 'LEAD_NOTIFY_TO not set' }
  if (RESEND_API_KEY) return sendViaResend(lead)
  if (SMTP_USER && SMTP_PASS) return sendViaSmtp(lead)
  return { skipped: 'no RESEND_API_KEY and no SMTP_USER/SMTP_PASS' }
}

async function sendWhatsApp(lead) {
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID || !WHATSAPP_TO) {
    return { skipped: 'WHATSAPP_TOKEN/WHATSAPP_PHONE_ID/WHATSAPP_TO not set' }
  }
  // NOTE: business-initiated messages outside the 24h service window require an
  // APPROVED template; a plain text send will be rejected by Meta until then.
  await postJson(
    `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      to: WHATSAPP_TO,
      type: 'text',
      text: { body: buildText(lead) },
    },
    { authorization: `Bearer ${WHATSAPP_TOKEN}` },
  )
  return {}
}

/* -------------------------------- dispatcher -------------------------------- */

async function runChannel(name, fn, lead) {
  const started = Date.now()
  try {
    const out = (await fn(lead)) ?? {}
    const ms = Date.now() - started
    if (out.skipped) return { name, status: 'skipped', reason: out.skipped, ms }
    return { name: out.via ? `${name}(${out.via})` : name, status: 'sent', ms }
  } catch (err) {
    return { name, status: 'failed', ms: Date.now() - started, error: err?.message ?? String(err) }
  }
}

/**
 * Fire every configured channel in parallel. Resolves once all settle; never
 * rejects. Callers may `void` this — the lead is already stored by then.
 */
export async function notifyNewLead(lead) {
  const results = await Promise.all([
    runChannel('telegram', sendTelegram, lead),
    runChannel('email', sendEmail, lead),
    runChannel('whatsapp', sendWhatsApp, lead),
  ])

  for (const r of results) {
    if (r.status === 'sent') console.log(`[notify] ${r.name}: sent in ${r.ms}ms`)
    else if (r.status === 'failed') console.error(`[notify] ${r.name}: FAILED after ${r.ms}ms — ${r.error}`)
  }
  const skipped = results.filter((r) => r.status === 'skipped')
  if (skipped.length === results.length) {
    console.warn(
      `[notify] no channels configured — lead stored only (/admin). Set TELEGRAM_BOT_TOKEN+TELEGRAM_CHAT_ID and/or RESEND_API_KEY to enable alerts.`,
    )
  } else if (skipped.length) {
    console.log(`[notify] skipped: ${skipped.map((s) => `${s.name} (${s.reason})`).join(', ')}`)
  }
  return results
}
