# NSE-Screener
Technical + fundamental stock screener for NSE & BSE equities, served via a React+MUI web UI.

**Tech stack**: TypeScript end-to-end — Express 5 API, Upstox API data, React 19 frontend.

## Quick start

```sh
npm install
cd frontend && npm install && cd ..
cd server && npm install && cd ..

cp .env.example .env
# Add your Upstox Analytics Token (Developer Apps → Analytics tab) to .env

npm start
```

Opens two services:
- **`:8000`** — Express API
- **`:5173`** — React dev server

## Prerequisites
- Node.js 22+ (uses `nvm`; run `nvm use` if available)
- Upstox Analytics Token (1-year read-only token from Upstox Developer Apps → Analytics tab)

## Individual services
```sh
cd server   && npx tsx src/index.ts       # API
cd frontend && npm run dev                # UI
```

## API
- `GET /api/health` — server + Upstox API status
- `GET /api/analyze?symbol=TCS&years=2&timeframe=daily` — full analysis
- Timeframes: `daily`, `weekly`, `monthly`

## Project layout
See `AGENTS.md` for full architecture, indicators, and milestones.
