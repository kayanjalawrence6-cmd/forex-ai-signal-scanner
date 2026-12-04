import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "";

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

const signals = new Map();
const allowedDirections = new Set(["BUY", "SELL", "WAIT"]);
const allowedRegimes = new Set(["TRENDING", "RANGING", "BREAKOUT", "PULLBACK", "UNCLEAR"]);

function validSignal(s) {
  return s && typeof s.symbol === "string" &&
    allowedDirections.has(String(s.direction).toUpperCase()) &&
    Number.isFinite(Number(s.score)) &&
    Number(s.score) >= 0 && Number(s.score) <= 100 &&
    Number.isFinite(Number(s.price)) &&
    allowedRegimes.has(String(s.regime || "UNCLEAR").toUpperCase());
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Forex AI Signal Scanner", dataSource: "TradingView webhook alerts", signals: signals.size });
});

app.get("/api/signals", (_req, res) => {
  const now = Date.now();
  const rows = [...signals.values()]
    .filter(s => now - s.receivedAt < 24 * 60 * 60 * 1000)
    .sort((a, b) => b.score - a.score);
  res.json({
    updatedAt: new Date().toISOString(),
    source: "TradingView alerts",
    signals: rows
  });
});

app.post("/api/webhook", (req, res) => {
  if (!WEBHOOK_SECRET) {
    return res.status(503).json({ error: "Webhook disabled: set WEBHOOK_SECRET in the server environment." });
  }
  const supplied = String(req.query.token || req.get("x-webhook-token") || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(WEBHOOK_SECRET);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "Invalid webhook token." });
  }

  const payload = req.body || {};
  if (!validSignal(payload)) {
    return res.status(400).json({ error: "Invalid signal payload. Check symbol, direction, score, price and regime." });
  }

  const symbol = payload.symbol.toUpperCase().replace(/[^A-Z0-9._-]/g, "").slice(0, 24);
  const receivedAt = Date.now();
  const row = {
    id: `${symbol}-${receivedAt}`,
    symbol,
    direction: String(payload.direction).toUpperCase(),
    score: Math.round(Number(payload.score)),
    price: Number(payload.price),
    entry: finiteOrNull(payload.entry),
    stopLoss: finiteOrNull(payload.stopLoss),
    takeProfit: finiteOrNull(payload.takeProfit),
    regime: String(payload.regime || "UNCLEAR").toUpperCase(),
    strategy: String(payload.strategy || "Adaptive analysis").slice(0, 80),
    htf: String(payload.htf || "—").slice(0, 30),
    mtf: String(payload.mtf || "—").slice(0, 30),
    ltf: String(payload.ltf || "—").slice(0, 30),
    timeframe: String(payload.timeframe || "5").slice(0, 10),
    reason: String(payload.reason || "").slice(0, 240),
    receivedAt
  };
  signals.set(symbol, row);
  return res.status(202).json({ accepted: true, signal: row });
});

function finiteOrNull(v) {
  const n = Number(v);
  return v === null || v === undefined || v === "" || !Number.isFinite(n) ? null : n;
}

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => {
  console.log(`Forex AI Signal Scanner running on port ${PORT}`);
});