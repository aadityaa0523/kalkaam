# Kal Kaam

**A voice-only work exchange for India's daily-wage workers.** A worker calls, says what work they do and where, and gets tomorrow's job, a guaranteed wage and a verified record of every day worked. That record builds towards the 90-day work certificate that construction-worker welfare boards require.

Built for *India Runs on Voice* (Scaler × Wispr Flow), theme **Livelihoods and small business**.

> Status: the server is working. A worker's voice call (Hindi, Bengali, English), contractor jobs with OTP check-in and wage release, and the 90-day work record and certificate are built. The web screens are in progress.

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

Everything in `server/seed.ts` is made up: 3 chowks, 5 workers, 2 contractors, 3 open jobs for tomorrow, and 89 verified work days for "Ramesh", so finishing one demo job takes him to 90 and unlocks the certificate.

To reset the demo, stop the server and delete the `data/` folder. With Docker, run `docker compose down -v`.

## How the voice call works

The browser (or a real phone line) turns speech into text and sends one sentence per turn to `POST /api/call/turn`. The server's rule-based parser understands Devanagari, Bengali and Roman Hindi, including Hindi number words such as "साढ़े सात सौ" (750). The server replies with the next line to speak. Unclear speech is asked again, never guessed.
