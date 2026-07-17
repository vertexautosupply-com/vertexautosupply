# Deploying Vertex Auto Supply

This site has **two pieces**:

| Piece | What it is | Where it can run |
| --- | --- | --- |
| **Frontend** | The landing page — static HTML/CSS/JS built by Vite into `dist/` | Any host, incl. plain shared hosting |
| **Backend** | Node server (`server/quote-server.mjs`) — the instant-quote engine, the lead-capture endpoint, and the password-protected `/admin` leads dashboard | **A Node-capable host only** (VPS or Node app hosting) |

> ⚠️ **The backend cannot run on Hostinger's plain shared/cPanel hosting** — that only serves static files. The quote engine, lead storage, and admin view need Node. See the two options below.

The frontend talks to the backend over `/api/*`. The simplest, most reliable setup is to let the **Node server serve the built site too**, so everything is one origin with no CORS and no second host to manage. That's Option A, and it's recommended.

---

## Option A — One Node host serves everything (recommended)

Runs the whole thing (site + quote API + lead admin) as a single Node process. Works on: **Hostinger VPS / Hostinger Node.js hosting**, Render, Railway, Fly.io, or any VPS.

### 1. Get the code on the server
Push this repo to GitHub, then on the host either connect the GitHub repo (Render/Railway) or `git clone` it (VPS).

```bash
git clone https://github.com/<you>/vertex-auto-supply.git
cd vertex-auto-supply
npm ci
```

### 2. Configure secrets
```bash
cp .env.example .env
# edit .env → set a strong ADMIN_USER / ADMIN_PASS
```

### 3. Build the site and start the server
```bash
npm run build      # produces dist/
npm start          # serves dist/ AND the API on $PORT (default 8787)
```
`npm run serve` does both in one command. On a VPS, keep it alive with **pm2**:
```bash
npm i -g pm2
pm2 start "npm start" --name vertex
pm2 save && pm2 startup
```

- **Render / Railway:** Build command `npm run build` · Start command `npm start`. Add `ADMIN_USER` / `ADMIN_PASS` as environment variables in the dashboard. They inject `PORT` automatically.
- **Hostinger VPS:** point your domain at the VPS, run the app with pm2 on port 8787, and put nginx (or Hostinger's proxy) in front to forward ports 80/443 → 8787. Add HTTPS via Let's Encrypt.

Your site is now at `https://vertexautosupply.com`, the API at `/api/*`, and leads at `https://vertexautosupply.com/admin`.

---

## Option B — Static frontend on shared hosting + backend on a Node host

Use this only if you specifically want the landing page on Hostinger shared hosting and are willing to run the backend elsewhere.

### 1. Deploy the backend (Node host)
Same as Option A steps 1–3 on a Node host (Render/Railway/VPS). Note its public URL, e.g. `https://vertex-api.onrender.com`. The Node process still serves `/api/*` and `/admin`; it just won't be the site's main domain.

### 2. Build the frontend pointed at that backend
On your machine:
```bash
# tells the frontend where the API lives (different origin)
VITE_API_BASE=https://vertex-api.onrender.com npm run build
```
Because the API is now cross-origin, the backend already sends the needed CORS headers for `/api/quote` and `/api/lead`.

### 3. Upload the static site
Upload the **contents of `dist/`** to your shared host's `public_html/` (Hostinger File Manager or FTP). Add this rewrite so the hash-routed pages and refreshes work — create `public_html/.htaccess`:
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

The admin dashboard lives on the **backend** host in this setup: `https://vertex-api.onrender.com/admin`.

---

## Viewing your leads

Every quote submission is stored server-side (never in the browser). To see them:

- Open **`/admin`** on whichever host runs the Node backend.
- Log in with the `ADMIN_USER` / `ADMIN_PASS` you set in `.env`.
- You'll get a table (newest first): time, name, phone, email, vehicle, part, VIN, and the quote range shown.
- Machine-readable feed for a CRM: **`/api/admin/leads.json`** (same login).

Leads are stored as newline-delimited JSON at `server/.data/leads.jsonl` on the backend host. **Back this file up** (it's the system of record) and keep it off public backups. To graduate to a managed database later, replace the two functions in `server/lib/leads-store.mjs` (`appendLead`, `listLeads`) with a Postgres/MySQL implementation — nothing else needs to change.

---

## Instant lead alerts (Telegram · Email · WhatsApp)

The moment a lead is written to the store, `server/lib/notify.mjs` fires **every configured channel in parallel** — no batching, no cron. Channels are independent: leave one blank and it's skipped; a broken one is logged and never blocks the others or the form. **Leads are always saved to `/admin` regardless.**

Set these in your host's **Environment variables** panel (Hostinger: your Node app → Environment variables), or in `.env` locally. **Never commit real values.**

### 1. Telegram — fastest, free, no approval (do this first)
1. In Telegram, message **@BotFather** → `/newbot` → follow the prompts → copy the **bot token**.
2. Message **@userinfobot** → it replies with your numeric **chat id**.
3. **Send your new bot a message once** — Telegram won't let a bot message you until you've opened the conversation.

| Variable | Value |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | the token from BotFather |
| `TELEGRAM_CHAT_ID` | your numeric chat id |

### 2. Email — transactional
Resend is preferred (HTTP API, good deliverability). Its **free tier — 100/day, 3,000/month — is ample for lead alerts; no paid plan needed.**

| Variable | Value |
| --- | --- |
| `LEAD_NOTIFY_TO` | `vertexautosupply@gmail.com` |
| `RESEND_API_KEY` | API key from [resend.com](https://resend.com) |
| `RESEND_FROM` | *(optional)* defaults to Resend's shared sender, which works with zero DNS setup. To send from your own domain, verify it in Resend first, then set e.g. `Vertex Leads <leads@vertexautosupply.com>`. |

**Fallback:** if `RESEND_API_KEY` is blank but `SMTP_USER` + `SMTP_PASS` are set, the same email goes out over **authenticated Gmail SMTP** instead (needs a [Google App Password](https://myaccount.google.com/apppasswords) and 2-Step Verification). Only one transport is ever used — never both.

### 3. WhatsApp — requires Meta business approval ⚠️
Not active out of the box, and it takes real setup:
1. Create a **Meta Business account** and complete **business verification**.
2. Add **WhatsApp** to a Meta app → get a **permanent access token** and the **phone number ID**.
3. **Submit a message template for approval.** Business-initiated messages outside the 24-hour service window *require an approved template* — plain text sends are rejected by Meta until you have one.

| Variable | Value |
| --- | --- |
| `WHATSAPP_TOKEN` | Meta permanent access token |
| `WHATSAPP_PHONE_ID` | Cloud API phone number ID |
| `WHATSAPP_TO` | destination in E.164, e.g. `13322506823` |

Leave these blank until approval completes; the channel simply stays skipped.

### Verifying
After redeploy, submit a test lead through the form and watch the app logs. Each channel reports its real send time:
```
[notify] telegram: sent in 310ms
[notify] email(resend): sent in 540ms
[notify] skipped: whatsapp (WHATSAPP_TOKEN/... not set)
```
A failure looks like `[notify] telegram: FAILED after 950ms — HTTP 401: ...` and is safe to ignore from the customer's side — their submission still succeeded.

---

## Pushing to GitHub (first time)

```bash
git add -A
git commit -m "Launch build"
git branch -M main
git remote add origin https://github.com/<you>/vertex-auto-supply.git
git push -u origin main
```
`.gitignore` already excludes `node_modules/`, `dist/`, `.env`, and the lead/cache data dirs, so none of that gets published.

---

## Notes / caveats worth knowing

- **Pricing data:** the quote engine samples car-parts.com / RockAuto with a 24h cache and falls back to a rule-based estimator if they're unreachable. Both are currently blocking automated reads, so the estimator is doing the work. Scraping those sites has ToS implications — for scale, swap in a licensed parts-pricing API (isolated in `server/quote-server.mjs`).
- **Reviews** on the page are clearly-labeled placeholders — replace them (or wire a Google reviews feed) before running ads. Don't add review schema until they're real.
- **Google Ads:** add your conversion tracking / gtag snippet to `index.html` before launching campaigns; the privacy policy already discloses ad-measurement cookies.
