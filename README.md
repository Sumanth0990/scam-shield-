# 🛡️ ScamShield: Is this a scam?

**PromptWars x Quad Bengaluru · Fraud Shield challenge · Stage: _The Hook_**

Scams in India now use fake police, fake banks and AI-cloned voices. The victims are often elderly parents, first-time smartphone users, students and job seekers, and they're **scared and rushed** while it's happening.

ScamShield helps them **spot the scam and stop it before any money or data is lost.**

## What it does

| Feature | Why it matters |
|---|---|
| **📩 Check a message:** paste or *speak* any SMS, WhatsApp message or what a caller said | Works for KYC, courier, digital arrest, job, investment, electricity bill, lottery and relative-in-trouble scams |
| **Instant verdict:** 🚨 SCAM / ⚠️ BE CAREFUL / ✅ Looks OK, with a risk score | One clear answer, no jargon |
| **Two-layer detection:** an offline rule engine answers instantly, then **Google Gemini** gives a deeper analysis | Still works on a bad network or if the AI is down; the AI can't downgrade a strong scam signal |
| **📞 "I'm on a call now" mode:** 5 big YES/NO questions, read aloud | Built for the moment of panic: any YES shows a full-screen **HANG UP NOW** |
| **Plain-English actions:** "Do this now" / "Never do this" | Tells people exactly what to do next |
| **🔊 Read aloud** and **📤 Ask family on WhatsApp** | For low-literacy users, and to break the scammer's "don't tell anyone" isolation |
| **One-tap 1930** Cyber Crime Helpline, plus links to cybercrime.gov.in and Sanchar Saathi | The sooner you report, the better the chance of freezing the money |

## Tech
- **Google Gemini API** (`gemini-3.5-flash-lite` with automatic fallback, JSON output, text + screenshots) for scam classification and advice
- Zero-dependency Node.js server (the API key stays on the server and never reaches the browser)
- A single accessible HTML page: large text, big buttons, mobile first, Web Speech API for voice input and read-aloud
- **Installable app (PWA):** add it to the home screen, opens full screen, works offline with the rule engine
- Deploys to **Vercel** (`api/` serverless function + `public/`) or **Google Cloud Run** (Dockerfile)

## Project layout
| Path | What it is |
|---|---|
| `public/` | The app: `index.html`, PWA manifest, service worker, icons |
| `lib/scamshield.js` | Shared Gemini logic (prompt, model fallback, request checks) |
| `server.js` | Local / Wi-Fi / Docker server: serves `public/` and `/api/analyze` |
| `api/analyze.js` | The same `/api/analyze` as a Vercel serverless function |
| `scripts/make-cert.js` | Makes a self-signed HTTPS certificate for your Wi-Fi IP |

## Run locally (and on your Wi-Fi)
1. Put your key in `.env` (get one at https://aistudio.google.com/apikey):
   ```
   GEMINI_API_KEY=your_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=8080
   ```
2. Optional, needed for the microphone on phones: `npm run cert` (once, and again if your Wi-Fi IP changes)
3. `npm start`. The terminal prints every address, for example:
   ```
   On this PC:        http://localhost:8080
   On your Wi-Fi:     http://192.168.5.54:8080
   On your Wi-Fi (https, mic works): https://192.168.5.54:8443
   ```
4. On a phone **on the same Wi-Fi**, open the Wi-Fi address. The first time, Windows asks whether to let Node.js through the firewall: allow **Private networks**.

Without a key, the app still works using the offline rule engine.

**Install as an app:** on Vercel (real HTTPS), open the site in Chrome, then tap *Install app* (Android) or Share, then *Add to Home Screen* (iPhone).
On the Wi-Fi address, browsers only allow a home-screen shortcut, because the full app install needs a trusted HTTPS certificate.

## Deploy to Vercel
CLI:
```bash
npm i -g vercel
vercel                                   # first time: log in and link the project
vercel env add GEMINI_API_KEY production # paste your key
vercel env add GEMINI_MODEL production   # gemini-3.5-flash-lite
vercel --prod
```
Or push the folder to GitHub, then **Import** it at https://vercel.com/new and add `GEMINI_API_KEY` under *Environment Variables*. No build settings are needed: `vercel.json` sets them.
`.env`, `certs/` and the zip are excluded by `.vercelignore` and are never uploaded.

## Deploy (Cloud Run)
```bash
gcloud run deploy scamshield --source . --region asia-south1 \
  --allow-unauthenticated --set-env-vars GEMINI_API_KEY=your_key
```

## Disclaimer
ScamShield gives guidance, not a guarantee. When in doubt, hang up and call back on a number you already know.
