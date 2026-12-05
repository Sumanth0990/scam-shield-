// Vercel serverless function: POST /api/analyze (the API key stays on the server).
const { handleAnalyze } = require("../lib/scamshield");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST" });
  }
  let payload = req.body;
  if (typeof payload === "string") {
    try { payload = JSON.parse(payload); } catch { return res.status(400).json({ error: "Bad JSON" }); }
  }
  const { status, body } = await handleAnalyze(payload);
  res.status(status).json(body);
};
