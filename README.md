# 🛡️ ScamShield: Is this a scam?

**Live app: https://scam-shield-nine-flame.vercel.app/**

*PromptWars x Quad Bengaluru · Fraud Shield challenge*

Scams in India now use fake police, fake banks and AI-cloned voices. The victims are often elderly parents, first-time smartphone users, students and job seekers, and they are **scared and rushed** while it is happening.

ScamShield helps them **spot the scam and stop it before any money or data is lost.** You paste, speak or screenshot a suspicious message, and you get one clear answer and exactly what to do next.

## Features

| Feature | Why it matters |
|---|---|
| **📩 Check a message:** paste, speak or upload a screenshot of any SMS, WhatsApp message or what a caller said | Covers KYC, courier, digital arrest, job, investment, electricity bill, lottery and relative-in-trouble scams |
| **Instant verdict:** 🚨 SCAM / ⚠️ BE CAREFUL / ✅ Looks OK, with a risk score from 0 to 100 | One clear answer, no jargon |
| **Two-layer detection:** an offline rule engine answers instantly, then **Google Gemini** gives a deeper analysis | Still works on a bad network or if the AI is down. The AI cannot downgrade a strong scam signal |
| **📞 "I'm on a call now" mode:** 5 big YES/NO questions, read aloud | Built for the moment of panic. Any YES shows a full-screen **HANG UP NOW** |
| **Plain-language actions:** "Do this now" and "Never do this" lists | Tells people exactly what to do next |
| **🔊 Read aloud** and **📤 Ask family on WhatsApp** | Helps low-literacy users, and breaks the scammer's "don't tell anyone" isolation |
| **One-tap 1930** Cyber Crime Helpline, plus links to [cybercrime.gov.in](https://cybercrime.gov.in) and [Sanchar Saathi](https://sancharsaathi.gov.in) | The sooner a fraud is reported, the better the chance of freezing the money |
| **Installable app (PWA)** | Add it to the home screen. It opens full screen and works offline with the rule engine |

## How it works

```
Browser (public/index.html)
  ├─ Offline rule engine ──► instant verdict, shown at once
  └─ POST /api/analyze ──► server (api/analyze.js or server.js)
                              └─ lib/scamshield.js ──► Google Gemini (JSON output)
                                                      └─ deeper verdict, red flags and actions
```

- The Gemini API key stays on the server and never reaches the browser.
- The default model is `gemini-3.5-flash-lite`. If it is retired or overloaded, the server falls back to `gemini-flash-lite-latest` automatically.
- Gemini calls time out after 25 seconds, so the app always keeps its instant offline answer.

## Tech stack

- **Google Gemini API** for scam classification and advice (text and screenshots)
- **Node.js 18+** with zero npm dependencies
- **A single accessible HTML page:** large text, big buttons, mobile first, and the Web Speech API for voice input and read-aloud
- **Vercel** for hosting: static files in `public/` plus serverless functions in `api/`

## Project layout

| Path | What it is |
|---|---|
| `public/` | The app: `index.html`, PWA manifest, service worker, icons |
| `lib/scamshield.js` | Shared Gemini logic: prompt, model fallback, request checks |
| `api/analyze.js` | `POST /api/analyze` as a Vercel serverless function |
| `api/health.js` | Health check, served at `/healthz` |
| `server.js` | Local server: serves `public/` and `/api/analyze` on your PC and Wi-Fi |
| `scripts/make-cert.js` | Makes a self-signed HTTPS certificate for your Wi-Fi IP, so the phone microphone works |
| `start.cmd` | Windows shortcut that starts the local server |
| `vercel.json` | Vercel settings: output folder, function timeout, headers |

## API

`POST /api/analyze` with a JSON body:

```json
{ "text": "Your SBI KYC expired. Click http://sbi-kyc.xyz and share OTP or your account will be blocked today" }
```

Example response (shortened):

```json
{
  "source": "gemini",
  "verdict": "SCAM",
  "risk_score": 95,
  "scam_type": "Bank KYC Scam",
  "summary": "Scammers are lying that your bank account is blocked to steal your money.",
  "red_flags": ["Fake website link instead of official bank app", "Threat that your bank account will be blocked", "Asking for your secret OTP"],
  "do_now": ["Delete the message immediately", "Call 1930 (Cyber Crime Helpline)", "..."]
}
```

## Run locally

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install with npm.

1. Create a `.env` file in the project folder. Get a key at https://aistudio.google.com/apikey.
   ```
   GEMINI_API_KEY=your_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=8080
   ```
2. Start the server:
   ```bash
   npm start
   ```
   On Windows you can also double-click `start.cmd`.
3. Open http://localhost:8080.

Without a key, the app still works using only the offline rule engine.

**To open it on a phone on the same Wi-Fi**, use the Wi-Fi address the terminal prints, for example `http://192.168.x.x:8080`. The first time, Windows asks whether to let Node.js through the firewall: allow **Private networks**. The phone microphone only works over HTTPS: run `npm run cert` once (and again if your Wi-Fi IP changes), then open the `https://...:8443` address.

## Deploy to Vercel

1. Fork or push this repo to GitHub, then **Import** it at https://vercel.com/new.
2. Under *Environment Variables*, add `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-3.5-flash-lite`).
3. Click **Deploy**. No build settings are needed: `vercel.json` sets them.

Every push to `main` redeploys the site. To check a deployment, open `/healthz`: it should show `ok`.

## Disclaimer

ScamShield gives guidance, not a guarantee. When in doubt, hang up and call back on a number you already know. If you have lost money, call **1930** or report at [cybercrime.gov.in](https://cybercrime.gov.in) right away.

## License

MIT
