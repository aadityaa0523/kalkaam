# Kal Kaam

**A voice-only work exchange for India's daily-wage workers.** A worker calls, says what work they do and where, and gets tomorrow's job, a guaranteed wage and a verified record of every day worked. That record builds towards the 90-day work certificate that construction-worker welfare boards require.

Built for *India Runs on Voice* (Scaler × Wispr Flow), theme **Livelihoods and small business**.

> Status: Phase 0 skeleton. The worker call, contractor side and 90-day record are coming next.

## Run it

```bash
docker compose up
```

Open http://localhost:3000. No API keys and no `.env` are needed. The app uses browser speech and sample data.

Optional keys (better speech, real phone number) are listed in `.env.example`. Without them, the app shows "key not set".

## Develop

Needs Node 24 or newer (it runs TypeScript directly and uses the built-in `node:sqlite`).

```bash
npm install
npm run build   # build the web app
npm start       # server on http://localhost:3000
npm test        # tests
```

## Sample data

Everything in `server/seed.ts` is made up: 3 chowks, 5 workers, 2 contractors, and 63 verified work days for "Ramesh" so the 90-day demo is close.
