# Forex AI Signal Scanner

An Android-installable PWA dashboard with a Node.js webhook receiver and a TradingView Pine Script signal template.

## What is included

- Dashboard with bullish/bearish counts, strongest/weakest sorting and signal cards.
- Major and minor forex pair universe plus XAUUSD as the intended watchlist.
- TradingView webhook endpoint that accepts closed-candle alerts.
- Multi-timeframe Pine Script template: 4H trend, 1H structure direction, 15M regime, 5M entry confirmation.
- Adaptive starter logic: trend continuation or range reversal; otherwise WAIT.
- ATR-based stop and 2:1 reward-to-risk target for generated setups.
- PWA manifest and service worker for Android home-screen installation.
- No broker connection and no order execution.

## Important data and scanning limitation

This project does **not** secretly access TradingView's private market-data infrastructure. The app receives TradingView alert payloads that you configure. TradingView Pine Script runs on a chart symbol, so to scan a watchlist you must create an alert for each symbol (and keep within your TradingView plan's alert limits). This starter template uses the chart symbol and requests 4H, 1H and 15M context plus 5M confirmation. Use it on a 5-minute chart.

TradingView alerts require a paid plan for webhook functionality in many account configurations; check your account's current TradingView plan and alert limits. Do not assume the free plan supports webhooks.

## Run locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env
```

Set a long random `WEBHOOK_SECRET` environment variable. Then:

```bash
npm start
```

Open `http://localhost:3000`.

For local testing, use a secure public HTTPS tunnel to your local server. Never expose the webhook without a secret.

## Deploy

1. Push this folder to a GitHub repository.
2. Create a new Web Service on Render and connect the repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variable `WEBHOOK_SECRET` with a long random value.
6. Deploy and open the service URL on your Android phone.
7. In Chrome, open the browser menu and choose **Add to Home screen** or **Install app**.

A `render.yaml` is included as a starting point.

## Connect TradingView

1. Open TradingView and choose a forex pair or XAUUSD.
2. Set the chart timeframe to **5 minutes**.
3. Open Pine Editor and paste `pine/forex_scanner_tv.pine`.
4. Save and add the indicator to the chart.
5. Create an alert and choose **Any alert() function call**.
6. Enable the webhook URL and enter:

`https://YOUR-APP-DOMAIN/api/webhook?token=YOUR_WEBHOOK_SECRET`

7. Save the alert. Repeat for each symbol you want monitored, subject to TradingView alert limits.

The server accepts JSON fields emitted by the Pine Script and updates the dashboard. The webhook secret must match the server environment variable.

## Current prototype limitations

- Signal storage is in memory and resets when the server restarts. Add a database before relying on long-term history.
- A webhook only updates symbols for which alerts are configured and triggered.
- No guaranteed real-time tick feed: updates arrive when TradingView alert conditions trigger on a confirmed bar.
- The Pine logic is a starter rules engine, not a trained AI model. It uses ADX for a basic trend/range regime split, SMA 7/25/99, EMA 50, Supertrend, Stochastic and ATR. It does not yet implement robust BOS/CHoCH, order-block or liquidity-sweep detection.
- Validate Pine Script compilation and backtest/demo the rules before relying on signals. Pine Script behavior and TradingView plan limits can change.
- Score is a confluence score, not a win probability.
- This is educational software, not financial advice. No trades are placed.

## Security

- Use HTTPS.
- Keep `WEBHOOK_SECRET` private.
- Do not commit `.env` or secrets.
- Add persistent storage, rate limiting, request logging and stricter payload validation before public production use.
