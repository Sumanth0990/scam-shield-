// ScamShield server: zero dependencies (Node 18+). Serves the UI and proxies to Gemini.
// Runs on your PC and on your local network (Wi-Fi), so phones on the same Wi-Fi can open it.
const http = require("http");
const https = require("https");
const fs = require("fs");
const os = require("os");
const path = require("path");

// Load .env (KEY=value lines) without any npm package. Real env vars win.
try {
  for (const line of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !line.trim().startsWith("#") && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
} catch { /* no .env file: fine */ }

const { handleAnalyze, config } = require("./lib/scamshield");

const PORT = Number(process.env.PORT) || 8080;
const HTTPS_PORT = Number(process.env.HTTPS_PORT) || 8443;
const HOST = process.env.HOST || "0.0.0.0"; // 0.0.0.0 = reachable from other devices on the network
const PUBLIC = path.join(__dirname, "public");
const CERT_DIR = path.join(__dirname, "certs");

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".ico": "image/x-icon" };

async function app(req, res) {
  const urlPath = req.url.split("?")[0];

  if (req.method === "POST" && urlPath === "/api/analyze") {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 4_000_000) req.destroy(); }); // room for a screenshot
    req.on("end", async () => {
      let payload;
      try { payload = JSON.parse(body || "{}"); } catch { payload = null; }
      const out = payload ? await handleAnalyze(payload) : { status: 400, body: { error: "Bad JSON" } };
      res.statusCode = out.status;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(out.body));
    });
    return;
  }
  if (urlPath === "/healthz") { res.end("ok"); return; }

  // static files
  let rel;
  try { rel = decodeURIComponent(urlPath); } catch { res.statusCode = 400; return res.end(); }
  const file = path.join(PUBLIC, rel === "/" ? "index.html" : rel);
  if (!file.startsWith(PUBLIC + path.sep)) { res.statusCode = 403; return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end("Not found"); }
    res.setHeader("Content-Type", MIME[path.extname(file)] || "application/octet-stream");
    res.setHeader("Cache-Control", /sw\.js$|\.html$|\.webmanifest$/.test(file) ? "no-cache" : "public, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(data);
  });
}

function lanAddresses() {
  return Object.values(os.networkInterfaces()).flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => i.address);
}

function listenErr(port) {
  return (e) => {
    if (e.code === "EADDRINUSE") console.error(`Port ${port} is already in use. Stop the other server or set PORT in .env.`);
    else console.error(e.message);
    process.exit(1);
  };
}

const ips = lanAddresses();
const { apiKey, model } = config();

http.createServer(app).on("error", listenErr(PORT)).listen(PORT, HOST, () => {
  console.log(`\n🛡️  ScamShield is running  (AI: ${apiKey ? model : "off, rules only"})\n`);
  console.log(`   On this PC:        http://localhost:${PORT}`);
  for (const ip of ips) console.log(`   On your Wi-Fi:     http://${ip}:${PORT}`);
});

// Optional HTTPS for phones on the Wi-Fi (microphone needs HTTPS). Create certs with: npm run cert
const keyFile = path.join(CERT_DIR, "key.pem"), certFile = path.join(CERT_DIR, "cert.pem");
if (fs.existsSync(keyFile) && fs.existsSync(certFile)) {
  https.createServer({ key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) }, app)
    .on("error", listenErr(HTTPS_PORT))
    .listen(HTTPS_PORT, HOST, () => {
      console.log(`   On your Wi-Fi (https, mic works): ${ips.map((ip) => `https://${ip}:${HTTPS_PORT}`).join("  ") || `https://localhost:${HTTPS_PORT}`}`);
      console.log(`   (Phones show a certificate warning the first time: tap Advanced, then Proceed.)\n`);
    });
} else {
  console.log(`\n   Tip: run "npm run cert" once to also get an https:// address, so the microphone works on phones.\n`);
}
