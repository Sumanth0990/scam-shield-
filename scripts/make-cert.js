// Creates a self-signed HTTPS certificate for this PC's Wi-Fi addresses (certs/key.pem, certs/cert.pem).
// Needs OpenSSL: it comes with Git for Windows, macOS and Linux. Run again if your Wi-Fi IP changes.
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const candidates = ["openssl",
  "C:/Program Files/Git/usr/bin/openssl.exe", "C:/Program Files/Git/mingw64/bin/openssl.exe",
  "C:/Program Files (x86)/Git/usr/bin/openssl.exe"];
const openssl = candidates.find((c) => { try { execFileSync(c, ["version"], { stdio: "ignore" }); return true; } catch { return false; } });
if (!openssl) { console.error("OpenSSL not found. Install Git for Windows (https://git-scm.com) and run this again."); process.exit(1); }

const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4").map((i) => i.address);
const san = ["DNS:localhost", ...ips.map((ip) => `IP:${ip}`)].join(",");
const dir = path.join(__dirname, "..", "certs");
fs.mkdirSync(dir, { recursive: true });

execFileSync(openssl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-sha256", "-days", "825",
  "-keyout", path.join(dir, "key.pem"), "-out", path.join(dir, "cert.pem"),
  "-subj", "/CN=ScamShield local", "-addext", `subjectAltName=${san}`], { stdio: "inherit" });

console.log(`\nCertificate created in certs/ for: ${san.replace(/DNS:|IP:/g, "")}\nNow run: npm start`);
