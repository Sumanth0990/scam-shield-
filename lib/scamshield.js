// Shared ScamShield logic: used by server.js (local / LAN / Docker) and api/analyze.js (Vercel).
// Reads env vars on every call so it works after .env is loaded and on serverless platforms.

const PROMPT = `You are ScamShield, a scam-detection assistant for people in India who are NOT tech-savvy
(elderly parents, first-time smartphone users, students, job seekers). They may be scared and rushed.

Analyse the message / call description below. Common Indian scams: digital arrest (fake police/CBI/ED/customs on video call),
KYC/bank account blocking, courier/parcel with drugs, fake job/task/part-time offers, investment/trading groups,
electricity bill disconnection, lottery/prize, cloned voice of a relative asking for money, fake customer care, OTP/UPI PIN requests,
UPI "collect request" to receive money, APK/screen-sharing app installs (AnyDesk, TeamViewer).

Reply ONLY with JSON in this exact shape:
{
 "verdict": "SCAM" | "SUSPICIOUS" | "LIKELY_SAFE",
 "risk_score": 0-100,
 "scam_type": "short name, e.g. Digital arrest scam",
 "summary": "one simple sentence a grandparent understands",
 "red_flags": ["short plain-English flag", "..."],
 "do_now": ["short action step", "..."],
 "never_do": ["short warning", "..."]
}
Rules: very simple English, max 12 words per list item, max 5 items per list. Be decisive: if money, OTP, PIN, app install,
secrecy, threats or urgency appear, it is at least SUSPICIOUS. Real police never arrest anyone over a video call.
Always include "Call 1930 (Cyber Crime Helpline)" in do_now when verdict is SCAM.

Message / situation:
"""
`;

const HINDI = `\nIMPORTANT: write scam_type, summary, red_flags, do_now and never_do in very simple Hindi (Devanagari script).
Keep the "verdict" value exactly in English (SCAM / SUSPICIOUS / LIKELY_SAFE).`;

const IMG_TYPES = ["image/jpeg", "image/png", "image/webp"];
const FALLBACK_MODEL = "gemini-flash-lite-latest"; // used if the main model is retired or overloaded

const config = () => ({
  apiKey: process.env.GEMINI_API_KEY || "",
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
});

async function analyseWithGemini(text, image, lang, model = config().model) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const msg = (text || "").slice(0, 4000) || "(No text. Read the attached screenshot of the message / chat / call screen.)";
  const parts = [{ text: PROMPT + msg + '\n"""' + (image ? "\nA screenshot is attached: read all text in it and judge it." : "") + (lang === "hi" ? HINDI : "") }];
  if (image) parts.push({ inlineData: { mimeType: image.mime, data: image.data } });
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": config().apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(25000), // stay under Vercel's 30 s limit; the app keeps its instant offline answer
  });
  if ([404, 429, 500, 503].includes(res.status) && model !== FALLBACK_MODEL) return analyseWithGemini(text, image, lang, FALLBACK_MODEL);
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  return JSON.parse(raw.replace(/^```json|```$/g, "").trim());
}

// Validates a parsed request body and returns { status, body } to send back as JSON.
async function handleAnalyze(payload) {
  try {
    const { text, image, lang } = payload || {};
    const img = image && IMG_TYPES.includes(image.mime) && typeof image.data === "string" ? image : null;
    if (!(text && String(text).trim()) && !img) return { status: 400, body: { error: "No text" } };
    if (!config().apiKey) return { status: 503, body: { error: "AI not configured" } };
    const result = await analyseWithGemini(text ? String(text) : "", img, lang === "hi" ? "hi" : "en");
    return { status: 200, body: { source: "gemini", ...result } };
  } catch (e) {
    console.error(e.message);
    return { status: 502, body: { error: "AI unavailable" } };
  }
}

module.exports = { handleAnalyze, config };
