// GET /healthz on Vercel (rewritten here by vercel.json)
module.exports = (req, res) => res.status(200).send("ok");
