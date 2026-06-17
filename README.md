# NSE-Screener
Technical + fundamental stock screener for NSE & BSE equities, served via a React+MUI web UI.

**Tech stack**: TypeScript end-to-end — Express 5 API, NSE sidecar, React 19 frontend.

## Quick start

```sh
npm install
cd frontend && npm install && cd ..
cd server && npm install && cd ..
cd nse_server && npm install && cd ..

cp .env.example .env

npm start
```

Opens three services:
- **`:3001`** — NSE data sidecar
- **`:8000`** — Express API
- **`:5173`** — React dev server

## Prerequisites
- Node.js 22+ (uses `nvm`; run `nvm use` if available)
- `stock-nse-india` npm package (auto-installed in sidecar)

## Individual services
```sh
cd nse_server && npx tsx server.ts        # sidecar
cd server   && npx tsx src/index.ts       # API
cd frontend && npm run dev                # UI
```

## API
- `GET /api/health` — server + sidecar status
- `GET /api/analyze?symbol=TCS&years=2&timeframe=daily` — full analysis
- Timeframes: `daily`, `weekly`, `monthly`

## Project layout
See `AGENTS.md` for full architecture, indicators, and milestones.
