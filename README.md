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

## Real phone line (optional, Twilio)

A worker can call a real number and use Kal Kaam on any phone, with no app and no screen. Twilio turns their speech into text, and Kal Kaam's reply is spoken back. It uses the same call flow as the browser.

1. Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_NUMBER`, `PUBLIC_URL` and `DEMO_WORKER_PHONE` in `.env` (see `.env.example`).
2. Make the server reachable from the internet, for example with `ngrok http 3000`. Put that URL in `PUBLIC_URL`.
3. In the Twilio console, set your number's **"A call comes in"** webhook to `POST {PUBLIC_URL}/twilio/voice`.
4. Call the number. Unregistered callers are treated as the demo worker.

**"Call me" demo:** set `PHONE_DEMO_PIN`, then `POST /api/phone/call-me` with `{ "to": "+91…", "pin": "…" }`. Kal Kaam rings that phone and the call starts as Ramesh.

**Security:** every webhook must carry a valid Twilio signature, or it gets a 403. Without `TWILIO_AUTH_TOKEN` the phone routes are switched off.

Hindi and Indian English speech recognition are supported by Twilio. Bengali voices exist, but Bengali recognition isn't confirmed in Twilio's docs, so test a Bengali call first.

## How the voice call works

The browser (or a real phone line) turns speech into text and sends one sentence per turn to `POST /api/call/turn`. The server's rule-based parser understands Devanagari, Bengali and Roman Hindi, including Hindi number words such as "साढ़े सात सौ" (750). The server replies with the next line to speak. Unclear speech is asked again, never guessed.
